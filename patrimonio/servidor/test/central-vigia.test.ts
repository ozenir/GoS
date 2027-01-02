import { existsSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { decrypt, listBackups } from '../src/backup.ts';
import { csv } from '../src/central/export.ts';
import { openWatch } from '../src/central/watch.ts';
import { backupPath, openState } from '../src/state.ts';
import { ambiente, SENHA } from './apoio.ts';
import { comCentral, type ComCentral, type Navegador } from './apoio-central.ts';

const MIN = 60_000, HORA = 60 * MIN, DIA = 24 * HORA;
let s: ComCentral;
let c: Navegador;
let responde: boolean;
let vigia: ReturnType<typeof openWatch>;
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 5, 15, 15) });
  s = await comCentral();
  c = await s.chefe();
  responde = true;
  vigia = openWatch(s.st, async () => responde);
  s.st.backupNow(Date.now());
  await vigia.tick(Date.now());
});
afterEach(() => { s.fechar(); vi.useRealTimers(); });
const passar = async (ms: number, passo = 5 * MIN) => { for (let t = 0; t < ms; t += passo) { vi.setSystemTime(Date.now() + passo); await vigia.tick(Date.now()); } };
const abertos = async (quem = c) => (await quem.pedir('alertas')).body.abertos as any[];
const titulos = async (quem = c) => (await abertos(quem)).map((a) => a.titulo);
const enviados = async () => { await new Promise((ok) => setTimeout(ok, 20)); return s.correio.splice(0); };
const codigoDe = (m: { lines: string[] }) => m.lines.find((l) => /^[A-Z0-9]{4}-/.test(l))!;
/** Entra de novo: a sessão da Central acaba com 15 minutos sem uso. */
const voltar = async () => { vi.setSystemTime(Date.now() + MIN); expect((await c.entrar()).status).toBe(200); };
const cadastrar = async (quem: Navegador, email: string, graves = false) => {
  expect((await quem.pedir('eu/avisos', { email, graves })).status).toBe(200);
  const [m] = await enviados();
  expect((await quem.pedir('eu/avisos/confirmar', { codigo: codigoDe(m) })).status).toBe(200);
};
const errar = async (usuario: string, vezes: number, ip: string) => { for (let i = 0; i < vezes; i++) s.st.db.run("INSERT INTO auditoria (quando, evento, resultado, conta_id, ip) SELECT ?, 'entrada', 'falha', id, ? FROM contas WHERE usuario = ?", Date.now(), ip, usuario); };

describe('alertas', () => {
  it('um servidor saudável não tem nenhum', async () => {
    await passar(2 * HORA);
    await voltar();
    expect(await abertos()).toEqual([]);
    expect((await c.pedir('eu')).body.alertas).toEqual({ abertos: 0, graves: 0 });
  });
  it('backup que falha abre um alerta só, e ele fecha sozinho quando volta', async () => {
    s.st.lastProblem = 'O último backup falhou (ENOSPC).';
    await passar(20 * MIN);
    await voltar();
    expect(await abertos()).toEqual([expect.objectContaining({ titulo: 'O backup não está em dia', nivel: 'grave', pontual: false, texto: 'O último backup falhou (ENOSPC).' })]);
    // Uma condição não se dispensa: só some quando acaba.
    expect((await c.pedir('alertas/visto', { id: (await abertos())[0].id })).status).toBe(404);
    s.st.backupNow(Date.now());
    await passar(5 * MIN);
    expect(await abertos()).toEqual([]);
    expect((await c.pedir('alertas')).body.antigos[0]).toMatchObject({ titulo: 'O backup não está em dia', por: null });
  });
  it('dois dias sem backup também contam', async () => {
    // O arquivo tem a data de verdade; o relógio do teste é outro.
    utimesSync(join(s.st.backupDir, listBackups(s.st.backupDir)[0].nome), Date.now() / 1000, Date.now() / 1000);
    await passar(2 * DIA + HORA, 10 * MIN);
    await voltar();
    expect(await titulos()).toContain('O backup não está em dia');
  });
  it('o endereço só alerta depois de três falhas seguidas, e volta com uma resposta', async () => {
    responde = false;
    await passar(10 * MIN);
    expect(await abertos()).toEqual([]);
    await passar(5 * MIN);
    await voltar();
    expect(await titulos()).toEqual(['O endereço do app não responde']);
    responde = true;
    await passar(5 * MIN);
    expect(await abertos()).toEqual([]);
  });
  it('conta sob ataque aparece com o nome, e o alerta se fecha depois que param', async () => {
    await s.conta('ana');
    await errar('ana', 9, '198.51.100.7');
    await passar(5 * MIN);
    expect(await abertos()).toEqual([]);
    await errar('ana', 1, '198.51.100.8');
    await passar(5 * MIN);
    expect(await abertos()).toEqual([expect.objectContaining({ titulo: 'Muitas senhas erradas contra uma conta', conta: { id: s.id('ana'), usuario: 'ana' } })]);
    await passar(HORA + 5 * MIN);
    await voltar();
    expect(await abertos()).toEqual([]);
  });
  it('endereços IPv6 da mesma rede contam juntos', async () => {
    await s.conta('ana');
    for (let i = 0; i < 20; i++) await errar('ana', 1, `2001:db8:1:2::${i.toString(16)}`);
    await passar(5 * MIN);
    expect(await titulos()).toContain('Muitas senhas erradas de um mesmo endereço');
  });
  it('tentativas contra a própria Central', async () => {
    for (let i = 0; i < 5; i++) await s.navegador().entrar('chefe', 'errada-errada', '000000');
    await passar(5 * MIN);
    expect(await titulos()).toContain('Tentativas de entrar na Central');
  });
  it('o servidor que parou conta por quanto tempo', async () => {
    vi.setSystemTime(Date.now() + 8 * HORA);
    await vigia.tick(Date.now());
    await voltar();
    const [a] = await abertos();
    expect(a).toMatchObject({ titulo: 'O servidor ficou fora do ar', nivel: 'aviso', pontual: true });
    expect(a.texto).toContain('(8 h)');
    expect((await c.pedir('alertas/visto', { id: a.id })).status).toBe(200);
    expect(await abertos()).toEqual([]);
    expect((await c.pedir('alertas')).body.antigos[0]).toMatchObject({ por: 'chefe' });
    expect(s.trilha().at(-1)).toBe('alerta.visto:ok:1 alerta');
  });
  it('administrador novo, exclusão marcada e entrada de outro aparelho viram alertas; a entrada de sempre, não', async () => {
    await s.conta('ana');
    await s.administrador(c, ['usuarios:ver']);
    await c.pedir('usuario/excluir', { id: s.id('ana'), motivo: 'pedido', confirmar: 'ana' });
    await vigia.tick(Date.now());
    expect((await titulos()).sort()).toEqual(['Conta marcada para exclusão', 'Novo administrador na Central']);
    await c.pedir('alertas/visto', { todos: true });
    await voltar();
    await vigia.tick(Date.now());
    expect(await abertos()).toEqual([]);
    const outro = s.navegador();
    outro.segredo = c.segredo; outro.passo = c.passo;
    vi.setSystemTime(Date.now() + MIN);
    expect((await outro.entrar()).status).toBe(200);
    await vigia.tick(Date.now());
    expect(await abertos()).toEqual([expect.objectContaining({ titulo: 'Novo acesso à Central', admin: 'chefe' })]);
  });
  it('a auditoria alterada por fora vira alerta no mesmo dia', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const fora = new DatabaseSync(join(s.dir, 'patrimonio.db'));
    fora.exec("DROP TRIGGER central_auditoria_sem_edicao; UPDATE central_auditoria SET ip = '1.1.1.1' WHERE id = 1");
    fora.close();
    await passar(DIA, 10 * MIN);
    await voltar();
    expect(await titulos()).toContain('A auditoria da Central foi alterada');
  });
  it('cada pessoa vê só os alertas do que pode ver', async () => {
    await s.conta('ana');
    const x = await s.administrador(c, ['sistema:ver']);
    s.st.lastProblem = 'falhou';
    await errar('ana', 10, '198.51.100.7');
    await passar(5 * MIN);
    expect(await titulos(x)).toEqual(['O backup não está em dia']);
    expect((await titulos()).length).toBe(3);
    expect((await x.pedir('eu')).body.alertas).toEqual({ abertos: 1, graves: 1 });
    const alheio = (await abertos()).find((a) => a.titulo === 'Novo administrador na Central');
    expect((await x.pedir('alertas/visto', { id: alheio.id })).status).toBe(404);
  });
});

describe('alertas por e-mail', () => {
  it('só valem depois do código que chega no endereço', async () => {
    expect((await c.pedir('eu/avisos', { email: 'chefe@exemplo.com' })).body.erro).toBe('correio');
    await s.ligarCorreio();
    expect((await c.pedir('eu/avisos', { email: 'nada' })).status).toBe(400);
    await c.pedir('eu/avisos', { email: 'chefe@exemplo.com', graves: true });
    expect((await c.pedir('eu/avisos')).body).toEqual({ email: null, pendente: 'chefe@exemplo.com', graves: true, correio: true });
    const [m] = await enviados();
    expect(m.to).toBe('chefe@exemplo.com');
    expect((await c.pedir('eu/avisos/confirmar', { codigo: 'AAAA-AAAA-AAAA' })).status).toBe(400);
    expect((await c.pedir('eu/avisos/confirmar', { codigo: codigoDe(m).toLowerCase() })).status).toBe(200);
    expect((await c.pedir('eu')).body.avisos).toBe(true);
    // Trocar ou desligar avisa o endereço antigo.
    await c.pedir('eu/avisos', { email: '' });
    expect((await enviados()).map((x) => [x.to, x.subject])).toEqual([['chefe@exemplo.com', 'Os alertas saem deste e-mail']]);
    expect(JSON.stringify(s.trilha())).not.toContain('exemplo.com');
  });
  it('um código vencido não confirma', async () => {
    await s.ligarCorreio();
    await c.pedir('eu/avisos', { email: 'chefe@exemplo.com' });
    const [m] = await enviados();
    await passar(35 * MIN);
    await voltar();
    expect((await c.pedir('eu/avisos/confirmar', { codigo: codigoDe(m) })).status).toBe(400);
  });
  it('avisa uma vez ao abrir e uma ao resolver, sem repetir', async () => {
    await s.ligarCorreio();
    await cadastrar(c, 'chefe@exemplo.com');
    s.st.lastProblem = 'falhou';
    await passar(HORA);
    const abriu = await enviados();
    expect(abriu).toHaveLength(1);
    expect(abriu[0]).toMatchObject({ to: 'chefe@exemplo.com', subject: 'O backup não está em dia', button: { url: 'https://pc.exemplo.ts.net:8443/admin/#/alertas' } });
    s.st.backupNow(Date.now());
    await passar(HORA);
    expect((await enviados()).map((m) => m.subject)).toEqual(['Resolvido: O backup não está em dia']);
  });
  it('quem escolheu só os graves não recebe os outros, e cada um recebe o que pode ver', async () => {
    await s.ligarCorreio();
    await s.conta('ana', undefined, 'web', { email: 'ana@exemplo.com' });
    await enviados();
    const x = await s.administrador(c, ['sistema:ver']);
    await cadastrar(c, 'chefe@exemplo.com', true);
    await cadastrar(x, 'x@exemplo.com');
    await vigia.tick(Date.now());
    // "Novo administrador" não é grave para um, e não é da conta do outro.
    expect(await enviados()).toEqual([]);
    await errar('ana', 10, '198.51.100.7');
    vi.setSystemTime(Date.now() + 2 * HORA);
    await errar('ana', 10, '198.51.100.7');
    await vigia.tick(Date.now());
    const m = await enviados();
    expect(m.map((e) => [e.to, e.subject]).sort()).toEqual([['chefe@exemplo.com', 'Muitas senhas erradas contra uma conta'], ['x@exemplo.com', 'O servidor ficou fora do ar']]);
    expect(m.find((e) => e.to === 'x@exemplo.com')!.lines.join()).not.toContain('ana');
  });
  it('um administrador removido ou bloqueado para de receber', async () => {
    await s.ligarCorreio();
    const x = await s.administrador(c, ['sistema:ver']);
    await cadastrar(x, 'x@exemplo.com');
    await c.pedir('admin/bloquear', { id: x.eu.id });
    s.st.lastProblem = 'falhou';
    await passar(10 * MIN);
    expect(await enviados()).toEqual([]);
  });
  it('uma enxurrada não vira enxurrada de mensagens', async () => {
    await s.ligarCorreio();
    await cadastrar(c, 'chefe@exemplo.com');
    for (let i = 0; i < 40; i++) {
      vi.setSystemTime(Date.now() + MIN);
      s.st.lastProblem = i % 2 ? null : 'falhou';
      s.st.central.run('DELETE FROM central_saude');
      await vigia.tick(Date.now());
    }
    expect((await enviados()).length).toBeLessThanOrEqual(12);
  });
});

describe('saúde', () => {
  it('mede disco, memória e pedidos, e mostra as quedas', async () => {
    await s.aparelho().pedir('/v1/saude');
    await passar(HORA);
    vi.setSystemTime(Date.now() + 2 * HORA);
    await vigia.tick(Date.now());
    await passar(HORA);
    await voltar();
    const d = (await c.pedir('saude?dias=1')).body;
    expect(d.ultima.disco).toBeGreaterThan(0);
    expect(d.ultima.memoriaTotal).toBeGreaterThan(d.ultima.memoria);
    expect(d.pedidos).toBeGreaterThan(0);
    expect(d.quedas).toHaveLength(1);
    expect(Math.round(d.disponivel)).toBe(50);
    expect(d.serie).toHaveLength(24);
    expect(d.verificacoes.find((v: any) => v.nome === 'Quem recebe os alertas').estado).toBe('warn');
    for (const dias of ['7', '30', 'x', 'constructor']) expect((await c.pedir(`saude?dias=${dias}`)).status).toBe(200);
  });
  it('guarda só 35 dias', async () => {
    vi.setSystemTime(Date.now() + 40 * DIA);
    await vigia.tick(Date.now());
    expect(s.st.central.get('SELECT COUNT(*) AS n FROM central_saude')!.n).toBe(1);
  });
  it('um relógio que volta não cala as medições', async () => {
    vi.setSystemTime(Date.now() - 3 * HORA);
    await vigia.tick(Date.now());
    expect(s.st.central.get('SELECT MAX(quando) AS t FROM central_saude')!.t).toBe(Date.now());
  });
  it('um erro no meio não derruba o servidor nem trava a próxima volta', async () => {
    const ruim = openWatch(s.st, async () => { throw new Error('x'); });
    vi.setSystemTime(Date.now() + 5 * MIN);
    await expect(ruim.tick(Date.now())).resolves.toBeUndefined();
    await expect(ruim.tick(Date.now())).resolves.toBeUndefined();
    expect(readFileSync(join(s.dir, 'servidor.log'), 'utf8')).toContain('vigia: x');
  });
});

describe('exportar', () => {
  it('usuários com os filtros da tela, sem finanças nem senhas, e fica registrado', async () => {
    await s.conta('ana');
    await s.conta('bia', 'usuario');
    const r = (await c.pedir('usuarios/exportar', { busca: 'an' })).body;
    expect(r).toMatchObject({ nome: 'usuarios-2026-06-15.csv', linhas: 1, cortado: false });
    expect(r.conteudo).toMatch(/^\uFEFF"Usuário";"E-mail"/);
    expect(r.conteudo).toContain('"ana"');
    expect(r.conteudo).not.toContain('bia');
    expect(r.conteudo).not.toContain('argon2');
    expect(s.trilha().at(-1)).toBe('usuario.exportado:ok:1 linha');
  });
  it('auditoria por período', async () => {
    const meio = Date.now() + 5 * MIN;
    vi.setSystemTime(meio + MIN);
    await c.pedir('familia/criar', { nome: 'Silva' });
    const depois = (await c.pedir('auditoria/exportar', { de: String(meio) })).body;
    expect(depois.conteudo).toContain('familia.criada');
    expect(depois.conteudo).not.toContain('admin.criado');
    const antes = (await c.pedir('auditoria/exportar', { ate: String(meio) })).body;
    expect(antes.conteudo).toContain('admin.criado');
    expect(antes.conteudo).not.toContain('familia.criada');
    expect((await c.pedir(`auditoria?de=${meio}`)).body.eventos.every((e: any) => e.quando >= meio)).toBe(true);
  });
  it('pede código recente e a permissão do módulo', async () => {
    const x = await s.administrador(c, ['familias:ver']);
    expect((await x.pedir('usuarios/exportar', {})).body.erro).toBe('permissao');
    vi.setSystemTime(Date.now() + 11 * MIN);
    expect((await c.pedir('usuarios/exportar', {})).body.erro).toBe('confirmar');
  });
  it('um nome malicioso não vira fórmula no Excel', () => {
    expect(csv(['a'], [['=1+1'], ['@x'], ['-2'], ['diz "oi";'], [null]])).toBe('\uFEFF"a"\r\n"\'=1+1"\r\n"\'@x"\r\n"\'-2"\r\n"diz ""oi"";"\r\n""\r\n');
  });
});

describe('troca da chave de recuperação', () => {
  it('os backups passam a abrir só com a nova, nas duas pastas, com a mesma data', async () => {
    const segunda = join(s.dir, 'outro-disco');
    expect((await s.acao('/pasta', { pasta: segunda })).status).toBe(200);
    const nome = listBackups(s.st.backupDir)[0].nome;
    const arquivo = join(s.st.backupDir, nome);
    const velha = s.st.recoveryKey, data = Math.round(statSync(arquivo).mtimeMs);
    const r = (await s.acao('/chave/trocar', {})).body;
    expect(r).toMatchObject({ refeitos: 1, outros: 0 });
    expect(r.chave).toMatch(/^([A-Z2-9]{4}-){7}[A-Z2-9]{4}$/);
    expect(r.chave).not.toBe(velha);
    expect((await s.acao('/chave', {})).body.chave).toBe(r.chave);
    for (const f of [arquivo, join(segunda, nome)]) {
      expect(() => decrypt(readFileSync(f), velha)).toThrow();
      expect(decrypt(readFileSync(f), r.chave).length).toBeGreaterThan(0);
    }
    expect(Math.abs(Math.round(statSync(arquivo).mtimeMs) - data)).toBeLessThanOrEqual(1);
    expect(s.trilha().at(-1)).toBe('chave.trocada:ok:1 backup refeito');
    expect(JSON.stringify(s.st.central.all('SELECT * FROM central_auditoria'))).not.toContain(r.chave);
    await s.conta('ana');
    s.st.restore(backupPath(s.st, nome), '', Date.now());
    expect(s.st.db.get('SELECT COUNT(*) AS n FROM contas')!.n).toBe(0);
  });
  it('sem a segunda pasta no lugar, não troca nada', async () => {
    const segunda = join(s.dir, 'outro-disco');
    await s.acao('/pasta', { pasta: segunda });
    rmSync(segunda, { recursive: true });
    const velha = s.st.recoveryKey;
    expect((await s.acao('/chave/trocar', {})).status).toBe(409);
    expect(s.st.recoveryKey).toBe(velha);
    expect(decrypt(readFileSync(join(s.st.backupDir, listBackups(s.st.backupDir)[0].nome)), velha).length).toBeGreaterThan(0);
  });
  it('uma troca interrompida termina na próxima abertura', async () => {
    const a = await ambiente();
    a.st.backupNow(Date.now());
    const nova = 'ABCD-EFGH-JKLM-NPQR-STUV-WXYZ-2345-6789';
    writeFileSync(join(a.dir, 'chave-de-recuperacao.nova.txt'), nova);
    const st = openState(a.dir, 'teste');
    expect(st.recoveryKey).toBe(nova);
    expect(existsSync(join(a.dir, 'chave-de-recuperacao.nova.txt'))).toBe(false);
    expect(decrypt(readFileSync(join(st.backupDir, listBackups(st.backupDir)[0].nome)), nova).length).toBeGreaterThan(0);
    st.close();
    a.fechar();
  });
  it('um backup de outro PC fica como estava', async () => {
    const a = await ambiente();
    a.st.backupNow(Date.now());
    const f = join(a.st.backupDir, listBackups(a.st.backupDir)[0].nome);
    writeFileSync(join(s.st.backupDir, 'patrimonio-2026-01-01.backup'), readFileSync(f));
    expect((await s.acao('/chave/trocar', {})).body).toMatchObject({ refeitos: 1, outros: 1 });
    expect(decrypt(readFileSync(join(s.st.backupDir, 'patrimonio-2026-01-01.backup')), a.st.recoveryKey).length).toBeGreaterThan(0);
    a.fechar();
  });
});

describe('restauração', () => {
  it('leva os alertas, as medições e os e-mails de hoje, não os do backup', async () => {
    await s.ligarCorreio();
    await cadastrar(c, 'chefe@exemplo.com');
    const nome = s.st.backupNow(Date.now());
    s.st.lastProblem = 'falhou';
    await passar(10 * MIN);
    await enviados();
    await cadastrar(c, 'novo@exemplo.com');
    s.st.lastProblem = null;
    s.st.restore(backupPath(s.st, nome), '', Date.now());
    await vigia.tick(Date.now());
    const db = s.st.central;
    expect(db.get('SELECT email FROM central_avisos')!.email).toBe('novo@exemplo.com');
    expect(Number(db.get('SELECT COUNT(*) AS n FROM central_saude')!.n)).toBeGreaterThan(2);
    expect(db.all('SELECT titulo FROM central_alertas WHERE pontual = 1').map((r) => r.titulo)).toEqual(['Um backup foi restaurado']);
    expect(SENHA).toBeTruthy();
  });
});
