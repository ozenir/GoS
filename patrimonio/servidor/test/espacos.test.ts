import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MIGRATIONS, openDb } from '../src/db.ts';
import { type Ambiente, ambiente, enviar, SENHA } from './apoio.ts';

let e: Ambiente;
beforeEach(async () => { e = await ambiente(); });
afterEach(() => e.fechar());

type Conta = Awaited<ReturnType<Ambiente['conta']>>;
const LUZ = ['transactions/luz', { description: 'segredo-da-casa' }];
const criar = async (a: Conta, nome = 'Casa') => String((await a.pedir('/v1/espacos/criar', { nome })).body.id);
const convite = async (a: Conta, id: string, acesso = 'editar') => (await a.pedir('/v1/espacos/convidar', { id, acesso })).body as { codigo: string; contaNova: boolean };
const entrar = async (dono: Conta, b: Conta, id: string, acesso = 'editar') => b.pedir('/v1/espacos/entrar', { codigo: (await convite(dono, id, acesso)).codigo });
const pessoas = async (a: Conta) => ((await a.pedir('/v1/espacos')).body.espacos[0]?.pessoas ?? []).map((p: any) => `${p.usuario}:${p.acesso}`);
/** Ana (administradora) é dona da Casa; Bia entra com o acesso pedido. */
async function casa(acesso = 'editar') {
  const ana = await e.conta('ana');
  const bia = await e.conta('bia', 'usuario');
  const id = await criar(ana);
  expect((await entrar(ana, bia, id, acesso)).body).toEqual({ id, nome: 'Casa', acesso });
  return { ana, bia, id };
}

describe('espaço compartilhado', { timeout: 30_000 }, () => {
  it('o que um grava o outro recebe, com o nome de quem gravou, e o pessoal continua separado', async () => {
    const { ana, bia, id } = await casa();
    await enviar(ana, 0, [['transactions/salario', { v: 'segredo-da-ana' }]]);
    expect((await enviar(ana, 0, [LUZ], { espaco: id })).body).toMatchObject({ situacao: 'em-dia', rev: 1, acesso: 'dono' });
    const r = (await enviar(bia, 0, [], { espaco: id })).body;
    expect(r).toMatchObject({ situacao: 'juntar', registros: [LUZ], autores: { 'transactions/luz': 'ana' }, acesso: 'editar' });
    // Mudar não troca quem registrou, e o aparelho não consegue dizer que foi outra pessoa.
    await enviar(bia, 1, [['transactions/luz', { v: 2 }], ['transactions/agua', { v: 1, autor: 'ana', autor_id: 1 }]], { espaco: id, autores: { 'transactions/agua': 'ana' } });
    expect((await enviar(ana, 0, [], { espaco: id })).body.autores).toEqual({ 'transactions/luz': 'ana', 'transactions/agua': 'bia' });
    expect((await enviar(bia, 0, [])).body).toMatchObject({ situacao: 'em-dia', rev: 0 });
    expect(JSON.stringify((await enviar(bia, 0, [], { espaco: id })).body)).not.toContain('segredo-da-ana');
    expect((await bia.pedir('/v1/sessao')).body.espacos).toEqual([{ id, nome: 'Casa', acesso: 'editar' }]);
  });
  it('um esquema fora da faixa é recusado e não trava o espaço para o dono', async () => {
    const { ana, bia, id } = await casa();
    await enviar(ana, 0, [LUZ], { espaco: id });
    for (const esquema of [Number.MAX_SAFE_INTEGER, -1, 2000]) expect((await enviar(bia, 1, [['transactions/x', { v: 1 }]], { espaco: id, esquema })).status).toBe(400);
    expect((await enviar(ana, 1, [], { espaco: id })).body).toMatchObject({ situacao: 'em-dia', rev: 1 });
    expect((await enviar(ana, 1, [['transactions/agua', { v: 1 }]], { espaco: id })).body).toMatchObject({ situacao: 'em-dia', rev: 2 });
  });
  it('um app atrasado ainda lê, mas não grava, quando o espaço já usa um esquema mais novo', async () => {
    const { ana, bia, id } = await casa();
    await enviar(ana, 0, [LUZ], { espaco: id, esquema: 5 });
    expect((await enviar(bia, 0, [], { espaco: id, esquema: 4 })).body).toMatchObject({ situacao: 'juntar', registros: [LUZ] });
    expect((await enviar(bia, 1, [['transactions/x', { v: 1 }]], { espaco: id, esquema: 4 })).status).toBe(426);
  });
  it('perfil e tutorial de uma pessoa não entram no espaço dos outros', async () => {
    const { bia, id } = await casa();
    for (const k of ['profile/eu', 'tutorial/eu']) expect((await enviar(bia, 0, [[k, {}]], { espaco: id })).status).toBe(400);
  });
  it('quem não participa não lê, não grava e não administra, nem sendo administrador do servidor', async () => {
    const ana = await e.conta('ana');
    const bia = await e.conta('bia', 'usuario');
    const id = await criar(bia);
    await enviar(bia, 0, [LUZ], { espaco: id });
    e.st.db.run("INSERT INTO organizacoes (uid, nome, criada) VALUES ('x', 'Outra', 0)");
    const fora = await e.conta('leo', 'administrador', 'web', {}, Number(e.st.db.get('SELECT MAX(id) AS id FROM organizacoes')?.id));
    const codigo = (await convite(bia, id)).codigo;
    expect((await fora.pedir('/v1/espacos/entrar', { codigo })).status).toBe(403);
    for (const x of [ana, fora]) {
      const inexistente = await enviar(x, 0, [], { espaco: 'nao-existe' });
      for (const alvo of [id, { $ne: '' }, 1, null, "' OR 1=1 --"]) {
        const r = await enviar(x, 0, [LUZ], { espaco: alvo });
        expect([r.status, r.body]).toEqual([404, inexistente.body]);
      }
      for (const [rota, extra] of [['convidar', { acesso: 'editar' }], ['acesso', { pessoa: bia.eu.id, acesso: 'ver' }], ['remover', { pessoa: bia.eu.id }], ['excluir', {}], ['renomear', { nome: 'Minha' }], ['sair', {}]] as const) {
        expect([rota, (await x.pedir(`/v1/espacos/${rota}`, { id, ...extra })).status]).toEqual([rota, 404]);
      }
      expect((await x.pedir('/v1/espacos')).body.espacos).toEqual([]);
      expect(JSON.stringify((await x.pedir('/v1/meus-dados', {})).body)).not.toContain('segredo-da-casa');
    }
    expect((await enviar(bia, 1, [], { espaco: id })).body.rev).toBe(1);
  });
  it('quem só pode ver recebe tudo e não grava nada', async () => {
    const { ana, bia, id } = await casa('ver');
    await enviar(ana, 0, [LUZ], { espaco: id });
    expect((await enviar(bia, 0, [], { espaco: id })).body.registros).toEqual([LUZ]);
    for (const r of [[['transactions/x', {}]], [['transactions/luz', null]]]) expect((await enviar(bia, 1, r, { espaco: id })).body.erro).toBe('so-ver');
    // O acesso novo vale no pedido seguinte, nos dois sentidos.
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: bia.eu.id, acesso: 'editar' });
    expect((await enviar(bia, 1, [['transactions/x', {}]], { espaco: id })).body).toMatchObject({ rev: 2, acesso: 'editar' });
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: bia.eu.id, acesso: 'ver' });
    expect((await enviar(bia, 2, [['transactions/x', null]], { espaco: id })).status).toBe(403);
  });
  it('só quem é dono administra, e confirmando a senha', async () => {
    const { ana, bia, id } = await casa();
    for (const [rota, extra] of [['convidar', { acesso: 'ver' }], ['acesso', { pessoa: bia.eu.id, acesso: 'dono' }], ['remover', { pessoa: ana.eu.id }], ['excluir', {}], ['renomear', { nome: 'Minha' }]] as const) {
      expect([rota, (await bia.pedir(`/v1/espacos/${rota}`, { id, ...extra })).status]).toEqual([rota, 403]);
    }
    expect(e.eventos().filter((x) => x === 'acesso.negado:falha')).toHaveLength(5);
    e.st.db.run('UPDATE sessoes SET confirmada = 0');
    for (const rota of ['convidar', 'acesso', 'remover', 'excluir']) expect((await ana.pedir(`/v1/espacos/${rota}`, { id, acesso: 'ver', pessoa: bia.eu.id })).body.erro).toBe('confirmar');
    expect(await pessoas(ana)).toEqual(['ana:dono', 'bia:editar']);
  });
  it('quem foi retirado perde o acesso na hora', async () => {
    const { ana, bia, id } = await casa();
    await ana.pedir('/v1/espacos/remover', { id, pessoa: bia.eu.id });
    expect((await enviar(bia, 0, [], { espaco: id })).body.erro).toBe('espaco');
    expect((await bia.pedir('/v1/sessao')).body.espacos).toEqual([]);
    expect(await pessoas(ana)).toEqual(['ana:dono']);
  });
});

describe('convites do espaço', { timeout: 30_000 }, () => {
  it('valem uma vez, por 24 horas, e só enquanto quem convidou é dono', async () => {
    const { ana, bia, id } = await casa();
    const leo = await e.conta('leo', 'usuario');
    const { codigo } = await convite(ana, id);
    expect((await bia.pedir('/v1/espacos/entrar', { codigo })).status).toBe(409);
    expect((await Promise.all([leo.pedir('/v1/espacos/entrar', { codigo }), leo.pedir('/v1/espacos/entrar', { codigo })])).map((r) => r.status).sort()).toEqual([200, 403]);
    const vencido = await convite(ana, id);
    e.st.db.run('UPDATE fichas SET expira = 1');
    const eva = await e.conta('eva', 'usuario');
    expect((await eva.pedir('/v1/espacos/entrar', { codigo: vencido.codigo })).status).toBe(403);
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: bia.eu.id, acesso: 'dono' });
    const daBia = [await convite(bia, id), await convite(bia, id)];
    await ana.pedir('/v1/usuarios/bloquear', { id: bia.eu.id, bloqueada: true });
    expect((await eva.pedir('/v1/espacos/entrar', { codigo: daBia[0].codigo })).status).toBe(403);
    await ana.pedir('/v1/usuarios/bloquear', { id: bia.eu.id, bloqueada: false });
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: bia.eu.id, acesso: 'editar' });
    expect((await eva.pedir('/v1/espacos/entrar', { codigo: daBia[1].codigo })).status).toBe(403);
  });
  it('de quem pode convidar para o servidor, também criam a conta; dos outros, não', async () => {
    const { ana, bia, id } = await casa();
    const c = await convite(ana, id, 'ver');
    expect(c.contaNova).toBe(true);
    const leo = e.aparelho();
    expect((await leo.pedir('/v1/conta', { usuario: 'leo', senha: SENHA, codigo: c.codigo })).body).toMatchObject({ papel: 'usuario', espacos: [{ id, acesso: 'ver' }] });
    const outro = await criar(bia, 'Viagem');
    const d = await convite(bia, outro);
    expect(d.contaNova).toBe(false);
    const nova = (codigo: string) => e.aparelho().pedir('/v1/conta', { usuario: 'eva', senha: SENHA, codigo }).then((r) => r.status);
    expect(await nova(d.codigo)).toBe(403);
    // A tentativa não gasta o código.
    expect((await ana.pedir('/v1/espacos/entrar', { codigo: d.codigo })).status).toBe(200);
    // Quem deixou de poder convidar não cria contas com um código antigo.
    await ana.pedir('/v1/usuarios/papel', { id: bia.eu.id, papel: 'gerente' });
    const antigo = await convite(bia, outro);
    await ana.pedir('/v1/usuarios/papel', { id: bia.eu.id, papel: 'usuario' });
    expect(await nova(antigo.codigo)).toBe(403);
  });
  it('nome e acesso são conferidos, e há limite de tentativas', async () => {
    const ana = await e.conta('ana');
    for (const nome of ['', '   ', 'x'.repeat(31), 5, null]) expect((await ana.pedir('/v1/espacos/criar', { nome })).status).toBe(400);
    const id = await criar(ana, '<b>Casa</b>');
    expect((await ana.pedir('/v1/espacos')).body.espacos[0].nome).toBe('b Casa /b');
    for (const acesso of ['dono', 'admin', undefined]) expect((await ana.pedir('/v1/espacos/convidar', { id, acesso })).status).toBe(400);
    let r = 0;
    for (let i = 0; i < 25 && r !== 429; i++) r = (await ana.pedir('/v1/espacos/entrar', { codigo: `AAAA-AAAA-AA${i}` })).status;
    expect(r).toBe(429);
  });
});

describe('saída e exclusão', { timeout: 30_000 }, () => {
  const sobra = () => ['espacos', 'membros', 'registros', 'historico'].map((t) => Number(e.st.db.get(`SELECT COUNT(*) AS n FROM ${t}`)?.n));
  it('sempre sobra um dono, e o último a sair leva o espaço junto', async () => {
    const { ana, bia, id } = await casa();
    await enviar(ana, 0, [LUZ], { espaco: id });
    expect((await ana.pedir('/v1/espacos/sair', { id })).body.erro).toBe('dono');
    expect((await ana.pedir('/v1/espacos/acesso', { id, pessoa: ana.eu.id, acesso: 'ver' })).body.erro).toBe('dono');
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: bia.eu.id, acesso: 'dono' });
    expect((await ana.pedir('/v1/espacos/sair', { id })).status).toBe(200);
    expect(await pessoas(bia)).toEqual(['bia:dono']);
    expect((await bia.pedir('/v1/espacos/sair', { id })).status).toBe(200);
    expect(sobra()).toEqual([2, 0, 0, 0]);
  });
  it('excluir a conta passa a Casa para outra pessoa; sozinha, a Casa some', async () => {
    const { ana, bia, id } = await casa('ver');
    const leo = await e.conta('leo', 'usuario');
    await entrar(ana, leo, id, 'editar');
    await enviar(ana, 0, [LUZ], { espaco: id });
    await ana.pedir('/v1/usuarios/papel', { id: bia.eu.id, papel: 'administrador' });
    expect((await ana.pedir('/v1/conta/excluir', { senha: SENHA })).status).toBe(200);
    expect(await pessoas(leo)).toEqual(['bia:ver', 'leo:dono']);
    // O lançamento fica, sem o nome de quem não existe mais.
    expect((await enviar(leo, 0, [], { espaco: id })).body).toMatchObject({ registros: [LUZ], autores: {} });
    await criar(bia, 'Só minha');
    await bia.pedir('/v1/espacos/sair', { id });
    await bia.pedir('/v1/usuarios/papel', { id: leo.eu.id, papel: 'administrador' });
    await bia.pedir('/v1/conta/excluir', { senha: SENHA });
    expect(sobra()).toEqual([2, 1, 1, 1]);
  });
  it('excluir a Casa apaga tudo dela e nada do pessoal', async () => {
    const { ana, bia, id } = await casa();
    await enviar(bia, 0, [['goals/1', 1]]);
    await enviar(bia, 0, [LUZ], { espaco: id });
    expect((await ana.pedir('/v1/espacos/excluir', { id })).status).toBe(200);
    expect(sobra()).toEqual([2, 0, 1, 1]);
    expect((await enviar(bia, 1, [])).body.rev).toBe(1);
  });
  it('um backup antigo não devolve o acesso de quem foi retirado', async () => {
    const { ana, bia, id } = await casa();
    const leo = await e.conta('leo', 'usuario');
    await entrar(ana, leo, id);
    const nome = e.st.backupNow(Date.now(), '-antes');
    await ana.pedir('/v1/espacos/remover', { id, pessoa: bia.eu.id });
    await ana.pedir('/v1/espacos/acesso', { id, pessoa: leo.eu.id, acesso: 'ver' });
    e.st.restore(join(e.st.backupDir, nome), '', Date.now());
    await ana.entrar('ana');
    expect(await pessoas(ana)).toEqual(['ana:dono', 'leo:ver']);
  });
  it('a pessoa leva embora também o que está nos espaços dela', async () => {
    const { ana, bia, id } = await casa('ver');
    await enviar(ana, 0, [LUZ], { espaco: id });
    expect((await bia.pedir('/v1/meus-dados', {})).body.espacos).toEqual([{ nome: 'Casa', acesso: 'ver', registros: { 'transactions/luz': { description: 'segredo-da-casa' } } }]);
  });
});

it('um banco da versão anterior ganha os espaços sem perder nada', () => {
  const file = join(e.dir, 'antigo.db');
  const old = new DatabaseSync(file);
  old.exec(`${MIGRATIONS[0]} PRAGMA user_version = 1;
    INSERT INTO organizacoes VALUES (1, 'o', 'Casa', 0); INSERT INTO espacos VALUES (1, 3, 0);
    INSERT INTO contas VALUES (1, 'u', 1, 1, 'ana', NULL, NULL, 'x', 0, 'administrador', 0, NULL); INSERT INTO registros VALUES (1, 'goals/1', 3, x'00');`);
  old.close();
  const db = openDb(file);
  expect(db.get('SELECT rev, uid FROM espacos')).toMatchObject({ rev: 3, uid: null });
  expect(db.get('SELECT chave, autor_id FROM registros')).toMatchObject({ chave: 'goals/1', autor_id: null });
  expect(db.all('SELECT * FROM membros')).toEqual([]);
  db.close();
});
