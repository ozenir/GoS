import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createResetCode } from '../src/accounts.ts';
import { ROUTES } from '../src/api.ts';
import { hashPassword, verifyPassword } from '../src/hash.ts';
import { mailHtml } from '../src/mail.ts';
import { passwordProblem } from '../src/password.ts';
import { FLOOD, SESSION } from '../src/policy.ts';
import { type Ambiente, ambiente, doLink, ENDERECO, enviar, espere, SENHA } from './apoio.ts';

let e: Ambiente;
beforeEach(async () => { e = await ambiente(); });
afterEach(() => { vi.useRealTimers(); e.fechar(); });
const avancar = (ms: number) => { const t = Date.now() + ms; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(t); };
// O Argon2id é lento de propósito, e alguns testes entram dezenas de vezes.
vi.setConfig({ testTimeout: 30_000 });
const NOVA = 'girafa-telhado-42';

describe('acesso não autorizado', () => {
  it('sem sessão, toda rota protegida responde 401', async () => {
    const abertas = Object.entries(ROUTES).filter(([, r]) => r.need === 'aberta' || r.need === 'entrada').map(([k]) => k).sort();
    // Lista fechada: abrir uma rota nova sem querer quebra este teste.
    expect(abertas).toEqual(['GET /v1/saude', 'POST /v1/conta', 'POST /v1/email/confirmar', 'POST /v1/entrar', 'POST /v1/senha/esqueci', 'POST /v1/senha/redefinir']);
    for (const rota of Object.keys(ROUTES).filter((k) => !abertas.includes(k))) {
      const [metodo, path] = rota.split(' ');
      expect([rota, (await e.aparelho().pedir(path, metodo === 'POST' ? {} : undefined)).status]).toEqual([rota, 401]);
    }
  });
  it('recusa pedido vindo de outro site, mesmo com o cookie certo (CSRF)', async () => {
    const a = await e.conta();
    const tentar = (h: Record<string, string>) => a.pedir('/v1/sessoes', undefined, h).then((r) => r.status);
    expect(await tentar({})).toBe(200);
    expect(await tentar({ origin: ENDERECO, 'sec-fetch-site': 'same-origin' })).toBe(200);
    expect(await tentar({ origin: 'https://malicioso.com' })).toBe(403);
    expect(await tentar({ origin: 'null' })).toBe(403);
    expect(await tentar({ origin: `${ENDERECO}.malicioso.com` })).toBe(403);
    expect(await tentar({ 'sec-fetch-site': 'cross-site' })).toBe(403);
    expect(await tentar({ 'sec-fetch-site': 'same-site' })).toBe(403);
    expect(await tentar({ 'x-patrimonio': '' })).toBe(403);
    const pre = await fetch(`${e.url}/v1/entrar`, { method: 'OPTIONS', headers: { origin: 'https://malicioso.com', 'access-control-request-headers': 'x-patrimonio' } });
    expect(pre.headers.get('access-control-allow-origin')).toBeNull();
    // Também para entrar: ninguém conecta a pessoa a uma conta alheia sem ela perceber.
    expect((await e.aparelho().pedir('/v1/entrar', { usuario: 'ana', senha: SENHA }, { origin: 'https://malicioso.com' })).status).toBe(403);
  });
  it('o cookie só serve para o navegador e a chave só para o app', async () => {
    const w = await e.conta();
    const m = await e.conta('bia', 'usuario', 'app');
    expect((await e.aparelho('app').pedir('/v1/sessao', undefined, { authorization: `Bearer ${w.segredo}` })).status).toBe(401);
    expect((await e.aparelho('web').pedir('/v1/sessao', undefined, { cookie: `__Host-sessao=${m.segredo}` })).status).toBe(401);
  });
  it('a porta pública não atende o painel, e o painel exige a chave do atalho', async () => {
    for (const p of ['/estado', '/convite', '/chave', '/restaurar']) expect((await fetch(e.url + p, { method: 'POST', body: '{}' })).status).toBe(405);
    expect((await e.acao('/convite', {}, '')).status).toBe(403);
    expect((await e.acao('/estado', undefined, 'errada')).status).toBe(403);
    expect((await e.acao('/estado')).status).toBe(200);
    const http = await import('node:http');
    expect(await new Promise((ok) => { http.get(`${e.painel}/estado`, { headers: { host: 'malicioso.com', 'x-painel': e.st.panelKey } }, (r) => { r.resume(); ok(r.statusCode); }); })).toBe(403);
    expect(await (await fetch(e.painel)).text()).not.toContain(e.st.panelKey);
  });
});

describe('força bruta', () => {
  it('bloqueia por mais tempo a cada erro, e nem a senha certa passa durante o bloqueio', async () => {
    await e.conta();
    const x = e.aparelho();
    const status: number[] = [];
    for (let i = 0; i < 6; i++) status.push((await x.entrar('ana', 'errada')).status);
    expect(status).toEqual([401, 401, 401, 401, 401, 429]);
    const r = await x.entrar();
    expect([r.status, Number(r.headers.get('retry-after')) > 0]).toEqual([429, true]);
    avancar(61_000);
    expect((await x.entrar('ana', 'errada')).status).toBe(401);
    avancar(61_000);
    expect((await x.entrar()).status).toBe(429);
    avancar(61_000);
    expect((await x.entrar()).status).toBe(200);
  });
  it('pedidos simultâneos não furam o limite', async () => {
    await e.conta();
    const x = e.aparelho();
    const r = await Promise.all(Array.from({ length: 40 }, () => x.entrar('ana', 'errada')));
    expect(r.filter((y) => y.status === 401).length).toBeLessThanOrEqual(5);
  });
  it('trocar de endereço, ou alternar usuário e e-mail, não recomeça a contagem da conta', async () => {
    await e.ligarCorreio();
    await e.conta('ana', undefined, 'web', { email: 'ana@exemplo.com' });
    await e.aparelho().pedir('/v1/email/confirmar', { codigo: doLink(await espere(() => e.correio[0])) });
    let ultimo = 0;
    for (let i = 0; i < 21; i++) ultimo = (await e.aparelho().entrar(i % 2 ? 'ana' : 'ANA@exemplo.com', 'errada')).status;
    expect(ultimo).toBe(429);
    expect((await e.aparelho().entrar()).status).toBe(429);
  });
  it('quem erra de um lugar não tranca a pessoa em outro', async () => {
    await e.conta();
    const x = e.aparelho();
    for (let i = 0; i < 8; i++) await x.entrar('ana', 'errada');
    expect((await e.aparelho().entrar()).status).toBe(200);
  });
  it('um endereço contra várias contas também é barrado', async () => {
    const x = e.aparelho();
    let r = 0;
    for (let i = 0; i < 31; i++) r = (await x.entrar(`pessoa${i}`, 'errada')).status;
    expect(r).toBe(429);
  });
  it('códigos e enxurradas têm cota', async () => {
    const x = e.aparelho();
    let r = 0;
    for (let i = 0; i < 21; i++) r = (await x.pedir('/v1/senha/redefinir', { codigo: 'AAAA-AAAA-AAAA', nova: NOVA })).status;
    expect(r).toBe(429);
    const y = e.aparelho();
    let barrados = 0;
    for (let i = 0; i < FLOOD + 5; i++) barrados += +((await y.pedir('/v1/saude')).status === 429);
    expect(barrados).toBe(5);
  });
});

describe('não revela quem tem conta', () => {
  it('mesma resposta para senha errada, conta inexistente e conta bloqueada com senha errada', async () => {
    await e.conta();
    const b = await e.conta('bia', 'usuario');
    e.st.db.run('UPDATE contas SET bloqueada = 1 WHERE uid = ?', b.eu.id);
    const r = await Promise.all(['ana', 'bia', 'ninguem'].map((u) => e.aparelho().entrar(u, 'errada')));
    expect(new Set(r.map((x) => JSON.stringify([x.status, x.body]))).size).toBe(1);
  });
  it('o tempo de resposta é parecido', async () => {
    await e.conta();
    const tempo = async (u: string) => { const t = performance.now(); await e.aparelho().entrar(u, 'errada'); return performance.now() - t; };
    const [a, b] = [[], []] as number[][];
    for (let i = 0; i < 4; i++) { a.push(await tempo('ana')); b.push(await tempo('ninguem')); }
    const menor = Math.min(...a) / Math.min(...b);
    expect(menor).toBeGreaterThan(0.5);
    expect(menor).toBeLessThan(2);
  });
  it('"esqueci minha senha" responde igual para qualquer e-mail', async () => {
    await e.conta();
    await e.ligarCorreio();
    const r = await Promise.all(['ana', 'ninguem', "' OR 1=1 --", 'x@y.com'].map((usuario) => e.aparelho().pedir('/v1/senha/esqueci', { usuario })));
    expect(r.map((x) => [x.status, JSON.stringify(x.body)])).toEqual(r.map(() => [200, '{}']));
  });
});

describe('injeção', () => {
  const VENENO = ["' OR '1'='1", "ana'--", "ana'; DROP TABLE contas;--", '" OR ""="', "' UNION SELECT senha FROM contas--", "ana'/*", '\u0000ana', '%', '_na'];
  it('SQL em qualquer campo é tratado como texto', async () => {
    const a = await e.conta();
    const antes = e.st.db.get('SELECT COUNT(*) AS n FROM contas')?.n;
    for (const v of VENENO) {
      expect((await e.aparelho().entrar(v, v)).status).toBe(401);
      expect((await e.aparelho().entrar('ana', v)).status).toBe(401);
      expect((await e.aparelho().pedir('/v1/conta', { usuario: v, senha: SENHA, codigo: v })).status).toBe(403);
      expect((await a.pedir('/v1/sessoes/encerrar', { id: v })).status).toBe(404);
      expect((await a.pedir('/v1/usuarios/bloquear', { id: v, bloqueada: true })).status).toBe(404);
      expect((await a.pedir(`/v1/auditoria?antes=${encodeURIComponent(v)}`)).status).toBe(200);
      e.st.db.run('DELETE FROM limites');
    }
    expect(e.st.db.get('SELECT COUNT(*) AS n FROM contas')?.n).toBe(antes);
    expect((await enviar(a, 0, [[`goals/${VENENO[2]}`, { v: VENENO[2] }]])).status).toBe(200);
    expect((await enviar(a, 0, [])).body.registros).toEqual([[`goals/${VENENO[2]}`, { v: VENENO[2] }]]);
  });
  it('tipos trocados e chaves de objeto não quebram nada', async () => {
    await e.conta();
    for (const senha of [null, 1, {}, [], ['a'], { $ne: '' }, true, 'x'.repeat(5000)]) expect((await e.aparelho().entrar('ana', senha)).status).toBe(401);
    for (const p of ['/v1/__proto__', '/v1/constructor', '/v1/../estado', '/v1/entrar/']) expect((await e.aparelho().pedir(p, {})).status).toBeGreaterThanOrEqual(400);
    for (const corpo of ['[]', '{', '"x"', 'null']) {
      const r = await fetch(`${e.url}/v1/entrar`, { method: 'POST', headers: { 'x-patrimonio': 'web' }, body: corpo });
      expect(r.status).toBe(400);
    }
    expect((await e.aparelho().pedir('/v1/entrar', { usuario: 'a'.repeat(9000), senha: 'x' })).status).toBe(413);
  });
  it('nome de aparelho com HTML perde os sinais, e as respostas nunca são lidas como página (XSS)', async () => {
    const a = await e.conta();
    const x = e.aparelho();
    await x.pedir('/v1/entrar', { usuario: 'ana', senha: SENHA }, { 'x-aparelho': encodeURIComponent('<img src=x onerror=alert(1)>\n') });
    const r = await a.pedir('/v1/sessoes');
    expect(JSON.stringify(r.body)).not.toMatch(/[<>]/);
    expect(r.headers.get('content-type')).toContain('application/json');
    expect(r.headers.get('x-content-type-options')).toBe('nosniff');
  });
});

describe('sessões', () => {
  it('o cookie é HttpOnly, Secure, SameSite=Strict e __Host-, e a chave nunca vai no corpo', async () => {
    await e.conta();
    const curta = await e.aparelho().entrar();
    const c = curta.headers.get('set-cookie')!;
    for (const p of ['__Host-sessao=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/']) expect(c).toContain(p);
    expect(c).not.toMatch(/Domain|Max-Age/);
    expect(curta.body).not.toHaveProperty('chave');
    expect((await e.aparelho().entrar('ana', SENHA, { manter: true })).headers.get('set-cookie')).toContain(`Max-Age=${SESSION.long.idle / 1000}`);
  });
  it('entrar sempre cria chave nova e encerra a que veio no pedido (fixação)', async () => {
    const a = await e.conta();
    const plantada = 'A'.repeat(43);
    const b = e.aparelho();
    b.segredo = plantada;
    await b.entrar();
    expect(b.segredo).not.toBe(plantada);
    const velha = b.segredo;
    await b.entrar();
    expect(b.segredo).not.toBe(velha);
    const c = e.aparelho();
    c.segredo = velha;
    expect((await c.pedir('/v1/sessao')).status).toBe(401);
    expect((await a.pedir('/v1/sessao')).status).toBe(200);
  });
  it('acabam por falta de uso e por idade', async () => {
    await e.conta();
    const [curta, longa] = [e.aparelho(), e.aparelho()];
    await curta.entrar();
    await longa.entrar('ana', SENHA, { manter: true });
    avancar(SESSION.short.idle + 60_000);
    expect((await curta.pedir('/v1/sessao')).status).toBe(401);
    expect((await longa.pedir('/v1/sessao')).status).toBe(200);
    // Usada todo dia, ainda assim acaba no prazo máximo.
    let dias = 0;
    while (dias < 200) { avancar(20 * 86_400_000); dias += 20; if ((await longa.pedir('/v1/sessao')).status === 401) break; }
    expect(dias).toBe(100);
  });
  it('a chave se renova com o uso, e a antiga reaparecendo encerra tudo (sequestro)', async () => {
    await e.conta();
    const a = e.aparelho();
    await a.entrar('ana', SENHA, { manter: true });
    const roubada = a.segredo;
    avancar(SESSION.long.rotate + 1000);
    await a.pedir('/v1/sessao');
    expect(a.segredo).not.toBe(roubada);
    const ladrao = e.aparelho();
    ladrao.segredo = roubada;
    // Enquanto a nova não é usada, a antiga vale: a resposta pode ter se perdido no caminho.
    expect((await ladrao.pedir('/v1/sessao')).status).toBe(200);
    expect((await a.pedir('/v1/sessao')).status).toBe(200);
    ladrao.segredo = roubada;
    expect((await ladrao.pedir('/v1/sessao')).status).toBe(200);
    avancar(SESSION.grace + 1000);
    ladrao.segredo = roubada;
    expect((await ladrao.pedir('/v1/sessao')).status).toBe(401);
    expect((await a.pedir('/v1/sessao')).status).toBe(401);
    expect(e.eventos()).toContain('sessao.reuso:falha');
  });
  it('sair, encerrar outro aparelho e encerrar todos valem na hora', async () => {
    const a = await e.conta();
    const [b, c, d] = [e.aparelho('app'), e.aparelho(), e.aparelho()];
    for (const x of [b, c, d]) await x.entrar();
    const chaveB = b.segredo;
    expect((await d.pedir('/v1/sair', {})).status).toBe(200);
    expect(d.segredo).toBe('');
    const lista = (await a.pedir('/v1/sessoes')).body.sessoes as { id: string; nome: string; este: boolean }[];
    expect([lista.length, lista.filter((x) => x.este).length]).toEqual([3, 1]);
    expect((await a.pedir('/v1/sessoes/encerrar', { id: lista.find((x) => x.nome === 'iPhone')!.id })).status).toBe(200);
    b.segredo = chaveB;
    expect(await b.pedir('/v1/sessao')).toMatchObject({ status: 401, body: { erro: 'removida' } });
    expect((await a.pedir('/v1/sessoes/encerrar-outras', {})).body).toEqual({ encerradas: 1 });
    expect((await c.pedir('/v1/sessao')).status).toBe(401);
  });
  it('ações sensíveis pedem a senha de novo depois de dez minutos', async () => {
    const a = await e.conta();
    avancar(SESSION.fresh + 60_000);
    expect(await a.pedir('/v1/usuarios/convidar', { papel: 'usuario' })).toMatchObject({ status: 403, body: { erro: 'confirmar' } });
    expect((await a.pedir('/v1/confirmar', { senha: 'errada' })).status).toBe(401);
    const antes = a.segredo;
    expect((await a.pedir('/v1/confirmar', { senha: SENHA })).status).toBe(200);
    expect(a.segredo).not.toBe(antes);
    expect((await a.pedir('/v1/usuarios/convidar', { papel: 'usuario' })).status).toBe(200);
  });
});

describe('recursos de outras pessoas', () => {
  it('ninguém lê, altera ou desconecta o que é de outra conta', async () => {
    const a = await e.conta();
    const b = await e.conta('bia', 'usuario');
    await enviar(a, 0, [['goals/1', { dono: 'ana' }]]);
    expect((await enviar(b, 0, [])).body).toMatchObject({ situacao: 'em-dia', rev: 0 });
    await enviar(b, 0, [['goals/1', { dono: 'bia' }]]);
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', { dono: 'ana' }]]);
    const dela = (await a.pedir('/v1/sessoes')).body.sessoes[0].id;
    expect((await b.pedir('/v1/sessoes/encerrar', { id: dela })).status).toBe(404);
    expect((await a.pedir('/v1/sessao')).status).toBe(200);
    expect(JSON.stringify((await b.pedir('/v1/meus-dados', {})).body)).not.toContain('"ana"');
  });
  it('nem quem administra recebe as finanças de alguém', async () => {
    const a = await e.conta();
    const b = await e.conta('bia', 'usuario');
    await enviar(b, 0, [['goals/1', { nome: 'segredo-da-bia' }]]);
    for (const [rota, r] of Object.entries(ROUTES)) {
      if (!rota.startsWith('GET') || r.need === 'aberta') continue;
      expect(JSON.stringify((await a.pedir(rota.split(' ')[1])).body)).not.toContain('segredo-da-bia');
    }
    expect(JSON.stringify((await a.pedir('/v1/meus-dados', {})).body)).not.toContain('segredo-da-bia');
  });
  it('uma organização não enxerga nem alcança a outra', async () => {
    const a = await e.conta();
    await e.acao('/organizacao', { nome: 'Outra' });
    const outra = Number(e.st.db.get("SELECT id FROM organizacoes WHERE nome = 'Outra'")?.id);
    const z = await e.conta('zeca', 'administrador', 'web', {}, outra);
    expect((await z.pedir('/v1/usuarios')).body.usuarios.map((u: { usuario: string }) => u.usuario)).toEqual(['zeca']);
    expect(JSON.stringify((await z.pedir('/v1/auditoria')).body)).not.toContain('"ana"');
    for (const [p, b] of [['papel', { papel: 'usuario' }], ['bloquear', { bloqueada: true }], ['desconectar', {}], ['excluir', {}]] as const) {
      expect((await z.pedir(`/v1/usuarios/${p}`, { id: a.eu.id, ...b })).status).toBe(404);
    }
    expect((await a.pedir('/v1/sessao')).body.papel).toBe('administrador');
  });
  it('um registro copiado para outra pessoa dentro do banco não abre', async () => {
    const a = await e.conta();
    const b = await e.conta('bia', 'usuario');
    await enviar(a, 0, [['goals/1', { v: 'da ana' }]]);
    await enviar(b, 0, [['goals/1', { v: 'da bia' }]]);
    e.st.db.run('UPDATE registros SET valor = (SELECT valor FROM registros WHERE espaco_id = 1) WHERE espaco_id = 2');
    expect((await enviar(b, 0, [])).status).toBe(500);
  });
});

describe('funções e permissões', () => {
  it('cada função só faz o que lhe cabe', async () => {
    const adm = await e.conta();
    const ger = await e.conta('gil', 'gerente');
    const usu = await e.conta('bia', 'usuario');
    const matriz: Record<string, [number, number, number]> = {
      'GET /v1/usuarios': [200, 200, 403], 'GET /v1/auditoria': [200, 403, 403],
      'POST /v1/usuarios/convidar {"papel":"usuario"}': [200, 200, 403],
      'POST /v1/usuarios/convidar {"papel":"gerente"}': [200, 403, 403],
      'POST /v1/usuarios/convidar {"papel":"administrador"}': [200, 403, 403],
      [`POST /v1/usuarios/papel {"id":"${usu.eu.id}","papel":"usuario"}`]: [200, 403, 403],
      [`POST /v1/usuarios/excluir {"id":"x"}`]: [404, 403, 403],
    };
    for (const [pedido, esperado] of Object.entries(matriz)) {
      const [metodo, path, corpo] = pedido.split(/ (.*?)(?: ({.*}))?$/);
      const r = await Promise.all([adm, ger, usu].map((x) => x.pedir(path, metodo === 'POST' ? JSON.parse(corpo) : undefined)));
      expect([pedido, r.map((x) => x.status)]).toEqual([pedido, esperado]);
    }
    expect(e.eventos().filter((x) => x === 'acesso.negado:falha').length).toBeGreaterThan(5);
  });
  it('ninguém sobe a própria função nem mexe em quem está acima', async () => {
    const adm = await e.conta();
    const ger = await e.conta('gil', 'gerente');
    const ger2 = await e.conta('leo', 'gerente');
    for (const alvo of [adm, ger2]) for (const p of ['bloquear', 'desconectar']) expect((await ger.pedir(`/v1/usuarios/${p}`, { id: alvo.eu.id, bloqueada: true })).status).toBe(403);
    expect((await ger.pedir('/v1/usuarios/papel', { id: ger.eu.id, papel: 'administrador' })).status).toBe(403);
    expect((await adm.pedir('/v1/usuarios/papel', { id: adm.eu.id, papel: 'usuario' })).status).toBe(409);
    expect((await adm.pedir('/v1/usuarios/papel', { id: ger.eu.id, papel: 'dono' })).status).toBe(400);
    // Campos a mais no cadastro são ignorados: a função vem do convite.
    const { codigo } = (await ger.pedir('/v1/usuarios/convidar', { papel: 'usuario' })).body;
    const novo = e.aparelho();
    expect((await novo.pedir('/v1/conta', { usuario: 'rui', senha: SENHA, codigo, papel: 'administrador', organizacao_id: 9 })).body).toMatchObject({ papel: 'usuario' });
  });
  it('a mudança de função e o bloqueio valem no pedido seguinte', async () => {
    const adm = await e.conta();
    const ger = await e.conta('gil', 'gerente');
    await adm.pedir('/v1/usuarios/papel', { id: ger.eu.id, papel: 'usuario' });
    expect((await ger.pedir('/v1/usuarios')).status).toBe(403);
    await adm.pedir('/v1/usuarios/bloquear', { id: ger.eu.id, bloqueada: true });
    expect((await ger.pedir('/v1/sessao')).status).toBe(401);
    expect(await e.aparelho().entrar('gil')).toMatchObject({ status: 403, body: { erro: 'bloqueada' } });
    await adm.pedir('/v1/usuarios/bloquear', { id: ger.eu.id, bloqueada: false });
    expect((await e.aparelho().entrar('gil')).status).toBe(200);
  });
  it('sempre sobra quem administre', async () => {
    const adm = await e.conta();
    await e.conta('bia', 'usuario');
    expect(await adm.pedir('/v1/conta/excluir', { senha: SENHA })).toMatchObject({ status: 409, body: { erro: 'administrador' } });
    const dois = await e.conta('caio', 'administrador');
    expect((await dois.pedir('/v1/usuarios/papel', { id: adm.eu.id, papel: 'usuario' })).status).toBe(200);
    expect((await dois.pedir('/v1/conta/excluir', { senha: SENHA })).status).toBe(409);
  });
});

describe('recuperação de senha', () => {
  const comEmail = async () => {
    await e.ligarCorreio();
    const a = await e.conta('ana', undefined, 'web', { email: 'Ana@Exemplo.com' });
    const m = await espere(() => e.correio[0]);
    expect(m).toMatchObject({ to: 'ana@exemplo.com', button: { url: expect.stringMatching(/^https:\/\/pc\.exemplo\.ts\.net\/confirmar-email#[\w-]{43}$/) } });
    expect((await e.aparelho().pedir('/v1/email/confirmar', { codigo: doLink(m) })).status).toBe(200);
    e.correio.length = 0;
    return a;
  };
  const pedir = async (usuario = 'ana@exemplo.com') => {
    e.correio.length = 0;
    await e.aparelho().pedir('/v1/senha/esqueci', { usuario });
    return doLink(await espere(() => e.correio.find((m) => m.subject === 'Escolha uma nova senha')));
  };
  it('o link troca a senha uma única vez, encerra todas as sessões e avisa', async () => {
    const a = await comEmail();
    const codigo = await pedir();
    expect(e.st.db.all('SELECT chave FROM fichas').map((r) => r.chave)).not.toContain(codigo);
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo, nova: 'curta' })).status).toBe(400);
    const r = await Promise.all([1, 2].map(() => e.aparelho().pedir('/v1/senha/redefinir', { codigo, nova: NOVA })));
    expect(r.map((x) => x.status).sort()).toEqual([200, 403]);
    expect(r.find((x) => x.status === 200)!.headers.get('set-cookie')).toBeNull();
    expect((await a.pedir('/v1/sessao')).status).toBe(401);
    expect((await e.aparelho().entrar()).status).toBe(401);
    expect((await e.aparelho().entrar('ana@exemplo.com', NOVA)).status).toBe(200);
    await espere(() => e.correio.some((m) => m.subject === 'Sua senha foi redefinida'));
    expect(JSON.stringify(e.correio)).not.toContain(NOVA);
  });
  it('o link vence em 30 minutos, e um pedido novo cancela o anterior', async () => {
    await comEmail();
    const [um, dois] = [await pedir(), await pedir('ana')];
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo: um, nova: NOVA })).status).toBe(403);
    avancar(31 * 60_000);
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo: dois, nova: NOVA })).status).toBe(403);
    expect((await e.aparelho().entrar()).status).toBe(200);
  });
  it('sem e-mail confirmado, nada é enviado, e cada tipo de código só serve para o seu fim', async () => {
    await e.ligarCorreio();
    await e.conta('ana', undefined, 'web', { email: 'engano@exemplo.com' });
    const confirmar = doLink(await espere(() => e.correio[0]));
    await e.aparelho().pedir('/v1/senha/esqueci', { usuario: 'engano@exemplo.com' });
    await e.aparelho().pedir('/v1/senha/esqueci', { usuario: 'ana' });
    await espere(() => e.eventos().filter((x) => x === 'senha.pedida:falha').length === 2);
    expect(e.correio).toHaveLength(1);
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo: confirmar, nova: NOVA })).status).toBe(403);
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo: (await e.acao('/convite', {})).body.codigo, nova: NOVA })).status).toBe(403);
  });
  it('no máximo três e-mails por hora para a mesma conta', async () => {
    await comEmail();
    for (let i = 0; i < 5; i++) await e.aparelho().pedir('/v1/senha/esqueci', { usuario: 'ana' });
    await espere(() => e.eventos().filter((x) => x === 'senha.pedida:falha').length === 2);
    await espere(() => e.correio.length === 3);
  });
  it('com o envio ligado, a conta nova exige e-mail e recebe o link para confirmar', async () => {
    expect((await e.aparelho().pedir('/v1/saude')).body.correio).toBe(false);
    await e.ligarCorreio();
    expect((await e.aparelho().pedir('/v1/saude')).body.correio).toBe(true);
    const { codigo } = (await e.acao('/convite', {})).body;
    expect(await e.aparelho().pedir('/v1/conta', { usuario: 'ana', senha: SENHA, codigo })).toMatchObject({ status: 400, body: { erro: 'email' } });
    expect((await e.aparelho().pedir('/v1/conta', { usuario: 'ana', senha: SENHA, codigo, email: 'ana@exemplo.com' })).status).toBe(200);
    expect(await espere(() => e.correio[0])).toMatchObject({ to: 'ana@exemplo.com', name: 'ana', subject: 'Confirme sua conta' });
  });
  it('pedir outro link cancela o anterior, e o endereço continua esperando mesmo depois de vencer', async () => {
    // O endereço informado com o envio desligado não se perde.
    const a = await e.conta('ana', undefined, 'web', { email: 'ana@exemplo.com' });
    expect((await a.pedir('/v1/email/reenviar', {})).body.erro).toBe('correio');
    await e.ligarCorreio();
    e.st.db.run('DELETE FROM fichas');
    expect((await a.pedir('/v1/sessao')).body).toMatchObject({ email: null, emailPendente: 'ana@exemplo.com', correio: true });
    for (const _ of [1, 2]) expect((await a.pedir('/v1/email/reenviar', {})).body).toEqual({ email: 'ana@exemplo.com' });
    const [um, dois] = (await espere(() => e.correio.length === 2 && e.correio)).map(doLink);
    expect((await e.aparelho().pedir('/v1/email/confirmar', { codigo: um })).status).toBe(403);
    expect((await e.aparelho().pedir('/v1/email/confirmar', { codigo: dois })).status).toBe(200);
    expect((await a.pedir('/v1/sessao')).body).toMatchObject({ email: 'ana@exemplo.com', emailPendente: null });
    expect((await a.pedir('/v1/email/reenviar', {})).body.erro).toBe('email');
    expect((await e.aparelho().entrar('ana@exemplo.com')).status).toBe(200);
  });
  it('no máximo cinco links de confirmação por hora', async () => {
    await e.ligarCorreio();
    const a = await e.conta('ana', undefined, 'web', { email: 'ana@exemplo.com' });
    const status: number[] = [];
    for (let i = 0; i < 6; i++) status.push((await a.pedir('/v1/email/reenviar', {})).status);
    expect(status).toEqual([200, 200, 200, 200, 200, 429]);
  });
  it('o painel mostra quando o envio parou, e volta ao normal no próximo que sair', async () => {
    await e.ligarCorreio();
    const envio = e.st.mail.transport;
    e.st.mail.transport = () => Promise.reject(Object.assign(new Error('535'), { code: 'EAUTH' }));
    expect((await e.acao('/correio', { host: 'smtp.exemplo.com', porta: 465, usuario: 'x@exemplo.com', senha: 'errada' })).body.mensagem).toMatch(/senha de app foi recusad/);
    const a = await e.conta('ana', undefined, 'web', { email: 'ana@exemplo.com' });
    await espere(() => e.st.mail.summary()?.problema);
    const { correio } = (await e.acao('/estado')).body;
    expect(correio.problema).toMatch(/16 letras/);
    expect(JSON.stringify(correio)).not.toContain('senhadeapp');
    e.st.mail.transport = envio;
    await a.pedir('/v1/email/reenviar', {});
    await espere(() => e.st.mail.summary()?.problema === null);
  });
  it('a mensagem trata o que a pessoa digitou como texto e leva o link também por escrito', () => {
    const m = mailHtml({ to: 'a@b.co', name: '<b>ana</b>', subject: 'Oi & tchau', lines: ['<script>'], button: { label: 'Abrir', url: 'https://pc.ts.net/redefinir#abc' } });
    expect(m).not.toMatch(/<script|<b>ana/);
    expect(m.match(/https:\/\/pc\.ts\.net\/redefinir#abc/g)).toHaveLength(2);
  });
  it('o código do painel serve quando não há e-mail', async () => {
    await e.conta();
    const { codigo } = (await e.acao('/senha', { conta: 1 })).body;
    expect((await e.aparelho().pedir('/v1/senha/redefinir', { codigo: codigo.toLowerCase().replaceAll('-', ' '), nova: NOVA })).body).toEqual({ usuario: 'ana' });
    expect((await e.aparelho().entrar('ana', NOVA)).status).toBe(200);
  });
  it('trocar a senha exige a atual, mantém este aparelho e derruba os outros', async () => {
    const a = await e.conta();
    const b = e.aparelho();
    await b.entrar();
    expect((await a.pedir('/v1/senha', { atual: 'errada', nova: NOVA })).status).toBe(401);
    const antes = a.segredo;
    expect((await a.pedir('/v1/senha', { atual: SENHA, nova: NOVA })).status).toBe(200);
    expect(a.segredo).not.toBe(antes);
    expect((await a.pedir('/v1/sessao')).status).toBe(200);
    expect((await b.pedir('/v1/sessao')).status).toBe(401);
  });
  it('trocar o e-mail exige a senha, avisa o antigo e só vale depois de confirmado', async () => {
    const a = await comEmail();
    expect((await a.pedir('/v1/email', { email: 'nova@exemplo.com', senha: 'errada' })).status).toBe(401);
    expect((await a.pedir('/v1/email', { email: 'nova@exemplo.com', senha: SENHA })).status).toBe(200);
    const [aviso, pedido] = await espere(() => e.correio.length === 2 && e.correio);
    expect([aviso.to, pedido.to]).toEqual(['ana@exemplo.com', 'nova@exemplo.com']);
    expect((await a.pedir('/v1/sessao')).body).toMatchObject({ email: 'ana@exemplo.com', emailPendente: 'nova@exemplo.com' });
    await e.aparelho().pedir('/v1/email/confirmar', { codigo: doLink(pedido) });
    expect((await a.pedir('/v1/sessao')).body).toMatchObject({ email: 'nova@exemplo.com', emailPendente: null });
  });
});

describe('segredos e dados guardados', () => {
  it('senha em Argon2id com sal próprio; nada em texto no disco', async () => {
    const [x, y] = [await hashPassword(SENHA), await hashPassword(SENHA)];
    expect(x).toMatch(/^\$argon2id\$v=19\$m=65536,t=3,p=4\$/);
    expect(x).not.toBe(y);
    expect([await verifyPassword(SENHA, x), await verifyPassword(`${SENHA} `, x), await verifyPassword(SENHA, 'lixo')]).toEqual([true, false, false]);
    const a = await e.conta();
    await e.ligarCorreio();
    await enviar(a, 0, [['transactions/1', { description: 'consulta-medica-sigilosa' }]]);
    await e.aparelho().entrar('ana', 'senha-errada-digitada');
    await e.aparelho().entrar('minha-senha-no-campo-errado', 'x');
    e.st.backupNow(Date.now());
    e.st.db.run('PRAGMA wal_checkpoint(TRUNCATE)');
    const tudo = readdirSync(e.dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => readFileSync(join(f.parentPath, f.name)).toString('latin1')).join('\n');
    for (const s of [SENHA, a.segredo, 'consulta-medica-sigilosa', 'senha-errada-digitada', 'minha-senha-no-campo-errado', 'senhadeapp', 'senha de app']) expect(tudo).not.toContain(s);
  });
  it('regra de senha: tamanho e adivinhação, sem exigir símbolos', () => {
    for (const s of ['curta', 'senha1234567', '123456789012', 'aaaaaaaaaaaaaa', 'qwertyuiop12', 'S3nh@S3nh@123', 'gatogatogato', 'flamengo2026', 'ana.silva2026']) expect([s, passwordProblem(s, ['ana.silva'])]).not.toEqual([s, null]);
    for (const s of ['cavalo bateria grampo', SENHA, NOVA, 'ação útil no jardim', 'correct horse battery staple']) expect([s, passwordProblem(s, ['ana'])]).toEqual([s, null]);
  });
  it('a auditoria registra o que importa e não aceita alteração', async () => {
    const a = await e.conta();
    await e.aparelho().entrar('ana', 'errada');
    const b = e.aparelho();
    await b.entrar();
    await b.pedir('/v1/sair', {});
    await a.pedir('/v1/senha', { atual: SENHA, nova: NOVA });
    for (const x of ['convite.criado:ok', 'conta.criada:ok', 'sessao.criada:ok', 'entrada:falha', 'entrada:ok', 'saida:ok', 'sessao.encerrada:ok', 'senha.trocada:ok']) expect(e.eventos()).toContain(x);
    expect(() => e.st.db.run("UPDATE auditoria SET resultado = 'ok'")).toThrow('não pode ser alterada');
    expect(() => e.st.db.run('DELETE FROM auditoria')).toThrow('não pode ser apagada');
    const visto = (await a.pedir('/v1/atividade')).body.eventos;
    expect(visto[0]).toMatchObject({ evento: 'senha.trocada', quem: 'ana', ok: true });
  });
  it('descarta sessões, códigos e auditoria fora do prazo', async () => {
    await e.conta();
    createResetCode(e.st.db, 1, Date.now());
    const velho = Date.now() - 200 * 86_400_000;
    e.st.db.run("INSERT INTO auditoria (quando, evento, resultado) VALUES (?, 'entrada', 'ok')", velho);
    e.st.daily(Date.now() + 2 * 86_400_000);
    expect(e.st.db.get('SELECT COUNT(*) AS n FROM fichas')?.n).toBe(0);
    expect(e.st.db.get('SELECT COUNT(*) AS n FROM sessoes WHERE encerrada IS NULL')?.n).toBe(0);
    expect(e.st.db.get('SELECT COUNT(*) AS n FROM auditoria WHERE quando = ?', velho)?.n).toBe(0);
  });
  it('excluir a conta apaga tudo, e um backup antigo não a traz de volta', async () => {
    const adm = await e.conta();
    const b = await e.conta('bia', 'usuario');
    await enviar(b, 0, [['goals/1', { v: 1 }]]);
    const nome = e.st.backupNow(Date.now());
    expect((await b.pedir('/v1/conta/excluir', { senha: 'errada' })).status).toBe(401);
    expect((await b.pedir('/v1/conta/excluir', { senha: SENHA })).status).toBe(200);
    expect((await b.pedir('/v1/sessao')).status).toBe(401);
    const vazio = () => ['contas', 'espacos'].map((t) => e.st.db.get(`SELECT COUNT(*) AS n FROM ${t}`)?.n).concat(e.st.db.get('SELECT COUNT(*) AS n FROM registros')?.n);
    expect(vazio()).toEqual([1, 1, 0]);
    expect(JSON.stringify((await adm.pedir('/v1/auditoria')).body)).toContain('conta excluída');
    expect((await e.acao('/restaurar', { nome })).status).toBe(200);
    expect(vazio()).toEqual([1, 1, 0]);
    // A auditoria mais nova que o backup também não se perde.
    expect(e.eventos()).toEqual(expect.arrayContaining(['conta.excluida:ok', 'backup.restaurado:ok']));
  });
  it('a pessoa leva embora tudo o que o servidor sabe dela, sem a senha', async () => {
    const a = await e.conta();
    await enviar(a, 0, [['goals/1', { nome: 'Férias' }]]);
    const { body } = await a.pedir('/v1/meus-dados', {});
    expect(body).toMatchObject({ conta: { usuario: 'ana', papel: 'administrador' }, registros: { 'goals/1': { nome: 'Férias' } } });
    expect(body.atividade.length).toBeGreaterThan(2);
    expect(JSON.stringify(body)).not.toContain('argon2');
  });
  it('recusa um banco de versão mais nova em vez de estragá-lo', async () => {
    const { openDb } = await import('../src/db.ts');
    const f = join(e.dir, 'novo.db');
    const d = new DatabaseSync(f);
    d.exec('PRAGMA user_version = 99');
    d.close();
    expect(() => openDb(f)).toThrow('versão mais nova');
  });
});
