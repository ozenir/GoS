import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listBackups } from '../src/backup.ts';
import { verify } from '../src/central/trail.ts';
import { MIGRATIONS, undoLast, versionOf } from '../src/db.ts';
import { backupPath, openState } from '../src/state.ts';
import { doLink, enviar, espere, SENHA } from './apoio.ts';
import { comCentral, type ComCentral, type Navegador } from './apoio-central.ts';

let s: ComCentral;
let c: Navegador;
beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 5, 15, 15) }); s = await comCentral(); c = await s.chefe(); });
afterEach(() => { s.fechar(); vi.useRealTimers(); });
const passar = (ms: number) => vi.setSystemTime(Date.now() + ms);
const MIN = 60_000;
const DIA = 1440 * MIN;
/** Passa o tempo e volta a poder agir. */
const depois = async (ms: number) => { passar(ms); const r = await c.entrar(); expect(r.status).toBe(200); };
const situacao = (id: string, para: string, extra = {}) => c.pedir('usuario/situacao', { id, para, motivo: 'teste', ...extra });
const familia = async (nome: string) => (await c.pedir(`familias?busca=${encodeURIComponent(nome)}`)).body.familias[0];

describe('finanças fora do alcance', () => {
  it('a conexão da Central não lê, não conta e não apaga registros, nem lê o hash das senhas', async () => {
    const ana = await s.conta('ana');
    expect((await enviar(ana, 0, [['transactions/x', { id: 'x', saldo: 987654 }]])).status).toBe(200);
    const db = s.st.central;
    for (const q of ['SELECT * FROM registros', 'SELECT COUNT(*) FROM registros', 'SELECT c.usuario FROM contas c JOIN registros r ON r.espaco_id = c.espaco_id', 'SELECT * FROM historico', 'DELETE FROM registros', 'UPDATE historico SET valor = NULL',
      'SELECT senha FROM contas', 'SELECT * FROM contas', "ATTACH 'x' AS y", 'DROP TABLE auditoria', 'DROP TRIGGER auditoria_sem_exclusao']) expect(() => db.all(q), q).toThrow(/not authorized|prohibited/);
    expect(Number(s.st.db.get('SELECT COUNT(*) AS n FROM registros')!.n)).toBeGreaterThan(0);
  });
  it('nenhuma resposta traz finanças, senhas, chaves ou nomes de espaços', async () => {
    const ana = await s.conta('ana');
    await enviar(ana, 0, [['transactions/x', { id: 'x', saldo: 987654 }]]);
    await ana.pedir('/v1/espacos/criar', { nome: 'Casa Secreta' });
    const f = await familia('');
    const tudo = (await Promise.all(['visao', 'usuarios', `usuario?id=${ana.eu.id}`, 'familias', `familia?id=${f.id}`, 'sessoes', 'seguranca?tipo=entradas', 'auditoria', 'admins', 'sistema', 'eu'].map(async (p) => { const r = await c.pedir(p); expect(r.status, p).toBe(200); return JSON.stringify(r.body); }))).join('');
    const hash = String(s.st.db.get('SELECT senha FROM contas')!.senha);
    for (const x of ['987654', 'saldo', 'Casa Secreta', hash, 'argon2', ana.segredo, c.cookie, c.segredo, s.st.recoveryKey, s.st.panelKey]) expect(tudo).not.toContain(x);
    expect(tudo).toContain('ana');
  });
});

describe('visão geral', () => {
  it('separa cadastrado, ativo, conectado e impedido', async () => {
    const ana = await s.conta('ana');
    await s.conta('bia', 'usuario');
    await s.conta('caio', 'usuario');
    await ana.pedir('/v1/sair', {});
    await situacao(s.id('caio'), 'bloqueada');
    let v = (await c.pedir('visao?dias=7')).body;
    expect(v).toMatchObject({ total: 3, ativos: 3, inativos: 0, conectados: 1, sessoes: 1, impedidos: 1, familias: 1, administradores: 1, novos: { hoje: 3, semana: 3, mes: 3 } });
    expect(v.serie).toHaveLength(7);
    expect(v.serie.at(-1)).toMatchObject({ contas: 3, novas: 3, ativos: 3 });
    expect(v.serie[0]).toMatchObject({ contas: 0, ativos: null });
    await depois(8 * DIA);
    v = (await c.pedir('visao?dias=7')).body;
    expect(v).toMatchObject({ total: 3, ativos: 0, inativos: 3, conectados: 0, novos: { hoje: 0, semana: 0, mes: 3 } });
    expect((await c.pedir('visao?dias=30')).body.ativos).toBe(3);
  });
  it('o último acesso continua depois que a sessão antiga é descartada', async () => {
    await s.conta('ana');
    for (let i = 0; i < 2; i++) { passar(100 * DIA); s.st.daily(Date.now()); }
    expect(s.st.db.get('SELECT COUNT(*) AS n FROM sessoes')!.n).toBe(0);
    await c.entrar();
    expect((await c.pedir('usuarios')).body.usuarios[0].vista).toBe(Date.UTC(2026, 5, 15, 15));
  });
});

describe('usuários', () => {
  it('pesquisa por nome, e-mail e identificador, com filtros, sem tratar o texto como SQL', async () => {
    await s.conta('ana');
    await s.conta('bia', 'usuario');
    s.st.db.run("UPDATE contas SET email = 'bia@exemplo.com', email_em = 1 WHERE usuario = 'bia'");
    await situacao(s.id('bia'), 'desativada');
    const busca = async (q: string) => (await c.pedir(`usuarios?${q}`)).body.usuarios.map((u: any) => u.usuario);
    expect(await busca('busca=AN')).toEqual(['ana']);
    expect(await busca('busca=exemplo.com')).toEqual(['bia']);
    expect(await busca(`busca=${s.id('ana')}`)).toEqual(['ana']);
    expect(await busca('busca=%25')).toEqual([]);
    expect(await busca(`busca=${encodeURIComponent("' OR 1=1 --")}`)).toEqual([]);
    expect(await busca('situacao=desativada')).toEqual(['bia']);
    expect(await busca('situacao=ativa')).toEqual(['ana']);
    expect(await busca('uso=recente&ordem=recentes')).toEqual(['bia', 'ana']);
    expect(await busca('uso=parado')).toEqual([]);
    expect(await busca('ordem=x;DROP')).toEqual(['ana', 'bia']);
  });
  it.each(['desativada', 'bloqueada'])('%s: sai de todos os aparelhos e não entra; liberar devolve o acesso', async (para) => {
    const ana = await s.conta('ana');
    await enviar(ana, 0, [['transactions/x', { id: 'x' }]]);
    expect((await situacao(ana.eu.id, para)).status).toBe(200);
    expect((await ana.pedir('/v1/sessao')).status).toBe(401);
    const r = await s.aparelho().entrar();
    expect(r.status).toBe(403);
    expect(r.body.mensagem).toContain(para);
    expect((await s.aparelho().entrar('ana', 'senha-errada-aqui')).status).toBe(401);
    expect((await situacao(ana.eu.id, 'ativa')).status).toBe(200);
    expect((await ana.entrar()).status).toBe(200);
    expect(Number(s.st.db.get('SELECT COUNT(*) AS n FROM registros')!.n)).toBe(1);
  });
  it('suspensão acaba sozinha na data marcada', async () => {
    const ana = await s.conta('ana');
    expect((await situacao(ana.eu.id, 'suspensa')).body.erro).toBe('ate');
    expect((await situacao(ana.eu.id, 'suspensa', { ate: Date.now() + 2 * DIA })).status).toBe(200);
    expect((await ana.entrar()).status).toBe(403);
    passar(2 * DIA + MIN);
    expect((await ana.entrar()).status).toBe(200);
    await c.entrar();
    expect((await c.pedir('usuarios')).body.usuarios[0].situacao).toBe('ativa');
  });
  it('a família não desfaz o que a Central bloqueou', async () => {
    const ana = await s.conta('ana');
    await s.conta('bia', 'usuario');
    await situacao(s.id('bia'), 'bloqueada');
    const pessoas = (await ana.pedir('/v1/usuarios')).body.usuarios;
    expect(pessoas.find((p: any) => p.usuario === 'bia')).toMatchObject({ bloqueada: false, central: 'bloqueada' });
    await ana.pedir('/v1/usuarios/bloquear', { id: s.id('bia'), bloqueada: true });
    await ana.pedir('/v1/usuarios/bloquear', { id: s.id('bia'), bloqueada: false });
    expect((await s.aparelho().entrar('bia')).status).toBe(403);
    // A família vê o que houve, sem saber quem é o administrador nem de onde.
    const fatos = JSON.stringify((await ana.pedir('/v1/auditoria')).body);
    expect(fatos).toContain('pela Central: bloqueada');
    expect(fatos).not.toContain('chefe');
    expect(fatos).not.toContain(c.ip);
  });
  it('nova senha: o link vai só para a pessoa, e uma conta bloqueada não se recupera por ele', async () => {
    const ana = await s.conta('ana');
    expect((await c.pedir('usuario/senha', { id: ana.eu.id })).body.erro).toBe('correio');
    await s.ligarCorreio();
    expect((await c.pedir('usuario/senha', { id: ana.eu.id })).body.erro).toBe('email');
    s.st.db.run("UPDATE contas SET email = 'ana@exemplo.com', email_em = 1");
    const r = await c.pedir('usuario/senha', { id: ana.eu.id });
    expect(r.status).toBe(200);
    const m = await espere(() => s.correio.find((x) => x.subject === 'Escolha uma nova senha'));
    const link = doLink(m);
    expect(m.to).toBe('ana@exemplo.com');
    expect(JSON.stringify(r.body)).not.toContain(link);
    await situacao(ana.eu.id, 'bloqueada');
    expect((await s.aparelho().pedir('/v1/senha/redefinir', { codigo: link, nova: 'uma-outra-senha-longa' })).status).toBe(403);
    expect((await c.pedir('usuario/senha', { id: ana.eu.id })).body.erro).toBe('situacao');
  });
  it('sessões: encerra uma ou todas', async () => {
    const ana = await s.conta('ana');
    const outro = s.aparelho('app');
    await outro.entrar();
    const l = (await c.pedir('sessoes?busca=iphone')).body;
    expect(l.total).toBe(1);
    expect((await c.pedir('sessao/encerrar', { sessao: l.sessoes[0].id })).status).toBe(200);
    expect([(await outro.pedir('/v1/sessao')).status, (await ana.pedir('/v1/sessao')).status]).toEqual([401, 200]);
    expect((await c.pedir('sessao/encerrar', { sessao: l.sessoes[0].id })).status).toBe(404);
    expect((await c.pedir('usuario/sessoes', { id: ana.eu.id })).body.encerradas).toBe(1);
    expect((await ana.pedir('/v1/sessao')).status).toBe(401);
  });
  it('excluir: confirma o nome, espera sete dias, dá para desistir, e depois apaga tudo', async () => {
    const ana = await s.conta('ana');
    const bia = await s.conta('bia', 'usuario');
    await enviar(bia, 0, [['transactions/x', { id: 'x' }]]);
    const excluir = (id: string, confirmar: string) => c.pedir('usuario/excluir', { id, confirmar, motivo: 'pediu' });
    expect((await excluir(bia.eu.id, 'bi')).body.erro).toBe('confirmar');
    expect((await excluir(ana.eu.id, 'ana')).body.erro).toBe('administrador');
    expect((await excluir(bia.eu.id, 'bia')).status).toBe(200);
    expect((await bia.entrar('bia')).status).toBe(403);
    expect((await situacao(bia.eu.id, 'ativa')).status).toBe(200);
    s.st.daily(Date.now() + 8 * DIA);
    expect((await bia.entrar('bia')).status).toBe(200);
    await excluir(bia.eu.id, 'bia');
    passar(6 * DIA);
    s.st.daily(Date.now());
    expect(s.id('bia')).toBe(bia.eu.id);
    passar(DIA + MIN);
    s.st.daily(Date.now());
    expect(s.st.db.get('SELECT COUNT(*) AS n FROM contas')!.n).toBe(1);
    expect(s.st.db.get('SELECT COUNT(*) AS n FROM registros')!.n).toBe(0);
    expect(s.trilha()).toContain('usuario.excluido:ok:prazo de desistência vencido');
    expect(verify(s.st.central, s.st.vault).integra).toBe(true);
  });
});

describe('famílias', () => {
  /** Ana e Bia na mesma família, com a Casa compartilhada; Davi em outra. */
  async function duas() {
    const ana = await s.conta('ana');
    const bia = await s.conta('bia', 'usuario');
    const casa = (await ana.pedir('/v1/espacos/criar', { nome: 'Casa' })).body.id as string;
    const { codigo } = (await ana.pedir('/v1/espacos/convidar', { id: casa, acesso: 'editar' })).body;
    expect((await bia.pedir('/v1/espacos/entrar', { codigo })).status).toBe(200);
    await enviar(ana, 0, [['transactions/x', { id: 'da-casa', nome: 'conta da casa' }]], { espaco: casa });
    await enviar(bia, 0, [['transactions/x', { id: 'da-bia', nome: 'conta da bia' }]]);
    const nova = (await c.pedir('familia/criar', { nome: 'Souza' })).body;
    const davi = s.aparelho();
    const r = await davi.pedir('/v1/conta', { usuario: 'davi', senha: SENHA, codigo: nova.codigo });
    expect(r.body.papel).toBe('administrador');
    return { ana, bia, casa, davi: Object.assign(davi, { eu: r.body }), souza: nova.id as string, silva: (await familia('ana')).id as string };
  }
  it('lista e detalha com o responsável, sem misturar as pessoas', async () => {
    const f = await duas();
    expect((await familia('souza'))).toMatchObject({ nome: 'Souza', pessoas: 1, suspensa: null, responsavel: { usuario: 'davi' } });
    const d = (await c.pedir(`familia?id=${f.silva}`)).body;
    expect(d.membros.map((m: any) => m.usuario)).toEqual(['ana', 'bia']);
    expect(d.responsavel.usuario).toBe('ana');
    expect(JSON.stringify(d.atividade)).not.toContain('davi');
  });
  it('mudar de família: leva só as finanças pessoais e perde a Casa', async () => {
    const f = await duas();
    expect((await c.pedir('familia/adicionar', { id: f.souza, usuario: 'ninguem' })).status).toBe(404);
    expect((await c.pedir('familia/adicionar', { id: f.souza, usuario: 'ana' })).body.erro).toBe('administrador');
    expect((await c.pedir('familia/adicionar', { id: f.souza, usuario: 'Bia' })).status).toBe(200);
    expect((await enviar(f.bia, 0, [], { espaco: f.casa })).status).toBe(404);
    expect(JSON.stringify((await enviar(f.bia, 0, [])).body)).toContain('da-bia');
    expect((await enviar(f.ana, 0, [], { espaco: f.casa })).body.registros).toHaveLength(1);
    expect((await f.davi.pedir('/v1/usuarios')).body.usuarios.map((u: any) => u.usuario)).toEqual(['bia', 'davi']);
    expect((await f.ana.pedir('/v1/usuarios')).body.usuarios.map((u: any) => u.usuario)).toEqual(['ana']);
    expect((await f.bia.pedir('/v1/sessao')).body).toMatchObject({ organizacao: 'Souza', papel: 'usuario', espacos: [] });
    expect(JSON.stringify((await enviar(f.davi, 0, [])).body)).not.toContain('da-bia');
  });
  it('retirar: a pessoa ganha uma família só dela, sem perder nada pessoal', async () => {
    const f = await duas();
    expect((await c.pedir('familia/retirar', { id: f.souza, conta: f.davi.eu.id })).body.erro).toBe('unica');
    expect((await c.pedir('familia/retirar', { id: f.souza, conta: f.bia.eu.id })).body.erro).toBe('familia');
    expect((await c.pedir('familia/retirar', { id: f.silva, conta: f.bia.eu.id })).status).toBe(200);
    expect((await f.bia.pedir('/v1/sessao')).body).toMatchObject({ organizacao: 'Família de bia', papel: 'administrador', espacos: [] });
    expect(JSON.stringify((await enviar(f.bia, 0, [])).body)).toContain('da-bia');
  });
  it('quem cuidava sozinho da Casa e muda deixa-a com quem ficou', async () => {
    const f = await duas();
    expect((await c.pedir('familia/responsavel', { id: f.silva, conta: f.davi.eu.id })).body.erro).toBe('familia');
    expect((await c.pedir('familia/responsavel', { id: f.silva, conta: f.bia.eu.id })).status).toBe(200);
    expect((await familia('ana')).responsavel.usuario).toBe('bia');
    expect((await c.pedir('familia/adicionar', { id: f.souza, usuario: 'ana' })).status).toBe(200);
    expect((await f.bia.pedir('/v1/espacos')).body.espacos[0]).toMatchObject({ nome: 'Casa', acesso: 'dono' });
    expect((await f.ana.pedir('/v1/espacos')).body.espacos).toEqual([]);
  });
  it('suspender a família tira todos, inclusive por convite pendente; reativar devolve', async () => {
    const f = await duas();
    const { codigo } = (await f.ana.pedir('/v1/usuarios/convidar', { papel: 'usuario' })).body;
    expect((await c.pedir('familia/situacao', { id: f.silva, suspensa: true, motivo: 'pausa' })).status).toBe(200);
    expect([(await f.ana.pedir('/v1/sessao')).status, (await f.davi.pedir('/v1/sessao')).status]).toEqual([401, 200]);
    expect((await f.ana.entrar()).body.mensagem).toContain('família está suspenso');
    expect((await s.aparelho().pedir('/v1/conta', { usuario: 'edu', senha: SENHA, codigo })).status).toBe(403);
    expect((await c.pedir('familia/convite', { id: f.silva })).body.erro).toBe('suspensa');
    expect((await c.pedir('familia/situacao', { id: f.silva, suspensa: true, motivo: 'pausa' })).status).toBe(409);
    expect((await c.pedir('familia/situacao', { id: f.silva, suspensa: false })).status).toBe(200);
    expect((await f.ana.entrar()).status).toBe(200);
  });
  it('um backup antigo não desfaz mudanças de família, bloqueios nem administradores', async () => {
    const f = await duas();
    const x = await s.administrador(c, ['usuarios:ver']);
    const nome = s.st.backupNow(Date.now());
    passar(MIN);
    await c.pedir('familia/adicionar', { id: f.souza, usuario: 'bia' });
    await situacao(f.ana.eu.id, 'bloqueada');
    await c.pedir('familia/situacao', { id: f.souza, suspensa: true, motivo: 'pausa' });
    await c.pedir('admin/remover', { id: x.eu.id });
    const antes = s.trilha().length;
    s.st.restore(backupPath(s.st, nome), '', Date.now());
    expect((await c.pedir('eu')).status).toBe(401);
    await depois(MIN);
    expect((await x.entrar('auxiliar')).status).toBe(401);
    expect((await f.ana.entrar()).body.mensagem).toContain('bloqueada');
    expect((await f.bia.entrar('bia')).body.mensagem).toContain('família está suspenso');
    await c.pedir('familia/situacao', { id: f.souza, suspensa: false });
    expect((await f.bia.entrar('bia')).body).toMatchObject({ organizacao: 'Souza', espacos: [] });
    expect(s.trilha().length).toBeGreaterThan(antes);
    expect(s.trilha()).toContain('backup.restaurado:ok:pelo painel do PC');
    expect(verify(s.st.central, s.st.vault).integra).toBe(true);
  });
});

describe('segurança', () => {
  it('mostra falhas repetidas, bloqueios e eventos suspeitos', async () => {
    const ana = await s.conta('ana');
    const mau = s.aparelho();
    for (let i = 0; i < 6; i++) await mau.entrar('ana', 'senha-errada-aqui');
    await situacao(ana.eu.id, 'bloqueada');
    const r = (await c.pedir('seguranca')).body;
    expect(r.contagem).toMatchObject({ entradas: 0, falhas: 6, suspeitos: 1, bloqueios: 1 });
    expect(r.alvos).toMatchObject([{ usuario: 'ana', falhas: 6, redes: 1 }]);
    expect(r.origens).toMatchObject([{ ip: mau.ip, falhas: 6, contas: 1 }]);
    expect(r.bloqueadas.map((b: any) => b.usuario)).toEqual(['ana']);
    expect(r.eventos[0]).toMatchObject({ evento: 'entrada', ok: false, detalhe: 'tentativas demais' });
  });
  it('aviso de aparelho novo não se cala com um nome repetido vindo de outra rede', async () => {
    const ana = await s.conta('ana', undefined, 'app');
    await s.ligarCorreio();
    s.st.db.run("UPDATE contas SET email = 'ana@exemplo.com', email_em = 1");
    await ana.entrar();
    await s.aparelho('app').entrar();
    await espere(() => s.correio.length === 1);
    expect(s.correio[0].subject).toBe('Novo acesso à sua conta');
  });
});

describe('versões do banco', () => {
  it('atualiza com backup antes e volta atrás sem tocar nas finanças', async () => {
    const ana = await s.conta('ana');
    await enviar(ana, 0, [['transactions/x', { id: 'x' }]]);
    s.st.db.run('PRAGMA wal_checkpoint(TRUNCATE)');
    const pasta = mkdtempSync(join(tmpdir(), 'patrimonio-copia-'));
    cpSync(s.dir, pasta, { recursive: true, filter: (f) => !f.includes('backups') });
    const arquivo = `${pasta}/patrimonio.db`;
    const foto = () => { const d = new DatabaseSync(arquivo, { readOnly: true }); try { return JSON.stringify([d.prepare('SELECT * FROM contas').all(), d.prepare('SELECT * FROM registros').all(), d.prepare("SELECT sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'central%' AND name NOT LIKE 'acessos%' AND name NOT LIKE 'ia\\_%' ESCAPE '\\' ORDER BY name").all()]); } finally { d.close(); } };
    const antes = foto();
    // Voltar uma versão tira só a segurança do Patrick; mais uma, os alertas.
    expect(undoLast(arquivo)).toBe(4);
    expect(foto()).toBe(antes);
    expect(undoLast(arquivo)).toBe(3);
    const admins = () => { const d = new DatabaseSync(arquivo, { readOnly: true }); try { return d.prepare('SELECT COUNT(*) AS n FROM central_admins').get()!.n; } finally { d.close(); } };
    // Voltar uma versão tira os alertas, não a Central.
    expect([foto() === antes, admins()]).toEqual([true, 1]);
    expect(undoLast(arquivo)).toBe(2);
    expect(foto()).toBe(antes);
    expect(() => undoLast(arquivo)).toThrow(/não tem volta/);
    const novo = openState(pasta, 'teste');
    expect(versionOf(arquivo)).toBe(MIGRATIONS.length);
    expect(listBackups(`${pasta}/backups`).map((b) => b.nome)).toEqual([expect.stringContaining('-versao2')]);
    expect(novo.central.get('SELECT COUNT(*) AS n FROM acessos')!.n).toBe(1);
    novo.close();
    expect(foto()).toBe(antes);
    rmSync(pasta, { recursive: true, force: true });
  });
});
