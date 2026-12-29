// Usa um servidor já instalado como um navegador usaria. "usar" cria a conta de teste; "conferir" espera encontrá-la.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const API = 'http://127.0.0.1:8787';
const chavePainel = readFileSync('C:\\ProgramData\\Patrimonio\\dados\\painel.txt', 'utf8').trim();
let cookie = '';
const post = async (url, body, headers = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  cookie = /__Host-sessao=[^;]+/.exec(r.headers.get('set-cookie') ?? '')?.[0] ?? cookie;
  const j = await r.json();
  assert.ok(r.ok, `${url}: ${r.status} ${j.mensagem}`);
  return j;
};
const painel = (path, body = {}) => post(`http://127.0.0.1:8788${path}`, body, { 'x-painel': chavePainel });
const app = (path, body) => post(`${API}/v1/${path}`, body, { 'x-patrimonio': 'web', 'x-aparelho': 'Teste', cookie });
const login = { usuario: 'teste', senha: 'cavalo-bateria-9' };
const enviar = (s, desde, registros) => app('sincronizar', { epoca: s.epoca, desde, esquema: 1, registros });

assert.match(await (await fetch(API)).text(), /patrimonio-servidor/);
assert.equal((await fetch('http://127.0.0.1:8788/convite', { method: 'POST', body: '{}' })).status, 403);
if (process.argv[2] === 'usar') {
  const s = await app('conta', { ...login, codigo: (await painel('/convite')).codigo });
  assert.equal(s.papel, 'administrador');
  assert.equal((await enviar(s, 0, [['goals/1', { nome: 'Férias' }]])).rev, 1);
  const { nome } = await painel('/backup');
  await enviar(s, 1, [['goals/1', null]]);
  await painel('/restaurar', { nome });
}
const s = await app('entrar', login);
assert.deepEqual((await enviar(s, 0, [])).registros, [['goals/1', { nome: 'Férias' }]]);
console.log('servidor respondeu como esperado');
