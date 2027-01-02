import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { decrypt, encrypt, expired, listBackups, newRecoveryKey } from '../src/backup.ts';
import { pruneHistory } from '../src/sync.ts';
import { type Ambiente, ambiente, enviar } from './apoio.ts';

let e: Ambiente;
beforeEach(async () => { e = await ambiente(); });
afterEach(() => e.fechar());

describe('contas', () => {
  it('só cria conta com código, que vale uma vez', async () => {
    const criar = (codigo: string, usuario: string, extra = {}) => e.aparelho().pedir('/v1/conta', { usuario, senha: 'cavalo-bateria-9', codigo, ...extra }).then((r) => r.status);
    expect(await criar('AAAA-AAAA-AAAA', 'ana')).toBe(403);
    const codigo = (await e.acao('/convite', {})).body.codigo as string;
    expect((await Promise.all(['ana', 'bia'].map((u) => criar(codigo.toLowerCase().replaceAll('-', ' '), u)))).sort()).toEqual([200, 403]);
    expect(await criar(codigo, 'leo')).toBe(403);
    const outro = (await e.acao('/convite', {})).body.codigo as string;
    expect(await criar(outro, 'a b')).toBe(400);
    expect(await criar(outro, 'leo', { senha: 'curta' })).toBe(400);
    expect(await criar(outro, 'leo', { email: 'sem-arroba' })).toBe(400);
    expect(await criar(outro, String(e.st.db.get('SELECT usuario FROM contas')?.usuario).toUpperCase())).toBe(409);
    expect(await criar(outro, 'leo')).toBe(200);
    expect(e.st.db.all('SELECT papel FROM contas ORDER BY id').map((r) => r.papel)).toEqual(['administrador', 'usuario']);
  });
});

describe('sincronização', () => {
  it('grava, recusa quem está atrasado e devolve como estava antes', async () => {
    const a = await e.conta();
    expect((await enviar(a, 0, [['goals/1', { v: 1 }], ['goals/2', { v: 1 }]])).body).toMatchObject({ situacao: 'em-dia', rev: 1 });
    await enviar(a, 1, [['goals/1', { v: 2 }], ['goals/2', null]]);
    const r = (await enviar(a, 1, [['goals/1', { v: 3 }], ['goals/9', { v: 1 }]])).body;
    expect(r).toMatchObject({ situacao: 'juntar', rev: 2, registros: [['goals/1', { v: 2 }], ['goals/2', null]], bases: { 'goals/1': { v: 1 } } });
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', { v: 2 }]]);
    expect((await enviar(a, 2, [])).body).toMatchObject({ situacao: 'em-dia', rev: 2 });
  });
  it('recusa pedido malformado, sem sessão ou de versão antiga do app', async () => {
    const a = await e.conta();
    for (const r of [[['segredos/1', 1]], [['goals/1', 1], ['goals/1', 2]], [['goals/', 1]], ['goals/1'], [['goals/1', 'x'.repeat(700_000)]]]) {
      expect((await enviar(a, 0, r)).status).toBeGreaterThanOrEqual(400);
    }
    expect((await enviar(a, -1, [])).status).toBe(400);
    expect((await enviar(a, 0, [['goals/1', 1]], { esquema: 2 })).status).toBe(200);
    expect((await enviar(a, 1, [])).status).toBe(200); // app atrasado ainda lê, não trava
    expect((await enviar(a, 1, [['goals/2', 1]])).status).toBe(426); // mas não grava até atualizar
  });
  it('descarta só versões substituídas há mais de 90 dias', async () => {
    const a = await e.conta();
    for (const v of [1, 2, 3]) await enviar(a, v - 1, [['goals/1', v]]);
    expect(pruneHistory(e.st.db, Date.now())).toBe(0);
    expect(pruneHistory(e.st.db, Date.now() + 91 * 86_400_000)).toBe(2);
    expect((await enviar(a, 0, [])).body.registros).toEqual([['goals/1', 3]]);
  });
});

describe('app no mesmo endereço', () => {
  let s: Ambiente;
  beforeEach(async () => {
    const site = join(e.dir, 'site');
    mkdirSync(join(site, '_expo'), { recursive: true });
    writeFileSync(join(site, 'index.html'), '<head><title>app</title></head>');
    writeFileSync(join(site, '_expo/x.js'), 'var x=1');
    writeFileSync(join(site, 'segredo.txt'), 'fora da lista de tipos');
    s = await ambiente(site);
  });
  afterEach(() => s.fechar());
  it('entrega o app, abre qualquer tela pela mesma página e não sai da pasta', async () => {
    const r = await fetch(`${s.url}/redefinir`);
    expect(await r.text()).toContain('<head><meta name="patrimonio-servidor"');
    expect(r.headers.get('content-security-policy')).toMatch(/script-src 'self';.*frame-ancestors 'none'/);
    for (const h of ['strict-transport-security', 'x-content-type-options', 'x-frame-options', 'referrer-policy']) expect(r.headers.get(h)).toBeTruthy();
    const js = await fetch(`${s.url}/_expo/x.js`);
    expect([js.status, js.headers.get('content-type'), js.headers.get('cache-control')]).toEqual([200, 'text/javascript; charset=utf-8', 'public, max-age=31536000, immutable']);
    expect((await fetch(`${s.url}/_expo/x.js`, { headers: { 'if-none-match': js.headers.get('etag')! } })).status).toBe(304);
    for (const p of ['/segredo.txt', '/_expo/nao.js', '/%2e%2e/patrimonio.db', '/..%2fpainel.txt', '/painel.txt']) expect((await fetch(s.url + p)).status).toBe(404);
  });
  it('sem o app no pacote, mostra o endereço sem interpretar o que veio nele', async () => {
    expect(await (await fetch(e.url)).text()).toContain('pc.exemplo.ts.net');
    writeFileSync(join(e.dir, 'endereco.txt'), '\uFEFFhttps://<script>.\r\n');
    expect(await (await fetch(e.url)).text()).toContain('&#60;script');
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
    const a = await e.conta();
    await enviar(a, 0, [['goals/1', 'antes']]);
    const extra = join(e.dir, 'outro disco');
    expect((await e.acao('/pasta', { pasta: 'relativa' })).status).toBe(400);
    expect((await e.acao('/pasta', { pasta: extra })).status).toBe(200);
    e.st.daily(Date.now());
    expect(listBackups(extra).map((b) => b.nome)).toEqual(listBackups(e.st.backupDir).map((b) => b.nome));
    const { nome } = listBackups(extra)[0];
    await enviar(a, 1, [['goals/1', 'depois']]);

    expect((await e.acao('/restaurar', { nome: '../patrimonio.db' })).status).toBe(404);
    expect((await e.acao('/restaurar', { nome, chave: newRecoveryKey() })).status).toBe(400);
    expect((await enviar(a, 2, [])).body.rev).toBe(2);
    expect((await e.acao('/restaurar', { nome })).status).toBe(200);
    // Aparelhos desconectados, época nova, dados de antes e o estado anterior guardado.
    expect((await enviar(a, 2, [])).status).toBe(401);
    const b = e.aparelho();
    const { epoca } = (await b.entrar()).body;
    expect(epoca).not.toBe(a.eu.epoca);
    expect((await enviar(Object.assign(b, { eu: { epoca } }), 0, [])).body.registros).toEqual([['goals/1', 'antes']]);
    expect((await enviar(Object.assign(b, { eu: a.eu }), 2, [])).body.situacao).toBe('restaurado');
    expect(listBackups(e.st.backupDir).some((x) => x.nome.includes('-antes'))).toBe(true);
  });
});
