import { mkdtempSync, rmSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApi } from '../src/api.ts';
import { createInvite } from '../src/accounts.ts';
import { openState, type State } from '../src/state.ts';
import type { FinanceStore, NewTransaction } from '@/core/store/finance';

const SENHA = 'cavalo-bateria-9';
const URL_APP = 'https://pc.teste.ts.net';
const real = globalThis.fetch;
let dir: string, st: State, api: Server, port: number, online = true, stops: (() => void)[] = [];

beforeEach(async () => {
  online = true;
  dir = mkdtempSync(join(tmpdir(), 'patrimonio-'));
  st = openState(dir, 'teste');
  st.db.run("INSERT INTO organizacoes (uid, nome, criada) VALUES ('o', 'Casa', 0)");
  api = createApi(st);
  port = await new Promise((ok) => { api.listen(0, '127.0.0.1', () => ok((api.address() as AddressInfo).port)); });
  vi.stubGlobal('window', {});
  vi.stubGlobal('fetch', (u: string, init: RequestInit) => (online ? real(u.replace(URL_APP, `http://127.0.0.1:${port}`), init) : Promise.reject(new TypeError('sem rede'))));
});
afterEach(() => { stops.forEach((f) => f()); stops = []; api.close(); api.closeAllConnections(); st.close(); rmSync(dir, { recursive: true, force: true }); vi.unstubAllGlobals(); });

/** Um aparelho: cópia própria do app, com armazenamento e cofre próprios. */
async function aparelho(disk = new Map<string, string>(), vault: { v: string | null } = { v: null }) {
  vi.resetModules();
  vi.doMock('@/core/platform/exporter', () => ({ deliverJson: vi.fn() }));
  vi.doMock('@react-native-async-storage/async-storage', () => ({ default: {
    getItem: async (k: string) => disk.get(k) ?? null, setItem: async (k: string, v: string) => { disk.set(k, v); }, removeItem: async (k: string) => { disk.delete(k); },
    getAllKeys: async () => [...disk.keys()], multiRemove: async (ks: string[]) => { ks.forEach((k) => disk.delete(k)); },
  } }));
  vi.doMock('react-native', () => ({ AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) } }));
  vi.doMock('expo-secure-store', () => ({ WHEN_UNLOCKED_THIS_DEVICE_ONLY: 6, getItemAsync: async () => vault.v, setItemAsync: async (_: string, v: string) => { vault.v = v; }, deleteItemAsync: async () => { vault.v = null; } }));
  const store = await import('@/core/store/finance');
  const sync = { ...await import('@/core/sync/client'), ...await import('@/core/sync/account') };
  const { hash, split } = await import('@/core/sync/records');
  await vi.waitFor(() => { if (!store.useFinance.persist.hasHydrated()) throw new Error('aguarde'); });
  const s = (): FinanceStore => store.useFinance.getState();
  return {
    s, sync, disk, vault, store,
    status: () => sync.useSync.getState().status,
    entrar: (user = 'ana') => sync.signIn('entrar', { url: 'pc.teste.ts.net/', user, password: SENHA }),
    criar: (user = 'ana') => sync.signIn('conta', { url: URL_APP, user, password: SENHA, code: createInvite(st.db, 1, 'administrador', Date.now()) }),
    /** Impressão do conjunto, sem depender da ordem. */
    tudo: () => [...split(s())].map(([k, v]) => `${k}=${hash(v)}`).sort(),
  };
}
type A = Awaited<ReturnType<typeof aparelho>>;
const conta = (a: A, name = 'Conta') => a.s().addAccount({ name, institutionId: 'itau', kind: 'corrente', openingBalance: 500_000 });
const gasto = (accountId: string, description: string, p: Partial<NewTransaction> = {}): NewTransaction =>
  ({ type: 'despesa', amount: 1_000, date: '2026-01-10', description, categoryId: 'lazer', method: 'pix', recurrence: 'nenhuma', accountId, ...p });
const nomes = (a: A) => a.s().transactions.map((t) => t.description).sort();

/** Dois aparelhos já com a mesma conta e os mesmos dados. */
async function dupla() {
  const a = await aparelho();
  a.s().startEmpty('Ana');
  const id = conta(a);
  await a.criar();
  const b = await aparelho();
  expect(await b.entrar()).toBe('pronto');
  expect(b.tudo()).toEqual(a.tudo());
  return { a, b, id };
}
const ambos = async (...x: A[]) => { for (const d of [...x, ...x]) await d.sync.syncNow(); };

describe('dois aparelhos', () => {
  it('o que se lança em um aparece no outro, e apagar também', async () => {
    const { a, b, id } = await dupla();
    expect(b.s().profile).toMatchObject({ name: 'Ana', onboarded: true });
    const t = a.s().addTransaction(gasto(id, 'Café'));
    await ambos(a, b);
    expect(nomes(b)).toEqual(['Café']);
    b.s().removeTransaction(t);
    await ambos(b, a);
    expect(nomes(a)).toEqual([]);
    expect(a.tudo()).toEqual(b.tudo());
  });
  it('sem internet cada um segue sozinho; depois tudo se junta', async () => {
    const { a, b, id } = await dupla();
    online = false;
    a.s().addTransaction(gasto(id, 'No A'));
    b.s().addTransaction(gasto(id, 'No B'));
    await a.sync.syncNow();
    expect(a.status()).toBe('sem-conexao');
    online = true;
    await ambos(a, b);
    expect(nomes(a)).toEqual(['No A', 'No B']);
    expect(a.tudo()).toEqual(b.tudo());
    expect([a.status(), b.status()]).toEqual(['em-dia', 'em-dia']);
  });
  it('mudanças no mesmo registro: junta campos diferentes e soma aportes', async () => {
    const { a, b, id } = await dupla();
    const t = a.s().addTransaction(gasto(id, 'Mercado'));
    const g = a.s().addGoal({ name: 'Viagem', kind: 'viagem', target: 900_000, saved: 10_000, deadline: '2028-01-01', monthlyContribution: 5_000 });
    const i = a.s().addInvestment({ name: 'CDB', assetClass: 'cdb', institutionId: 'itau', invested: 100_000, currentValue: 100_000, startDate: '2026-01-01', liquidity: 'diaria', taxes: 0 } as never);
    await ambos(a, b);
    const antes = a.s().investments[0].history.at(-1)!.contribution;
    a.s().updateTransaction(t, { amount: 7_777 });
    b.s().updateTransaction(t, { notes: 'com a família' });
    a.s().contributeToGoal(g, 1_000);
    b.s().contributeToGoal(g, 2_000);
    a.s().contributeToInvestment(i, 30_000, id);
    b.s().contributeToInvestment(i, 50_000, id);
    await ambos(a, b);
    expect(a.tudo()).toEqual(b.tudo());
    expect(b.s().transactions.find((x) => x.id === t)).toMatchObject({ amount: 7_777, notes: 'com a família' });
    expect(a.s().goals[0].saved).toBe(13_000);
    expect(a.s().investments[0]).toMatchObject({ invested: 180_000, currentValue: 180_000 });
    expect(a.s().investments[0].history.at(-1)!.contribution - antes).toBe(80_000);
    expect(a.s().transactions.filter((x) => x.categoryId === 'investimentos')).toHaveLength(2);
  });
  it('editar vence apagar, e conta apagada em uso volta arquivada', async () => {
    const { a, b, id } = await dupla();
    const t = a.s().addTransaction(gasto(id, 'Aluguel'));
    const outra = conta(a, 'Poupança');
    await ambos(a, b);
    a.s().removeTransaction(t);
    b.s().updateTransaction(t, { amount: 5 });
    a.s().removeAccount(outra);
    b.s().addTransaction(gasto(outra, 'Saque'));
    await ambos(a, b);
    expect(a.tudo()).toEqual(b.tudo());
    expect(nomes(a)).toEqual(['Aluguel', 'Saque']);
    expect(a.s().accounts.find((x) => x.id === outra)).toMatchObject({ name: 'Poupança', archived: true });
  });
  it('muda durante o envio: nada se perde', async () => {
    const { a, b, id } = await dupla();
    b.s().addTransaction(gasto(id, 'Do B'));
    await b.sync.syncNow();
    a.s().addTransaction(gasto(id, 'Antes'));
    const p = a.sync.syncNow();
    a.s().addTransaction(gasto(id, 'Durante'));
    await p;
    await ambos(a, b);
    expect(nomes(b)).toEqual(['Antes', 'Do B', 'Durante']);
    expect(a.tudo()).toEqual(b.tudo());
  });
  it('sequência longa e aleatória sempre termina igual nos dois', async () => {
    const { a, b, id } = await dupla();
    let seed = 7;
    const rnd = (n: number) => { seed = (seed * 48271) % 2147483647; return seed % n; };
    for (let step = 0; step < 150; step++) {
      const d = rnd(2) ? a : b;
      const s = d.s();
      const t = s.transactions[rnd(Math.max(1, s.transactions.length))];
      const op = rnd(8);
      // Conta removida continua guardada por causa do extrato, mas não recebe gasto novo.
      const abertas = s.accounts.filter((x) => !x.archived);
      if (op < 3 || !t) s.addTransaction(gasto(abertas[rnd(abertas.length)].id, `t${step}`));
      else if (op === 3) s.updateTransaction(t.id, { amount: 1 + rnd(9_999) });
      else if (op === 4) s.removeTransaction(t.id);
      else if (op === 5) conta(d, `c${step}`);
      else if (op === 6 && abertas.length > 1) s.removeAccount(abertas.filter((x) => x.id !== id)[0].id);
      else s.setBudget('lazer', 100 * (1 + rnd(50)));
      if (!rnd(3)) await d.sync.syncNow();
    }
    await ambos(a, b);
    expect(a.tudo()).toEqual(b.tudo());
    const s = a.s();
    expect(s.transactions.length).toBeGreaterThan(20);
    expect(s.transactions.every((t) => s.accounts.some((c) => c.id === t.accountId))).toBe(true);
  });
});

describe('entrar e sair', () => {
  it('dados dos dois lados: pergunta, e cada escolha faz o que diz', async () => {
    const { a } = await dupla();
    const c = await aparelho();
    c.s().startEmpty('Outro');
    conta(c, 'Só no C');
    expect(await c.entrar()).toBe('escolher');
    expect([c.s().link, c.s().accounts.length]).toEqual([null, 1]);
    await c.sync.choose('servidor');
    expect(c.tudo()).toEqual(a.tudo());

    const d = await aparelho();
    d.s().startEmpty('Outro');
    conta(d, 'Só no D');
    await d.entrar();
    await d.sync.choose('juntar');
    await ambos(d, a);
    expect(a.s().accounts.map((x) => x.name).sort()).toEqual(['Conta', 'Só no D']);
    expect(a.tudo()).toEqual(d.tudo());
  });
  it('a demonstração nunca vai para o servidor', async () => {
    const a = await aparelho();
    a.s().loadDemo('Marina');
    await a.criar();
    expect([a.s().demo, a.s().transactions.length, a.s().profile.name]).toEqual([false, 0, 'Marina']);
    conta(a);
    await a.sync.syncNow();
    const stop = a.sync.watchSync();
    stops.push(stop);
    a.s().loadDemo('Marina');
    expect(a.s().link).toBeNull();
    await vi.waitFor(() => expect(a.vault.v).toBeNull());
    const b = await aparelho();
    await b.entrar();
    expect(b.s().accounts.map((x) => x.name)).toEqual(['Conta']);
  });
  it('apagar tudo em um aparelho não apaga o servidor', async () => {
    const { a, b } = await dupla();
    stops.push(a.sync.watchSync());
    a.s().eraseAll();
    await a.sync.syncNow();
    await b.sync.syncNow();
    expect(b.s().accounts).toHaveLength(1);
    expect(await a.entrar()).toBe('pronto');
    expect(a.tudo()).toEqual(b.tudo());
  });
  it('fecha e abre o app: continua de onde parou, com o que mudou sem internet', async () => {
    const { a, b, id } = await dupla();
    online = false;
    a.s().addTransaction(gasto(id, 'Offline'));
    await a.store.financeStorage.flush();
    online = true;
    const a2 = await aparelho(a.disk, a.vault);
    await ambos(a2, b);
    expect(nomes(b)).toEqual(['Offline']);
  });
  it('sessão vencida pede a senha e retoma sem perguntas nem perdas', async () => {
    const { a, b, id } = await dupla();
    const other = (await a.sync.listDevices()).find((d) => !d.este)!;
    st.db.run('UPDATE sessoes SET vista = 0 WHERE id = ?', other.id);
    b.s().addTransaction(gasto(id, 'Pendente'));
    await b.sync.syncNow();
    expect(b.status()).toBe('entrar');
    expect(await b.entrar()).toBe('pronto');
    await a.sync.syncNow();
    expect(nomes(a)).toEqual(['Pendente']);
  });
  it('desconectar um aparelho perdido apaga os dados que estavam nele', async () => {
    const { a, b } = await dupla();
    await a.sync.removeDevice((await a.sync.listDevices()).find((d) => !d.este)!.id);
    await b.sync.syncNow();
    expect([b.s().link, b.s().accounts.length, b.sync.useAccount.getState().notice]).toEqual([null, 0, expect.stringContaining('foram apagados')]);
    expect(a.s().accounts).toHaveLength(1);
  });
  it('a chave do celular se renova sozinha e a antiga deixa de valer', async () => {
    const { a } = await dupla();
    const antiga = a.vault.v;
    st.db.run('UPDATE sessoes SET trocada = 0');
    await a.sync.syncNow();
    expect(a.vault.v).not.toBe(antiga);
    await a.sync.syncNow();
    expect(a.status()).toBe('em-dia');
    expect(st.db.get('SELECT COUNT(*) AS n FROM sessoes WHERE proxima IS NULL AND anterior IS NOT NULL')?.n).toBe(1);
  });
  it('servidor restaurado de um backup: a pessoa escolhe de onde continuar', async () => {
    const { a, b, id } = await dupla();
    const file = join(st.backupDir, st.backupNow(Date.now()));
    a.s().addTransaction(gasto(id, 'Depois do backup'));
    await ambos(a, b);
    st.restore(file, '', Date.now());
    await a.sync.syncNow();
    expect(a.status()).toBe('entrar');
    expect(await a.entrar()).toBe('escolher');
    expect(nomes(a)).toEqual(['Depois do backup']);
    await a.sync.choose('juntar');
    expect(await b.entrar()).toBe('escolher');
    await b.sync.choose('servidor');
    expect(nomes(b)).toEqual(['Depois do backup']);
    expect(a.tudo()).toEqual(b.tudo());
  });
  it('senha errada, endereço errado e servidor fora do ar têm mensagem própria', async () => {
    const { a } = await dupla();
    const c = await aparelho();
    await expect(c.sync.signIn('entrar', { url: 'pc.teste.ts.net', user: 'ana', password: 'x' })).rejects.toThrow('incorretos');
    await expect(c.sync.signIn('entrar', { url: 'http://pc', user: 'ana', password: SENHA })).rejects.toThrow('Confira o endereço');
    online = false;
    await expect(c.entrar()).rejects.toThrow('PC está ligado');
    online = true;
    await expect(a.sync.removeServerAccount('errada')).rejects.toThrow('incorreta');
    await a.sync.removeServerAccount(SENHA);
    expect([a.s().link, a.s().accounts.length]).toEqual([null, 1]);
  });
});

describe('espaço compartilhado', { timeout: 20_000 }, () => {
  /** Ana e Bia, cada uma com a sua conta e o seu aparelho, na mesma Casa. */
  async function familia(acesso: 'editar' | 'ver' = 'editar') {
    const a = await aparelho();
    a.s().startEmpty('Ana');
    const pessoal = conta(a, 'Só da Ana');
    await a.criar();
    const casa = await a.sync.createSpace('Casa');
    const id = conta(a, 'Conjunta');
    await a.sync.syncNow();
    const b = await aparelho();
    const { codigo } = await a.sync.inviteToSpace(casa.id, acesso);
    await b.sync.signIn('conta', { url: URL_APP, user: 'bia', password: SENHA, code: codigo });
    conta(b, 'Só da Bia');
    await b.sync.openSpace(casa.id);
    return { a, b, casa: casa.id, id, pessoal };
  }
  const contas = (d: A) => d.s().accounts.map((x) => x.name);
  const bia = async (a: A, casa: string) => (await a.sync.listSpaces()).find((x) => x.id === casa)!.pessoas.find((p) => !p.eu)!.id;

  it('os dois veem a Casa e quem registrou; o pessoal de cada um não sai do lugar', async () => {
    const { a, b, casa, id } = await familia();
    expect([contas(a), contas(b)]).toEqual([['Conjunta'], ['Conjunta']]);
    const luz = a.s().addTransaction(gasto(id, 'Luz'));
    const agua = b.s().addTransaction(gasto(id, 'Água'));
    await ambos(a, b);
    expect([nomes(a), nomes(b)]).toEqual([['Luz', 'Água'], ['Luz', 'Água']]);
    for (const d of [a, b]) expect(d.s().link?.by).toEqual({ [`transactions/${luz}`]: 'ana', [`transactions/${agua}`]: 'bia' });
    b.s().updateTransaction(luz, { notes: 'paga' });
    b.s().removeTransaction(agua);
    await ambos(b, a);
    expect(a.s().transactions).toMatchObject([{ notes: 'paga' }]);
    expect(a.s().link?.by).toEqual({ [`transactions/${luz}`]: 'ana' });
    await a.sync.openSpace(null);
    await b.sync.openSpace(null);
    expect([contas(a), contas(b), nomes(a)]).toEqual([['Só da Ana'], ['Só da Bia'], []]);
    // Outro aparelho da Ana: recebe o pessoal ao entrar e a Casa ao abrir.
    const a2 = await aparelho();
    await a2.entrar();
    expect(contas(a2)).toEqual(['Só da Ana']);
    await a2.sync.openSpace(casa);
    expect([contas(a2), a2.s().link?.by, a2.s().profile.name]).toEqual([['Conjunta'], a.s().shelf[0].link.by, 'Ana']);
  });
  it('o que ficou por enviar em um espaço vai mesmo com o outro aberto, e sobrevive a fechar o app', async () => {
    const { a, b, id } = await familia();
    online = false;
    a.s().addTransaction(gasto(id, 'Sem internet'));
    await a.sync.openSpace(null);
    a.s().setProfile({ name: 'Ana Maria' });
    await a.store.financeStorage.flush();
    online = true;
    const a2 = await aparelho(a.disk, a.vault);
    expect(contas(a2)).toEqual(['Só da Ana']);
    await ambos(a2, b);
    expect(nomes(b)).toEqual(['Sem internet']);
    expect(a2.s().shelf).toHaveLength(1);
  });
  it('abre dados gravados pela versão anterior, que não tinha espaços', async () => {
    const a = await aparelho();
    a.s().startEmpty('Ana');
    conta(a, 'Antiga');
    await a.criar();
    await a.store.financeStorage.flush();
    for (const [k, v] of a.disk) a.disk.set(k, v.replace(/,"shelf":\[\]/, ''));
    expect(JSON.stringify([...a.disk])).not.toContain('shelf');
    const a2 = await aparelho(a.disk, a.vault);
    const casa = await a2.sync.createSpace('Casa');
    await a2.sync.openSpace(null);
    expect([contas(a2), a2.s().shelf.map((x) => x.link.space?.id)]).toEqual([['Antiga'], [casa.id]]);
  });
  it('mudar o nome com a Casa aberta vale para a pessoa, não para a Casa', async () => {
    const { a, b } = await familia();
    a.s().setProfile({ name: 'Ana Maria' });
    await ambos(a, b);
    expect(b.s().profile.name).toBe('Bia');
    const a2 = await aparelho();
    await a2.entrar();
    expect(a2.s().profile.name).toBe('Ana Maria');
  });
  it('quem só pode ver não muda nada, e o que estava por enviar quando o acesso mudou é descartado', async () => {
    const { a, b, casa, id } = await familia('ver');
    expect(() => b.s().addTransaction(gasto(id, 'X'))).toThrow('só pode ver');
    expect(() => b.s().removeAccount(id)).toThrow('só pode ver');
    b.s().setSettings({ hideValues: true });
    await a.sync.setSpaceAccess(casa, await bia(a, casa), 'editar');
    await b.sync.syncNow();
    b.s().addTransaction(gasto(id, 'Pôde'));
    await ambos(b, a);
    expect(nomes(a)).toEqual(['Pôde']);
    b.s().addTransaction(gasto(id, 'Tarde demais'));
    await a.sync.setSpaceAccess(casa, await bia(a, casa), 'ver');
    a.s().addTransaction(gasto(id, 'Da Ana'));
    await ambos(a, b);
    expect([nomes(a), nomes(b), b.status(), b.s().link?.space?.access]).toEqual([['Da Ana', 'Pôde'], ['Da Ana', 'Pôde'], 'em-dia', 'ver']);
  });
  it('quem é retirado perde a cópia da Casa e continua com o que é seu', async () => {
    const { a, b, casa } = await familia();
    await a.sync.removeFromSpace(casa, await bia(a, casa));
    await b.sync.syncNow();
    expect([contas(b), b.s().shelf, b.sync.useAccount.getState().lost, b.s().link?.user]).toEqual([['Só da Bia'], [], 'Casa', 'bia']);
    await b.store.financeStorage.flush();
    expect(JSON.stringify([...b.disk])).not.toContain('Conjunta');
    await vi.waitFor(() => expect(b.status()).toBe('em-dia'));
    await a.sync.deleteSpace(casa);
    expect([contas(a), a.s().shelf]).toEqual([['Só da Ana'], []]);
  });
  it('sair do servidor leva a Casa do aparelho, mas não com mudanças por enviar', async () => {
    const { a, b, id } = await familia();
    b.s().addTransaction(gasto(id, 'Pendente'));
    online = false;
    await expect(b.sync.signOut()).rejects.toThrow('por enviar');
    online = true;
    await b.sync.signOut();
    expect([contas(b), b.s().shelf, b.s().link]).toEqual([['Só da Bia'], [], null]);
    await a.sync.syncNow();
    expect(nomes(a)).toEqual(['Pendente']);
  });
  it('restaurar um backup pessoal, ou recomeçar, não alcança a Casa', async () => {
    const { a } = await familia();
    expect(() => a.s().restoreBackup('{}')).toThrow('espaço pessoal');
    expect(() => a.s().startEmpty('Ana')).toThrow('espaço pessoal');
    expect(contas(a)).toEqual(['Conjunta']);
  });
  it('servidor restaurado: a Casa se recompõe com o que os aparelhos têm', async () => {
    const { a, b, casa, id } = await familia();
    const file = join(st.backupDir, st.backupNow(Date.now()));
    a.s().addTransaction(gasto(id, 'Depois do backup'));
    await ambos(a, b);
    st.restore(file, '', Date.now());
    await a.sync.syncNow();
    expect(await a.entrar()).toBe('escolher');
    expect(contas(a)).toEqual(['Só da Ana']);
    await a.sync.choose('juntar');
    await a.sync.openSpace(casa);
    await a.sync.syncNow();
    expect([nomes(a), a.status()]).toEqual([['Depois do backup'], 'em-dia']);
    await b.entrar('bia');
    await b.sync.choose('servidor').catch(() => {});
    await b.sync.openSpace(casa);
    await b.sync.syncNow();
    expect(nomes(b)).toEqual(['Depois do backup']);
  });
});
