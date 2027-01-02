import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ROUTES } from '../src/central/server.ts';
import { codeAt, matchCode, newSecret, stepOf } from '../src/central/totp.ts';
import { verify } from '../src/central/trail.ts';
import { createAdminInvite } from '../src/central/admins.ts';
import { SENHA } from './apoio.ts';
import { comCentral, type ComCentral, REDE } from './apoio-central.ts';

let s: ComCentral;
beforeEach(async () => { vi.useFakeTimers({ toFake: ['Date'], now: Date.UTC(2026, 5, 15, 15) }); s = await comCentral(); });
afterEach(() => { s.fechar(); vi.useRealTimers(); });
const passar = (ms: number) => vi.setSystemTime(Date.now() + ms);
const MIN = 60_000;

describe('código do autenticador', () => {
  it('segue a RFC 6238', () => {
    // Vetores do apêndice B, com o segredo "12345678901234567890".
    const rfc = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';
    expect([59, 1111111109, 1234567890, 20000000000].map((t) => codeAt(rfc, stepOf(t * 1000)))).toEqual(['287082', '081804', '005924', '353130']);
    const x = newSecret();
    const now = Date.now();
    expect(x).toMatch(/^[A-Z2-7]{32}$/);
    expect(matchCode(x, codeAt(x, stepOf(now)), stepOf(now), now)).toBeNull();
    expect(matchCode(x, codeAt(x, stepOf(now) - 2), 0, now)).toBeNull();
  });
});

describe('quem chega à Central', () => {
  it('só este PC ou a rede privada; nunca o túnel público nem outro site', async () => {
    const c = await s.chefe();
    expect((await c.pedir('eu')).status).toBe(200);
    for (const h of [
      { 'tailscale-user-login': undefined }, { 'tailscale-funnel-request': '?1' }, { 'x-forwarded-host': 'outro.ts.net:8443' }, { 'x-forwarded-host': 'pc.exemplo.ts.net' },
      { 'x-central': undefined }, { origin: 'https://mau.exemplo' }, { origin: 'https://pc.exemplo.ts.net' }, { 'sec-fetch-site': 'cross-site' }, { 'sec-fetch-site': 'same-site' },
    ]) expect((await c.pedir('eu', undefined, h)).status, JSON.stringify(h)).toBe(403);
    expect((await c.pedir('eu/codigos', {}, { origin: undefined })).status).toBe(403);
    const local = { 'x-forwarded-for': undefined, 'x-forwarded-host': undefined, 'x-forwarded-proto': undefined, 'tailscale-user-login': undefined, origin: s.central };
    expect((await c.pedir('eu', undefined, local)).status).toBe(200);
    expect((await c.pedir('eu', undefined, { ...local, origin: 'http://localhost:9' })).status).toBe(403);
  });
  it('a porta pública do app e o painel não conhecem a Central', async () => {
    const c = await s.chefe();
    const h = { cookie: `__Host-central=${c.cookie}`, 'x-central': '1', 'x-patrimonio': 'web' };
    for (const p of ['/admin/api/eu', '/admin/api/usuarios', '/admin/', '/v1/admin/usuarios']) expect((await fetch(s.url + p, { headers: h })).status, p).toBe(404);
  });
  it('sem sessão, nenhuma rota responde além da entrada e do convite', async () => {
    const x = s.navegador();
    for (const [nome, rota] of Object.entries(ROUTES)) {
      if (rota.need === 'aberta') continue;
      const [metodo, caminho] = nome.split(' ');
      expect((await x.pedir(caminho, metodo === 'POST' ? {} : undefined)).status, nome).toBe(401);
    }
    expect(Object.entries(ROUTES).filter(([, r]) => r.need === 'aberta').map(([n]) => n)).toEqual(['POST entrar', 'POST convite', 'POST convite/aceitar']);
    expect((await x.pedir('constructor')).status).toBe(404);
  });
  it('a sessão do app não abre a Central, mesmo de quem administra a família', async () => {
    const ana = await s.conta('ana');
    expect(ana.eu.papel).toBe('administrador');
    const x = s.navegador();
    x.cookie = ana.segredo;
    expect((await x.pedir('eu')).status).toBe(401);
    expect((await s.navegador().entrar('ana', SENHA, '123456')).status).toBe(401);
  });
});

describe('primeiro Super Admin', () => {
  it('nasce de um link do painel do PC, com senha forte e autenticador, uma vez só', async () => {
    expect((await s.acao('/central', {}, 'chave errada')).status).toBe(403);
    const caminho = (await s.acao('/central', {})).body.caminho as string;
    const codigo = caminho.split('=')[1];
    const x = s.navegador();
    expect((await x.pedir('convite', { codigo: 'a'.repeat(43) })).status).toBe(403);
    const aberto = await x.pedir('convite', { codigo });
    expect(aberto.body.qr).toMatch(/^data:image\/gif/);
    const totp = codeAt(aberto.body.segredo, stepOf(Date.now()));
    expect((await x.pedir('convite/aceitar', { codigo, usuario: 'chefe', senha: 'curta', totp })).status).toBe(400);
    expect((await x.pedir('convite/aceitar', { codigo, usuario: 'chefe', senha: SENHA, totp: '000000' })).body.erro).toBe('codigo');
    expect((await x.pedir('convite/aceitar', { codigo, usuario: 'chefe', senha: SENHA })).body.erro).toBe('codigo');
    const r = await x.pedir('convite/aceitar', { codigo, usuario: 'chefe', senha: SENHA, totp });
    expect(r.status).toBe(200);
    expect(r.body.codigos).toHaveLength(10);
    expect(r.body.eu.total).toBe(true);
    expect(r.body.token).toBeUndefined();
    expect(r.headers.get('set-cookie')).toMatch(/^__Host-central=[\w-]{43}; Path=\/; HttpOnly; Secure; SameSite=Strict$/);
    expect((await s.navegador().aceitar(caminho, 'outro')).status).toBe(403);
    expect((await s.acao('/central', {})).status).toBe(409);
  });
  it('dois links abertos antes não criam dois', async () => {
    const [a, b] = [createAdminInvite(s.st, Date.now(), { total: true, permissions: [] }), createAdminInvite(s.st, Date.now(), { total: true, permissions: [] })];
    const r = await Promise.all([s.navegador().aceitar(a, 'primeira'), s.navegador().aceitar(b, 'segunda')]);
    expect(r.map((x) => x.status).sort()).toEqual([200, 403]);
    expect(s.st.central.get('SELECT COUNT(*) AS n FROM central_admins')!.n).toBe(1);
  });
  it('o link vence em uma hora', async () => {
    const { caminho } = (await s.acao('/central', {})).body;
    passar(61 * MIN);
    expect((await s.navegador().aceitar(caminho)).status).toBe(403);
  });
  it('quem perdeu o autenticador refaz pelo painel do PC, e o antigo deixa de valer', async () => {
    const c = await s.chefe();
    const antigo = c.segredo;
    const novo = s.navegador();
    expect((await novo.aceitar((await s.acao('/central', { id: c.eu.id })).body.caminho, 'ignorado', 'outra-senha-bem-longa')).body.eu.usuario).toBe('chefe');
    expect((await c.pedir('eu')).status).toBe(401);
    passar(MIN);
    expect((await s.navegador().entrar('chefe', SENHA, codeAt(antigo, stepOf(Date.now())))).status).toBe(401);
    expect((await novo.entrar('chefe', 'outra-senha-bem-longa')).status).toBe(200);
  });
});

describe('entrada', () => {
  it('pede senha e código juntos, e a recusa não diz qual falhou', async () => {
    const c = await s.chefe();
    passar(MIN);
    const x = s.navegador();
    const recusas = [await x.entrar('chefe', 'senha-errada-aqui', c.codigo()), await x.entrar('chefe', SENHA, '000000'), await x.entrar('chefe', SENHA, ''), await x.entrar('ninguem', SENHA, '000000')];
    expect(new Set(recusas.map((r) => `${r.status} ${r.body.mensagem}`))).toEqual(new Set(['401 Usuário, senha ou código incorretos.']));
    // O código certo mandado com a senha errada não foi gasto.
    x.segredo = c.segredo;
    expect((await x.entrar()).status).toBe(200);
    expect(s.trilha().filter((l) => l.startsWith('entrada:falha'))).toEqual(['entrada:falha:senha incorreta', 'entrada:falha:código incorreto', 'entrada:falha:código incorreto', 'entrada:falha:administrador inexistente']);
  });
  it('um código não entra duas vezes, nem com dois pedidos ao mesmo tempo', async () => {
    const c = await s.chefe();
    passar(MIN);
    const codigo = c.codigo();
    const r = await Promise.all([s.navegador().entrar('chefe', SENHA, codigo), s.navegador().entrar('chefe', SENHA, codigo)]);
    expect(r.map((x) => x.status).sort()).toEqual([200, 401]);
  });
  it('código de recuperação serve uma vez', async () => {
    const c = await s.chefe();
    expect((await s.navegador().entrar('chefe', SENHA, c.codigos[0].toLowerCase())).status).toBe(200);
    expect((await s.navegador().entrar('chefe', SENHA, c.codigos[0])).status).toBe(401);
    expect((await c.pedir('eu')).body.codigos).toBe(9);
  });
  it('força bruta tranca, e o registro não cresce sem fim', async () => {
    const c = await s.chefe();
    const x = s.navegador();
    for (let i = 0; i < 5; i++) expect((await x.entrar('chefe', 'errada-errada', '000000')).status).toBe(401);
    x.segredo = c.segredo;
    const r = await x.entrar();
    expect(r.status).toBe(429);
    expect(Number(r.headers.get('retry-after'))).toBeGreaterThan(0);
    for (let i = 0; i < 60; i++) await x.entrar('chefe', 'errada-errada', '000000');
    expect(s.trilha().filter((l) => l.startsWith('entrada:falha')).length).toBe(30);
    // De outro endereço, a pessoa certa continua entrando.
    const y = s.navegador();
    y.segredo = c.segredo;
    passar(MIN);
    expect((await y.entrar()).status).toBe(200);
  });
  it('a sessão acaba por inatividade, no limite de horas e ao sair', async () => {
    const c = await s.chefe();
    for (let i = 0; i < 3; i++) { passar(14 * MIN); expect((await c.pedir('eu')).status).toBe(200); }
    passar(16 * MIN);
    expect((await c.pedir('eu')).status).toBe(401);
    expect((await c.entrar()).status).toBe(200);
    for (let i = 0; i < 34; i++) { passar(14 * MIN); expect((await c.pedir('eu')).status).toBe(200); }
    passar(14 * MIN);
    expect((await c.pedir('eu')).status).toBe(401);
    await c.entrar();
    const antigo = c.cookie;
    expect((await c.pedir('sair', {})).status).toBe(200);
    c.cookie = antigo;
    expect((await c.pedir('eu')).status).toBe(401);
  });
  it('agir depois de um tempo pede outro código', async () => {
    const c = await s.chefe();
    passar(11 * MIN);
    expect((await c.pedir('familia/criar', { nome: 'Silva' })).body.erro).toBe('confirmar');
    expect((await c.pedir('confirmar', { codigo: '000000' })).body.erro).toBe('codigo');
    expect((await c.pedir('confirmar', { codigo: c.codigo() })).status).toBe(200);
    expect((await c.pedir('familia/criar', { nome: 'Silva' })).status).toBe(200);
  });
  it('troca a própria senha e refaz os códigos', async () => {
    const c = await s.chefe();
    passar(MIN);
    const outro = s.navegador();
    outro.segredo = c.segredo;
    await outro.entrar();
    expect((await c.pedir('eu/senha', { atual: 'errada-errada', nova: 'nova-senha-comprida' })).status).toBe(403);
    expect((await c.pedir('eu/senha', { atual: SENHA, nova: 'nova-senha-comprida' })).status).toBe(200);
    expect([(await c.pedir('eu')).status, (await outro.pedir('eu')).status]).toEqual([200, 401]);
    const novos = (await c.pedir('eu/codigos', {})).body.codigos;
    expect((await s.navegador().entrar('chefe', 'nova-senha-comprida', c.codigos[1])).status).toBe(401);
    expect((await s.navegador().entrar('chefe', 'nova-senha-comprida', novos[0])).status).toBe(200);
  });
});

describe('permissões', () => {
  it('cada rota responde só a quem tem a permissão dela', async () => {
    const c = await s.chefe();
    const x = await s.administrador(c, ['usuarios:ver']);
    expect(x.eu.permissoes).toEqual(['usuarios:ver']);
    for (const [nome, rota] of Object.entries(ROUTES)) {
      if (rota.need === 'aberta' || rota.need === 'propria') continue;
      const [metodo, caminho] = nome.split(' ');
      const r = await x.pedir(caminho, metodo === 'POST' ? {} : undefined);
      if (rota.need === 'usuarios:ver') expect(r.status, nome).not.toBe(403); else expect(r.body.erro, nome).toBe('permissao');
    }
    expect(s.trilha().filter((l) => l.startsWith('acesso.negado:falha')).length).toBeGreaterThan(20);
  });
  it('ninguém se promove, e agir inclui ver', async () => {
    const c = await s.chefe();
    const x = await s.administrador(c, ['familias:agir']);
    expect(x.eu.permissoes).toEqual(['familias:ver', 'familias:agir']);
    expect((await x.pedir('admin/permissoes', { id: x.eu.id, total: true })).status).toBe(403);
    expect((await x.pedir('admin/convidar', { total: true })).status).toBe(403);
    expect((await c.pedir('admin/permissoes', { id: c.eu.id, total: false, permissoes: [] })).body.erro).toBe('proprio');
    expect((await c.pedir('admin/convidar', { permissoes: ['financas:ver'] })).status).toBe(400);
    expect((await c.pedir('admin/convidar', { permissoes: [] })).status).toBe(400);
  });
  it('mudar, bloquear e remover valem na hora, e sempre sobra um Super Admin', async () => {
    const c = await s.chefe();
    const x = await s.administrador(c, ['usuarios:ver']);
    expect((await c.pedir('admin/permissoes', { id: x.eu.id, permissoes: ['auditoria:ver'] })).status).toBe(200);
    expect([(await x.pedir('usuarios')).status, (await x.pedir('auditoria')).status]).toEqual([403, 200]);
    await c.pedir('admin/permissoes', { id: x.eu.id, total: true });
    const convite = (await x.pedir('admin/convidar', { total: true })).body.caminho;
    expect((await x.pedir('admin/bloquear', { id: c.eu.id })).status).toBe(200);
    expect((await c.pedir('eu')).status).toBe(401);
    passar(MIN);
    expect((await c.entrar()).body.erro).toBe('bloqueada');
    // O link que um Super Admin deu deixa de valer se ele deixar de ser.
    await x.pedir('admin/liberar', { id: c.eu.id });
    passar(MIN);
    await c.entrar();
    await c.pedir('admin/permissoes', { id: x.eu.id, permissoes: ['auditoria:ver'] });
    expect((await s.navegador().aceitar(convite, 'penetra')).status).toBe(403);
    expect((await c.pedir('admin/remover', { id: x.eu.id })).status).toBe(200);
    expect((await x.pedir('eu')).status).toBe(401);
    expect((await x.entrar('auxiliar')).status).toBe(401);
    expect((await c.pedir('admins')).body.admins.map((a: any) => a.usuario)).toEqual(['chefe']);
  });
});

describe('auditoria', () => {
  it('registra quem, o quê, quando e o número do pedido, sem nenhum segredo', async () => {
    const c = await s.chefe();
    await s.conta('ana');
    const r = await c.pedir('usuario/situacao', { id: s.id('ana'), para: 'bloqueada', motivo: 'aparelho perdido' });
    const [e] = (await c.pedir('auditoria')).body.eventos;
    expect(e).toMatchObject({ evento: 'usuario.situacao', ok: true, quem: 'chefe', tipo: 'usuario', alvo: s.id('ana'), nome: 'ana', ip: c.ip, aparelho: 'Mac', detalhe: 'bloqueada: aparelho perdido', pedido: r.headers.get('x-pedido') });
    await c.pedir('usuario/situacao', { id: s.id('ana'), para: 'suspensa', motivo: 'x', ate: 1 });
    await c.pedir('usuario/situacao', { id: '<script>', para: 'ativa' });
    const tudo = JSON.stringify(s.st.central.all('SELECT * FROM central_auditoria'));
    for (const segredo of [SENHA, c.cookie, c.segredo, ...c.codigos, '<script>']) expect(tudo).not.toContain(segredo);
    expect(s.trilha()).toContain('usuario.situacao:falha:ate');
  });
  it('não se apaga nem se reescreve; mexer direto no arquivo aparece', async () => {
    const c = await s.chefe();
    await c.pedir('auditoria');
    await c.pedir('auditoria');
    const { st } = s;
    expect(() => st.central.run('DELETE FROM central_auditoria')).toThrow(/não pode ser apagada/);
    expect(() => st.central.run("UPDATE central_auditoria SET detalhe = 'x'")).toThrow(/não pode ser alterada/);
    expect(() => st.central.run('DROP TRIGGER central_auditoria_sem_exclusao')).toThrow(/not authorized/);
    expect((await c.pedir('auditoria/conferir')).body).toMatchObject({ integra: true, quebra: null });
    const fora = new DatabaseSync(`${s.dir}/patrimonio.db`);
    fora.exec('DROP TRIGGER central_auditoria_sem_exclusao; DROP TRIGGER central_auditoria_sem_edicao;');
    const ultimo = Number(fora.prepare('SELECT MAX(id) AS n FROM central_auditoria').get()!.n);
    fora.exec(`DELETE FROM central_auditoria WHERE id = ${ultimo}`);
    expect(verify(st.central, st.vault)).toEqual({ total: ultimo - 1, integra: false, quebra: ultimo });
    fora.exec("UPDATE central_auditoria SET ip = '1.1.1.1' WHERE id = 2");
    expect((await c.pedir('auditoria/conferir')).body.quebra).toBe(2);
    fora.close();
  });
  it('a resposta de erro traz o número do pedido e nada de dentro', async () => {
    const r = await s.navegador().pedir('entrar', { usuario: {}, senha: [], codigo: 7 });
    expect(r.status).toBe(401);
    expect(r.headers.get('x-pedido')).toMatch(/^[\w-]{13}$/);
    expect(r.headers.get('cache-control')).toBe('no-store');
    expect(REDE).toContain('8443');
  });
});
