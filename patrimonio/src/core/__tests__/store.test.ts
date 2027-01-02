import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ disk: new Map<string, string>(), listeners: [] as ((s: string) => void)[], failing: false }));
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async (k: string) => h.disk.get(k) ?? null,
    setItem: async (k: string, v: string) => { if (h.failing) throw new Error('cheio'); h.disk.set(k, v); },
    removeItem: async (k: string) => { h.disk.delete(k); },
    getAllKeys: async () => [...h.disk.keys()],
    multiRemove: async (ks: string[]) => { ks.forEach((k) => h.disk.delete(k)); },
  },
}));
vi.mock('react-native', () => ({ AppState: { addEventListener: (_: string, l: (s: string) => void) => { h.listeners.push(l); return { remove() {} }; } } }));

import { accountBalances, totals } from '../domain/ledger';
import { calendarMonth } from '../domain/calendar';
import { liveInvestments } from '../domain/yield';
import { cardInvoices } from '../domain/cards';
import { parseStatement } from '../domain/importer';
import { serializeBackup } from '../domain/backup';
import type { FinanceStore, NewTransaction } from '../store/finance';

const T = '2026-01-15';
let store: typeof import('../store/finance');
const s = (): FinanceStore => store.useFinance.getState();
const spend: NewTransaction = { type: 'despesa', amount: 10_000, date: T, description: 'Compra', categoryId: 'lazer', method: 'pix', recurrence: 'nenhuma' };

async function load() {
  vi.resetModules();
  store = await import('../store/finance');
  await vi.waitFor(() => { if (!store.useFinance.persist.hasHydrated()) throw new Error('aguarde'); });
}

beforeEach(async () => {
  vi.stubGlobal('window', {});
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'], now: new Date(2026, 0, 15, 12) });
  h.disk.clear(); h.listeners.length = 0; h.failing = false;
  await load();
  s().startEmpty('Ana');
});
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

const account = () => s().addAccount({ name: 'Conta', institutionId: 'itau', kind: 'corrente', openingBalance: 500_000 });
const card = (p = {}) => s().addCard({ name: 'Visa', institutionId: 'itau', brand: 'visa', last4: '1111', limit: 300_000, closingDay: 3, dueDay: 10, ...p });

describe('store', () => {
  it('parcela a compra somando o total exato, sem tocar a conta', () => {
    const a = account();
    const c = card();
    s().addTransaction({ ...spend, amount: 10_000, date: '2025-12-31', cardId: c, accountId: a, method: 'credito' }, { installments: 3 });
    expect(s().transactions.map((t) => [t.amount, t.date, t.installment!.number, t.accountId])).toEqual([[3_334, '2025-12-31', 1, undefined], [3_333, '2026-01-31', 2, undefined], [3_333, '2026-02-28', 3, undefined]]);
    expect(accountBalances(s(), T)[a]).toBe(500_000);
    s().removeTransaction(s().transactions[1].id, { wholeInstallmentGroup: true });
    expect(s().transactions).toEqual([]);
  });
  it('paga fatura uma vez, e apagar o pagamento a reabre', () => {
    const a = account();
    const c = card();
    s().addTransaction({ ...spend, cardId: c, date: '2025-12-20', method: 'credito' });
    s().addTransaction({ ...spend, cardId: c, date: '2026-01-10', method: 'credito' });
    expect(() => s().payInvoice(c, '2026-02', a)).toThrow('ainda não fechou');
    s().payInvoice(c, '2026-01', a);
    expect(accountBalances(s(), T)[a]).toBe(490_000);
    expect(totals(s().transactions, '2026-01-01', T).expense).toBe(10_000);
    expect(() => s().payInvoice(c, '2026-01', a)).toThrow('já está paga');
    s().removeTransaction(s().transactions.find((t) => t.type === 'transferencia')!.id);
    expect(cardInvoices(s(), c, T).find((i) => i.month === '2026-01')!.status).toBe('vencida');
  });
  it('valida a entrada com mensagens em português e não altera nada', () => {
    const a = account();
    const before = s().transactions;
    const bad: [Partial<NewTransaction>, string][] = [
      [{ amount: 0 }, 'maior que zero'], [{ amount: 1.5 }, 'valor'], [{ amount: NaN }, 'valor'], [{ date: '2026-02-30' }, 'data'], [{ categoryId: 'xyz' }, 'categoria'], [{ categoryId: 'salario' }, 'categoria de despesa'],
      [{ accountId: undefined }, 'conta ou o cartão'], [{ accountId: 'zz' }, 'não existe'], [{ type: 'transferencia', toAccountId: a }, 'contas diferentes'],
    ];
    for (const [p, msg] of bad) expect(() => s().addTransaction({ ...spend, accountId: a, ...p })).toThrow(msg);
    expect(() => s().addTransaction({ ...spend, accountId: a }, { installments: 0 })).toThrow('parcelas');
    expect(() => card({ closingDay: 32 })).toThrow('fechamento');
    expect(() => card({ last4: '12' })).toThrow('4 últimos');
    expect(() => s().setBudget('investimentos', 100)).toThrow('Aportes');
    expect(() => s().updateGoal('x', {})).toThrow('Meta não encontrada.');
    expect(() => s().updateCard('x', {})).toThrow('Cartão não encontrado.');
    expect(s().transactions).toBe(before);
  });
  it('arquiva conta com histórico e apaga conta vazia', () => {
    const a = account();
    const b = account();
    s().addTransaction({ ...spend, accountId: a });
    s().removeAccount(a);
    s().removeAccount(b);
    expect(s().accounts).toMatchObject([{ id: a, archived: true }]);
    expect(totals(s().transactions, '2026-01-01', T).expense).toBe(10_000);
  });
  it('conta removida não recebe nada novo, e o histórico dela ainda pode ser corrigido', () => {
    const a = account();
    const b = account();
    const t = s().addTransaction({ ...spend, accountId: a });
    s().removeAccount(a);
    expect(() => s().addTransaction({ ...spend, accountId: a })).toThrow('Esta conta foi removida');
    expect(() => s().addTransaction({ ...spend, type: 'transferencia', categoryId: 'transferencia', accountId: b, toAccountId: a })).toThrow('Esta conta foi removida');
    s().updateTransaction(t, { notes: 'ok' });
    s().updateTransaction(t, { accountId: b });
    expect(s().transactions).toMatchObject([{ id: t, notes: 'ok', accountId: b }]);
  });
  it('remover cartão mantém os gastos e elimina parcelas futuras', () => {
    const c = card();
    s().addTransaction({ ...spend, cardId: c, date: '2026-01-10', method: 'credito' }, { installments: 3 });
    s().removeCard(c);
    expect(s().transactions).toHaveLength(1);
    s().updateTransaction(s().transactions[0].id, { notes: 'ok' });
    expect(s().transactions[0].notes).toBe('ok');
  });
  it('recorrente em conta agenda as próximas; no cartão, não', () => {
    const a = account();
    const c = card();
    s().addTransaction({ ...spend, description: 'Escola', categoryId: 'educacao', accountId: a, date: '2026-01-10', recurrence: 'mensal' });
    s().addTransaction({ ...spend, description: 'Netflix', categoryId: 'assinaturas', cardId: c, date: '2026-01-10', recurrence: 'mensal' });
    expect(s().scheduled).toMatchObject([{ title: 'Escola', type: 'pagar', date: '2026-01-10', doneDates: ['2026-01-10'] }]);
  });
  it('concluir compromisso lança uma vez e desfazer remove', () => {
    const a = account();
    const id = s().addScheduled({ title: 'Condomínio', type: 'pagar', amount: 40_000, date: '2026-01-14', recurrence: 'mensal', accountId: a });
    s().toggleScheduledDone(id, '2026-01-14');
    expect(s().transactions).toMatchObject([{ amount: 40_000, categoryId: 'moradia', date: '2026-01-14' }]);
    s().toggleScheduledDone(id, '2026-01-14');
    expect(s().transactions).toEqual([]);
    // Se o lançamento já existe, concluir não duplica.
    s().addTransaction({ ...spend, description: 'COND', categoryId: 'moradia', amount: 40_000, accountId: a, date: '2026-01-13' });
    s().toggleScheduledDone(id, '2026-01-14');
    expect(s().transactions).toHaveLength(1);
    expect(() => s().toggleScheduledDone(id, '2026-01-20')).toThrow('não ocorre');
  });
  it('compromisso: a categoria escolhida vale ao concluir, e dá para excluir só uma vez', () => {
    const a = account();
    const id = s().addScheduled({ title: 'Aluguel', type: 'pagar', amount: 90_000, date: '2026-01-14', recurrence: 'mensal', accountId: a });
    s().updateScheduled(id, { categoryId: 'filhos' });
    s().toggleScheduledDone(id, '2026-01-14');
    expect(s().transactions[0].categoryId).toBe('filhos');
    expect(() => s().skipScheduled(id, '2026-01-14')).toThrow('já foi concluído');
    s().skipScheduled(id, '2026-02-14');
    const in2 = (m: string) => calendarMonth(s(), m, T).flatMap((d) => d.events).map((e) => [e.date, e.categoryId]);
    expect(in2('2026-02')).toEqual([]);
    expect(in2('2026-03')).toEqual([['2026-03-14', 'filhos']]);
    expect(() => s().toggleScheduledDone(id, '2026-02-14')).toThrow('não ocorre');
    // Uma categoria de receita não serve para uma conta a pagar: volta a sugerida.
    s().updateScheduled(id, { categoryId: 'salario' });
    expect(in2('2026-03')).toEqual([['2026-03-14', 'moradia']]);
    // Sem repetição, excluir uma vez é excluir.
    const once = s().addScheduled({ title: 'IPVA', type: 'pagar', amount: 90_000, date: '2026-02-01', recurrence: 'nenhuma' });
    s().skipScheduled(once, '2026-02-01');
    expect(s().scheduled.map((x) => x.id)).toEqual([id]);
  });
  it('as próximas de um gasto recorrente mantêm a categoria dele e acompanham a mudança', () => {
    const a = account();
    const t = s().addTransaction({ ...spend, description: 'Mensalidade Bidu', categoryId: 'pet', accountId: a, date: '2026-01-10', recurrence: 'mensal' });
    expect(s().scheduled[0].categoryId).toBe('pet');
    s().recategorize(t, 'filhos', { learn: true });
    expect(s().scheduled[0].categoryId).toBe('filhos');
  });
  it('a parcela de uma dívida entra na categoria escolhida para ela', () => {
    const a = account();
    const d = s().addDebt({ name: 'Carro', kind: 'financiamento', balance: 1_000_000, monthlyPayment: 50_000, monthlyRate: 0, remainingInstallments: 20, dueDay: 20 });
    const parcela = () => calendarMonth(s(), '2026-02', T).flatMap((x) => x.events)[0];
    expect(parcela()).toMatchObject({ debtId: d, categoryId: 'financiamentos' });
    s().updateDebt(d, { categoryId: 'transporte' });
    expect(parcela().categoryId).toBe('transporte');
    s().payDebtInstallment(d, a);
    expect(s().transactions[0].categoryId).toBe('transporte');
  });
  it('meta ligada a um investimento segue o valor dele e o devolve ao ser desligada', () => {
    const i = s().addInvestment({ name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 100_000, startDate: T, rateLabel: '105% do CDI', liquidity: 'diaria', taxes: 0 });
    const base = { kind: 'viagem' as const, target: 900_000, saved: 0, deadline: '2027-12-01', monthlyContribution: 5_000 };
    const g = s().addGoal({ ...base, name: 'Viagem', investmentId: i });
    const other = s().addGoal({ ...base, name: 'Carro' });
    expect(() => s().updateGoal(other, { investmentId: i })).toThrow('outra meta');
    expect(() => s().addGoal({ ...base, name: 'Casa', investmentId: i })).toThrow('outra meta');
    expect(() => s().contributeToGoal(g, 1_000)).toThrow('investimento');
    s().removeInvestment(i);
    expect(s().goals[0]).toMatchObject({ saved: 100_000, plan: { place: { assetClass: 'cdb', rateLabel: '105% do CDI', institutionId: 'inter' } } });
    expect(s().goals[0].investmentId).toBeUndefined();
    expect(s().goals[0].plan?.inflation).toBeUndefined();
    s().contributeToGoal(g, 1_000);
    expect(s().goals[0].saved).toBe(101_000);
  });
  it('aporta em metas e investe com histórico', () => {
    const g = s().addGoal({ name: 'Viagem', kind: 'viagem', target: 100_000, saved: 0, deadline: '2026-12-01', monthlyContribution: 5_000 });
    s().contributeToGoal(g, 30_000);
    expect(s().goals[0].saved).toBe(30_000);
    expect(() => s().contributeToGoal(g, -30_001)).toThrow('retirada');
    const plan = { inflation: 0.03, yieldRate: 0.1, raise: 0, price: 'desvaloriza' as const, depreciation: 0.12 };
    s().updateGoal(g, { plan });
    s().contributeToGoal(g, 1);
    expect(s().goals[0]).toMatchObject({ saved: 30_001, plan });
    expect(() => s().updateGoal(g, { plan: { ...plan, inflation: Number.NaN } })).toThrow('inflação');
    const i = s().addInvestment({ name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 100_000, startDate: T, liquidity: 'diaria', taxes: 0, currentValue: 100_000 });
    s().updateInvestment(i, { currentValue: 101_000 });
    expect(s().investments[0].history).toEqual([{ month: '2026-01', value: 101_000, contribution: 100_000, income: 1_000 }]);
  });
  it('aprende categoria e aplica às próximas importações', () => {
    const a = account();
    const csv = (day: string) => `Data;Descrição;Valor\n${day}/01/2026;BAZAR TITO 11;-10,00\n`;
    expect(s().importTransactions({ ...parseStatement(csv('05'), 'x.csv', s()), accountId: a })).toBe(1);
    expect(s().transactions[0].categoryId).toBe('outros');
    expect(s().recategorize(s().transactions[0].id, 'moradia', { learn: true })).toBe(1);
    expect(parseStatement(csv('08'), 'x.csv', s()).rows[0].transaction.categoryId).toBe('moradia');
    s().removeRule(s().rules[0].id);
    expect(parseStatement(csv('08'), 'x.csv', s()).rows[0].transaction.categoryId).toBe('outros');
  });
  it('conecta, sincroniza sem duplicar e desconecta sem deixar rastro fictício', async () => {
    account();
    const p = s().connectInstitution('c6');
    expect(s().connections[0]).toMatchObject({ status: 'sincronizando', demo: true });
    await vi.advanceTimersByTimeAsync(3_000);
    await p;
    const n = s().transactions.length;
    expect(n).toBeGreaterThan(5);
    expect(s().connections[0]).toMatchObject({ status: 'ativa', consentExpires: '2027-01-15' });
    expect(s().accounts[1].name).toContain('demonstração');
    await expect(s().connectInstitution('c6')).rejects.toThrow('já está conectada');
    const q = s().syncConnection(s().connections[0].id);
    await vi.advanceTimersByTimeAsync(3_000);
    await q;
    expect(s().transactions).toHaveLength(n);
    s().disconnect(s().connections[0].id);
    expect([s().connections.length, s().accounts.length, s().transactions.length]).toEqual([0, 1, 0]);
  });
  it('desconectar no meio da conexão não ressuscita dados', async () => {
    const p = s().connectInstitution('c6');
    s().disconnect(s().connections[0].id);
    await vi.advanceTimersByTimeAsync(3_000);
    await p;
    expect([s().connections.length, s().accounts.length, s().transactions.length]).toEqual([0, 0, 0]);
  });
  it('backup inválido não destrói os dados atuais', () => {
    account();
    const before = s().accounts;
    expect(() => s().restoreBackup('{"app":"patrimonio"}')).toThrow();
    expect(s().accounts).toBe(before);
    const json = serializeBackup(s(), 'x');
    s().eraseAll();
    expect(s().profile.onboarded).toBe(false);
    s().restoreBackup(json);
    expect(s().accounts).toEqual(before);
  });
});

describe('progresso do tutorial', () => {
  it('vale para as duas formas de começar e some ao apagar tudo', () => {
    expect(s().settings.tutorial).toBeUndefined();
    s().setSettings({ tutorial: ['inicio', 'inicio'] });
    s().loadDemo();
    expect(s().settings.tutorial).toEqual(['inicio']);
    s().startEmpty('Ana');
    expect(s().settings.tutorial).toEqual(['inicio']);
    s().eraseAll();
    expect(s().settings.tutorial).toBeUndefined();
  });
  it('backup antigo, sem o campo, mantém o que já foi visto; lista estragada é ignorada', () => {
    const old = serializeBackup(s(), 'x');
    s().setSettings({ tutorial: ['inicio'] });
    s().restoreBackup(old);
    expect(s().settings.tutorial).toEqual(['inicio']);
    s().setSettings({ tutorial: ['metas', 7, 'x'.repeat(40)] as string[] });
    expect(s().settings.tutorial).toEqual(['metas']);
  });
});

describe('persistência', () => {
  const reload = async () => { await load(); };
  it('adia a gravação, junta mudanças e grava ao sair do app', async () => {
    await vi.advanceTimersByTimeAsync(600);
    const writes = vi.spyOn(h.disk, 'set');
    for (let i = 0; i < 20; i++) account();
    expect(writes).not.toHaveBeenCalled();
    h.listeners.forEach((l) => l('background'));
    await store.financeStorage.flush();
    expect(writes).toHaveBeenCalledTimes(2); // um pedaço + manifesto
    await reload();
    expect(s().accounts).toHaveLength(20);
  });
  it('foto do perfil: persiste, vai no backup, some ao apagar e recusa o que não é imagem embutida', async () => {
    const photo = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
    s().setProfile({ photo });
    s().setProfile({ name: 'Bia' });
    expect(s().profile).toEqual({ name: 'Bia', onboarded: true, photo });
    await store.financeStorage.flush();
    await reload();
    expect(s().profile.photo).toBe(photo);
    const backup = serializeBackup(s(), T);
    for (const bad of ['https://exemplo.com/a.jpg', 'data:text/html;base64,AAAA', `data:image/jpeg;base64,${'A'.repeat(400_001)}`]) {
      expect(() => s().setProfile({ photo: bad })).toThrow('foto do perfil');
    }
    s().startEmpty('Bia');
    expect(s().profile.photo).toBe(photo);
    s().setProfile({ photo: undefined });
    expect(s().profile).toEqual({ name: 'Bia', onboarded: true });
    s().restoreBackup(backup);
    expect(s().profile.photo).toBe(photo);
    s().eraseAll();
    expect(s().profile.photo).toBeUndefined();
  });
  it('guarda conteúdo maior que o limite de linha do Android em pedaços', async () => {
    s().loadDemo('Ana');
    s().setProfile({ name: 'Ana' });
    const a = s().accounts[0].id;
    s().importTransactions({ format: 'csv', errors: [], rows: Array.from({ length: 4_000 }, (_, i) => ({ duplicate: false, transaction: { ...spend, source: 'arquivo' as const, accountId: a, description: `Item ${i} ${'x'.repeat(60)}` } })) });
    await store.financeStorage.flush();
    expect(Math.max(...[...h.disk.values()].map((v) => v.length))).toBeLessThanOrEqual(400_000);
    expect([...h.disk.keys()].length).toBeGreaterThan(2);
    const before = s().transactions;
    await reload();
    expect(s().transactions).toEqual(before);
  });
  it('dados corrompidos abrem o app vazio e ficam guardados', async () => {
    account();
    await store.financeStorage.flush();
    for (const k of h.disk.keys()) if (k.includes('/')) h.disk.set(k, '{quebrado');
    await reload();
    expect(s().accounts).toEqual([]);
    expect(h.disk.has('patrimonio:dados:recuperacao')).toBe(true);
    expect(store.lastStorageError()).toBeTruthy();
  });
  it('apagar tudo não deixa cópias no aparelho', async () => {
    s().loadDemo();
    await store.financeStorage.flush();
    h.disk.set('patrimonio:dados:recuperacao', 'antigo');
    h.disk.set('patrimonio:dados/1/0', 'orfao');
    s().eraseAll();
    await vi.advanceTimersByTimeAsync(600);
    await store.financeStorage.flush();
    expect(h.disk.size).toBe(2);
    expect([...h.disk.values()].join('')).not.toMatch(/antigo|orfao|Salário/);
  });
  it('falha de gravação não perde a mudança', async () => {
    account();
    h.failing = true;
    await store.financeStorage.flush();
    h.failing = false;
    await store.financeStorage.flush();
    await reload();
    expect(s().accounts).toHaveLength(1);
  });
});

describe('lançamentos ligados a investimentos e dívidas', () => {
  const invest = () => s().addInvestment({ name: 'CDB', assetClass: 'cdb', institutionId: 'nubank', invested: 500_000, startDate: '2025-06-01', liquidity: 'diaria', taxes: 0, currentValue: 550_000 });
  const net = async () => (await import('../domain/networth')).netWorthAt(s(), T).net;

  it('com taxa: aporte, resgate, correção e desfazer', async () => {
    const acc = account();
    const id = s().addInvestment({ name: 'CDB', assetClass: 'cdb', institutionId: 'nubank', invested: 500_000, startDate: '2025-06-02', rateLabel: '105% do CDI', liquidity: 'diaria', taxes: 0 });
    const now = () => liveInvestments(s().investments, s().rates, T)[0];
    const calculated = now().currentValue;
    expect(calculated).toBeGreaterThan(530_000);
    const before = await net();
    const put = s().contributeToInvestment(id, 100_000, acc);
    expect(now()).toMatchObject({ invested: 600_000, currentValue: calculated + 100_000 });
    const got = s().withdrawFromInvestment(id, 60_000, acc);
    expect(now().currentValue).toBe(calculated + 40_000);
    expect(now().invested).toBe(600_000 - Math.round(600_000 * 60_000 / (calculated + 100_000)));
    expect(now().history.every((h) => h.income >= 0)).toBe(true);
    expect(await net()).toBe(before);
    expect(() => s().withdrawFromInvestment(id, 9_000_000, acc)).toThrow('maior');
    s().removeTransaction(got);
    s().removeTransaction(put);
    expect(now()).toMatchObject({ invested: 500_000, currentValue: calculated });
    // Editar o nome não congela o valor; corrigir a data recalcula; informar outro valor recomeça dele.
    s().updateInvestment(id, { name: 'Reserva', currentValue: calculated });
    expect(s().investments[0].valuedAt).toBeUndefined();
    s().updateInvestment(id, { startDate: '2025-09-01' });
    expect(now().currentValue).toBeLessThan(calculated);
    s().updateInvestment(id, { currentValue: 520_000 });
    expect(s().investments[0]).toMatchObject({ currentValue: 520_000, valuedAt: T });
    s().recalculateInvestment(id);
    expect(now().currentValue).toBeLessThan(calculated);
    expect(s().investments[0].valuedAt).toBeUndefined();
  });
  it('sem taxa: resgate não vira prejuízo, e corrigir o total aplicado não vira perda', () => {
    const acc = account();
    const id = s().addInvestment({ name: 'Ações', assetClass: 'acoes', institutionId: 'nubank', invested: 500_000, startDate: '2025-06-01', liquidity: 'd2', taxes: 0, currentValue: 600_000 });
    const t = s().withdrawFromInvestment(id, 300_000, acc);
    expect(s().investments[0]).toMatchObject({ invested: 250_000, currentValue: 300_000 });
    expect(s().investments[0].history.at(-1)).toMatchObject({ contribution: -300_000, income: 0 });
    s().removeTransaction(t);
    expect(s().investments[0]).toMatchObject({ invested: 500_000, currentValue: 600_000 });
    s().updateInvestment(id, { invested: 450_000 });
    expect(s().investments[0]).toMatchObject({ invested: 450_000, currentValue: 600_000 });
    expect(s().investments[0].history.at(-1)).toMatchObject({ contribution: 0, income: 0 });
  });
  it('aporte tira da conta, soma ao investimento e não muda o patrimônio', async () => {
    const acc = s().addAccount({ name: 'Conta', institutionId: 'itau', kind: 'corrente', openingBalance: 300_000 });
    const id = invest();
    expect(await net()).toBe(850_000);
    const t = s().contributeToInvestment(id, 100_000, acc);
    expect(accountBalances(s(), T)[acc]).toBe(200_000);
    expect(s().investments[0]).toMatchObject({ invested: 600_000, currentValue: 650_000 });
    expect(s().investments[0].history.at(-1)).toMatchObject({ contribution: 100_000, income: 0 });
    expect(await net()).toBe(850_000);
    expect(totals(s().transactions, T, T).expense).toBe(0);
    expect(() => s().updateTransaction(t, { amount: 1 })).toThrow('exclua');
    expect(() => s().recategorize(t, 'lazer', { learn: false })).toThrow('categoria');
    s().removeTransaction(t);
    expect(s().investments[0]).toMatchObject({ invested: 500_000, currentValue: 550_000 });
    expect(await net()).toBe(850_000);
  });

  it('parcela abate só a amortização, uma vez por mês, e o calendário não a repete', async () => {
    const { calendarMonth } = await import('../domain/calendar');
    const acc = s().addAccount({ name: 'Conta', institutionId: 'itau', kind: 'corrente', openingBalance: 300_000 });
    const id = s().addDebt({ name: 'Financiamento', kind: 'financiamento', balance: 1_000_000, monthlyPayment: 50_000, monthlyRate: 0.01, remainingInstallments: 24, dueDay: 20 });
    expect(calendarMonth(s(), '2026-01', T)[30].projectedBalance).toBe(250_000);
    const t = s().payDebtInstallment(id, acc);
    // juros = 10.000; amortização = 40.000
    expect(s().debts[0]).toMatchObject({ balance: 960_000, remainingInstallments: 23 });
    expect(await net()).toBe(250_000 - 960_000);
    const days = calendarMonth(s(), '2026-01', T);
    expect(days[30].projectedBalance).toBe(250_000);
    expect(days[19].events).toMatchObject([{ type: 'parcela', done: true }]);
    expect(() => s().payDebtInstallment(id, acc)).toThrow('já foi registrada');
    s().removeTransaction(t);
    expect(s().debts[0]).toMatchObject({ balance: 1_000_000, remainingInstallments: 24 });
  });

  it('a última parcela quita só o que falta', () => {
    const acc = s().addAccount({ name: 'Conta', institutionId: 'itau', kind: 'corrente', openingBalance: 300_000 });
    const id = s().addDebt({ name: 'Empréstimo', kind: 'emprestimo', balance: 10_000, monthlyPayment: 50_000, monthlyRate: 0.02, remainingInstallments: 1, dueDay: 20 });
    s().payDebtInstallment(id, acc);
    expect(s().transactions.at(-1)!.amount).toBe(10_200);
    expect(s().debts[0]).toMatchObject({ balance: 0, remainingInstallments: 0 });
  });
});

describe('demonstração', () => {
  it('reabrir o app não muda o histórico patrimonial e a parcela do carro não se paga duas vezes', async () => {
    vi.setSystemTime(new Date(2026, 0, 28, 12));
    await load();
    s().loadDemo('Ana');
    const before = JSON.stringify(s().netWorthHistory);
    await store.financeStorage.flush();
    await load();
    expect(JSON.stringify(s().netWorthHistory)).toBe(before);
    expect(() => s().payDebtInstallment('demo-d-carro', 'demo-itau')).toThrow('já foi registrada');
  });
});
