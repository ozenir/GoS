import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApi } from '../src/api.ts';
import { createCode, resetFailures } from '../src/auth.ts';
import { decrypt, encrypt, expired, listBackups, newRecoveryKey } from '../src/backup.ts';
import { createPanel } from '../src/panel.ts';
import { openState, type State } from '../src/state.ts';
import { pruneHistory } from '../src/sync.ts';

const SENHA = 'cavalo-bateria-9';
let dir: string, st: State, api: Server, panel: Server, url: string, painel: string;
const listen = (s: Server, port = 0) => new Promise<number>((ok) => { s.listen(port, '127.0.0.1', () => ok((s.address() as AddressInfo).port)); });

beforeEach(async () => {
  resetFailures();
  dir = mkdtempSync(join(tmpdir(), 'patrimonio-'));
  st = openState(dir, 'teste');
  api = createApi(st);
  url = `http://127.0.0.1:${await listen(api)}`;
  // O painel confere o endereço pela porta: reserva uma livre antes de criar.
  const probe = createApi(st);
  const port = await listen(probe);
  await new Promise((ok) => probe.close(ok));
  panel = createPanel(st, port);
  painel = `http://127.0.0.1:${await listen(panel, port)}`;
});
afterEach(() => { for (const s of [api, panel]) { s.close(); s.closeAllConnections(); } st.close(); rmSync(dir, { recursive: true, force: true }); });

interface Reply { status: number; body: any }
const req = async (path: string, body?: unknown, chave?: string): Promise<Reply> => {
  const r = await fetch(url + path, { method: body === undefined ? 'GET' : 'POST', headers: { ...(chave ? { authorization: `Bearer ${chave}` } : {}) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: r.status, body: await r.json() };
};
const conta = async (usuario = 'ana') => (await req('/v1/conta', { usuario, senha: SENHA, codigo: createCode(st.db, null, Date.now()), aparelho: 'iPhone' })).body as { chave: string; epoca: string };
const enviar = (c: { chave: string; epoca: string }, desde: number, registros: unknown[], extra = {}) =>
  req('/v1/sincronizar', { epoca: c.epoca, desde, esquema: 1, registros, ...extra }, c.chave);
const acao = (path: string, body: unknown = {}, headers: Record<string, string> = { 'x-painel': '1' }) => fetch(painel + path, { method: 'POST', headers, body: JSON.stringify(body) });

describe('contas', () => {
  it('só cria conta com código do painel, que vale uma vez', async () => {
    expect((await req('/v1/conta', { usuario: 'ana', senha: SENHA, codigo: 'AAAAA-AAAAA' })).status).toBe(403);
    const codigo = createCode(st.db, null, Date.now());
    const dois = await Promise.all(['ana', 'bia'].map((usuario) => req('/v1/conta', { usuario, senha: SENHA, codigo: codigo.toLowerCase().replace('-', ' ') })));
    expect(dois.map((r) => r.status).sort()).toEqual([200, 403]);
    expect((await req('/v1/conta', { usuario: 'leo', senha: SENHA, codigo })).status).toBe(403);
  });
  it('recusa senha fraca, usuário inválido e usuário repetido', async () => {
    await conta();
    const nova = (b: object) => req('/v1/conta', { usuario: 'bia', senha: SENHA, codigo: createCode(st.db, null, Date.now()), ...b });
    expect((await nova({ senha: 'curta' })).status).toBe(400);
    expect((await nova({ senha: '1111111111' })).status).toBe(400);
    expect((await nova({ senha: 'minha-bia-123' })).status).toBe(400);
    expect((await nova({ usuario: 'a b' })).status).toBe(400);
    expect((await nova({ usuario: 'ANA' })).status).toBe(409);
  });
  it('entra, erra igual para usuário inexistente e bloqueia após cinco erros', async () => {
    await conta();
    expect((await req('/v1/entrar', { usuario: ' Ana ', senha: SENHA })).status).toBe(200);
    const a = await req('/v1/entrar', { usuario: 'ana', senha: 'x' });
    const b = await req('/v1/entrar', { usuario: 'ninguem', senha: 'x' });
    expect(a).toEqual(b);
    for (let i = 0; i < 4; i++) await req('/v1/entrar', { usuario: 'ana', senha: 'x' });
    expect((await req('/v1/entrar', { usuario: 'ana', senha: SENHA })).status).toBe(429);
  });
  it('a senha e a chave de acesso nunca ficam gravadas em texto', async () => {
    const c = await conta();
    st.db.run('PRAGMA wal_checkpoint(TRUNCATE)');
    const raw = readFileSync(join(dir, 'patrimonio.db')).toString('latin1');
    expect(raw).toContain('scrypt$');
    expect(raw).not.toContain(SENHA);
    expect(raw).not.toContain(c.chave);
  });
  it('sair, remover aparelho e trocar a senha encerram o acesso', async () => {
    const a = await conta();
    const entrar = async () => (await req('/v1/entrar', { usuario: 'ana', senha: SENHA, aparelho: 'Mac' })).body.chave as string;
    const [b, c] = [await entrar(), await entrar()];
    await req('/v1/sair', {}, b);
    expect((await req('/v1/aparelhos', undefined, b)).status).toBe(401);
    const lista = (await req('/v1/aparelhos', undefined, a.chave)).body.aparelhos;
    expect(lista).toHaveLength(2);
    await req('/v1/aparelhos/remover', { id: lista.find((d: { este: boolean }) => !d.este).id }, a.chave);
    expect((await req('/v1/aparelhos', undefined, c)).status).toBe(401);
    const d = await entrar();
    expect((await req('/v1/senha', { atual: 'errada', nova: 'outra-senha-boa' }, a.chave)).status).toBe(401);
    expect((await req('/v1/senha', { atual: SENHA, nova: 'outra-senha-boa' }, a.chave)).status).toBe(200);
    expect((await req('/v1/aparelhos', undefined, d)).status).toBe(401);
    expect((await req('/v1/aparelhos', undefined, a.chave)).status).toBe(200);
  });
  it('recupera a senha só com o código daquela conta', async () => {
    const a = await conta();
    expect((await req('/v1/recuperar', { codigo: createCode(st.db, null, Date.now()), senha: 'nova-senha-boa' })).status).toBe(403);
    const { codigo } = await (await acao('/senha', { conta: 1 })).json() as { codigo: string };
    const r = await req('/v1/recuperar', { codigo, senha: 'nova-senha-boa' });
    expect([r.status, r.body.usuario]).toEqual([200, 'ana']);
    expect((await req('/v1/aparelhos', undefined, a.chave)).status).toBe(401);
    expect((await req('/v1/recuperar', { codigo, senha: 'nova-senha-boa' })).status).toBe(403);
  });
  it('apagar a conta remove tudo o que ela guardou', async () => {
    const a = await conta();
    await enviar(a, 0, [['accounts/1', { id: '1' }]]);
    expect((await req('/v1/conta/apagar', { senha: 'x' }, a.chave)).status).toBe(401);
    expect((await req('/v1/conta/apagar', { senha: SENHA }, a.chave)).status).toBe(200);
    for (const t of ['contas', 'sessoes', 'espacos', 'registros', 'historico']) expect(st.db.get(`SELECT COUNT(*) AS n FROM ${t}`)?.n).toBe(0);
  });
});

describe('sincronização', () => {
  it('grava, recusa quem está atrasado e devolve como estava antes', async () => {
    const a = await conta();
    expect((await enviar(a, 0, [['goals/1', { v: 1 }], ['goals/2', { v: 1 }]])).body).toMatchObject({ situacao: 'em-dia', rev: 1 });
    await enviar(a, 1, [['goals/1', { v: 2 }], ['goals/2', null]]);
    const r = (await enviar(a, 1, [['goals/1', { v: 3 }], ['goals/9', { v: 1 }]])).body;
    expect(r).toMatchObject({ situacao: 'juntar', rev: 2, registros: [['goals/1', { v: 2 }], ['goals/2', null]], bases: { 'goals/1': { v: 1 } } });
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', { v: 2 }]]);
    expect((await enviar(a, 2, [])).body).toMatchObject({ situacao: 'em-dia', rev: 2 });
  });
  it('uma conta não vê nem altera os dados da outra', async () => {
    const [a, b] = [await conta('ana'), await conta('bia')];
    await enviar(a, 0, [['goals/1', { dono: 'ana' }]]);
    expect((await enviar(b, 0, [])).body).toMatchObject({ situacao: 'em-dia', rev: 0 });
    await enviar(b, 0, [['goals/1', { dono: 'bia' }]]);
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', { dono: 'ana' }]]);
  });
  it('recusa pedido malformado, sem sessão ou de versão antiga do app', async () => {
    const a = await conta();
    expect((await enviar({ ...a, chave: 'x' }, 0, [])).status).toBe(401);
    for (const r of [[['segredos/1', 1]], [['goals/1', 1], ['goals/1', 2]], [['goals/', 1]], ['goals/1'], [['goals/1', 'x'.repeat(700_000)]]]) {
      expect((await enviar(a, 0, r)).status).toBeGreaterThanOrEqual(400);
    }
    expect((await enviar(a, -1, [])).status).toBe(400);
    expect((await enviar(a, 0, [['goals/1', 1]], { esquema: 2 })).status).toBe(200);
    expect((await enviar(a, 1, [])).status).toBe(426);
  });
  it('descarta só versões substituídas há mais de 90 dias', async () => {
    const a = await conta();
    for (const v of [1, 2, 3]) await enviar(a, v - 1, [['goals/1', v]]);
    expect(pruneHistory(st.db, Date.now())).toBe(0);
    expect(pruneHistory(st.db, Date.now() + 91 * 86_400_000)).toBe(2);
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', 3]]);
  });
});

describe('painel', () => {
  it('recusa outro site: endereço falso ou pedido sem o cabeçalho', async () => {
    expect((await acao('/convite', {}, {})).status).toBe(403);
    expect((await acao('/convite')).status).toBe(200);
    const http = await import('node:http');
    const status = await new Promise((ok) => { http.get(`${painel}/estado`, { headers: { host: 'site-malicioso.com' } }, (r) => { r.resume(); ok(r.statusCode); }); });
    expect(status).toBe(403);
  });
  it('a porta pública não atende o painel', async () => {
    for (const p of ['/estado', '/convite', '/chave', '/restaurar']) expect((await req(p, {})).status).toBe(404);
  });
  it('mostra o endereço que o instalador gravou, sem interpretar o que veio nele', async () => {
    writeFileSync(join(dir, 'endereco.txt'), '\uFEFFhttps://pc.exemplo.ts.net.\r\n');
    expect(st.address()).toBe('https://pc.exemplo.ts.net');
    const html = await (await fetch(url)).text();
    expect(html).toContain('pc.exemplo.ts.net');
    writeFileSync(join(dir, 'endereco.txt'), 'https://<script>');
    expect(await (await fetch(url)).text()).not.toContain('<script>alert');
    expect(await (await fetch(url)).text()).toContain('&#60;script');
  });
});

describe('backup', () => {
  it('só abre com a chave certa e percebe arquivo alterado', () => {
    const key = newRecoveryKey();
    const file = encrypt(Buffer.from('segredo'), key);
    expect(file.includes('segredo')).toBe(false);
    expect(decrypt(file, key.toLowerCase().replaceAll('-', ' ')).toString()).toBe('segredo');
    expect(() => decrypt(file, newRecoveryKey())).toThrow('chave de recuperação');
    file[file.length - 1] ^= 1;
    expect(() => decrypt(file, key)).toThrow('chave de recuperação');
  });
  it('guarda 30 dias e o último de cada um dos 12 meses', () => {
    const names = Array.from({ length: 500 }, (_, i) => `patrimonio-${new Date(Date.UTC(2026, 11, 29) - i * 86_400_000).toISOString().slice(0, 10)}.backup`);
    const left = names.filter((n) => !expired(names).includes(n));
    expect(left.slice(0, 30)).toEqual(names.slice(0, 30));
    expect(left).toHaveLength(30 + 10);
    expect(left.at(-1)).toBe('patrimonio-2026-01-31.backup');
    expect(expired(['outro.txt'])).toEqual([]);
  });
  it('faz um por dia, copia para a segunda pasta e restaura', async () => {
    const a = await conta();
    await enviar(a, 0, [['goals/1', 'antes']]);
    const extra = join(dir, 'outro disco');
    expect((await acao('/pasta', { pasta: 'relativa' })).status).toBe(400);
    expect((await acao('/pasta', { pasta: extra })).status).toBe(200);
    st.daily(Date.now());
    expect(listBackups(extra).map((b) => b.nome)).toEqual(listBackups(st.backupDir).map((b) => b.nome));
    const { nome } = listBackups(extra)[0];
    await enviar(a, 1, [['goals/1', 'depois']]);

    expect((await acao('/restaurar', { nome: '../patrimonio.db' })).status).toBe(404);
    expect((await acao('/restaurar', { nome, chave: newRecoveryKey() })).status).toBe(400);
    expect((await enviar(a, 2, [])).body.rev).toBe(2);
    expect((await acao('/restaurar', { nome })).status).toBe(200);
    // Aparelhos desconectados, época nova, dados de antes e o estado anterior guardado.
    expect((await enviar(a, 2, [])).status).toBe(401);
    const b = (await req('/v1/entrar', { usuario: 'ana', senha: SENHA })).body;
    expect(b.epoca).not.toBe(a.epoca);
    expect((await enviar(b, 0, [])).body.registros).toEqual([['goals/1', 'antes']]);
    expect((await enviar({ ...b, epoca: a.epoca }, 2, [])).body.situacao).toBe('restaurado');
    expect(listBackups(st.backupDir).some((x) => x.nome.includes('-antes'))).toBe(true);
  });
});
