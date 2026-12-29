// Usa um servidor já instalado como um app usaria. "usar" cria a conta de teste; "conferir" espera encontrá-la.
import assert from 'node:assert/strict';

const API = 'http://127.0.0.1:8787';
const PAINEL = 'http://127.0.0.1:8788';
const post = async (url, body, headers = {}) => {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const j = await r.json();
  assert.ok(r.ok, `${url}: ${r.status} ${j.mensagem}`);
  return j;
};
const painel = (path, body = {}) => post(PAINEL + path, body, { 'x-painel': '1' });
const login = { usuario: 'teste', senha: 'cavalo-bateria-9', aparelho: 'Teste' };
const enviar = (s, desde, registros) => post(`${API}/v1/sincronizar`, { epoca: s.epoca, desde, esquema: 1, registros }, { authorization: `Bearer ${s.chave}` });

if (process.argv[2] === 'usar') {
  const s = await post(`${API}/v1/conta`, { ...login, codigo: (await painel('/convite')).codigo });
  assert.equal((await enviar(s, 0, [['goals/1', { nome: 'Férias' }]])).rev, 1);
  const { nome } = await painel('/backup');
  await enviar(s, 1, [['goals/1', null]]);
  await painel('/restaurar', { nome });
}
const s = await post(`${API}/v1/entrar`, login);
assert.deepEqual((await enviar(s, 0, [])).registros, [['goals/1', { nome: 'Férias' }]]);
console.log('servidor respondeu como esperado');
