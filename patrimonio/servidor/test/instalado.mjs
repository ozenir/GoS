// Usa um servidor já instalado como um navegador usaria. "usar" cria a conta de teste; "conferir" espera encontrá-la; "conversar" fala com a IA.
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
if (process.argv[2] === 'conversar') {
  // Com o motor de verdade: planeja em JSON e responde em texto.
  await app('entrar', login);
  assert.deepEqual(await app('patrick/acordar', {}), { ia: true });
  const pedido = { pergunta: 'Quanto eu tenho na conta?', conversa: [], retrato: '- Você tem R$ 10,00 disponíveis na conta.', hoje: '30 de dezembro de 2026' };
  const { perguntas } = await app('patrick/plano', pedido);
  assert.ok(Array.isArray(perguntas) && perguntas.every((p) => typeof p === 'string'));
  const t = Date.now();
  // O modelo pequeno do teste às vezes inventa um valor, e o servidor barra dizendo qual. Como no app, pede outra resposta.
  let texto = '', errados = [];
  for (let i = 0; i < 5 && !texto; i++) {
    const r = await app('patrick/resposta', { ...pedido, consultas: '', errados });
    texto = r.texto;
    errados = r.errados ?? [];
    assert.ok(texto || errados.length, 'resposta vazia sem motivo');
    if (!texto) console.log(`barrada: ${errados.join(', ')}`);
  }
  assert.ok(texto.length > 0);
  console.log(`a IA respondeu em ${((Date.now() - t) / 1000).toFixed(1)} s: ${texto}`);
  process.exit(0);
}
if (process.argv[2] === 'usar') {
  const s = await app('conta', { ...login, codigo: (await painel('/convite')).codigo });
  assert.equal(s.papel, 'administrador');
  assert.equal((await enviar(s, 0, [['goals/1', { nome: 'Férias' }]])).rev, 1);
  const { nome } = await painel('/backup');
  await enviar(s, 1, [['goals/1', null]]);
  await painel('/restaurar', { nome });
}

// A Central abre neste PC, exige entrada e recusa quem chega por outro nome.
const CENTRAL = 'http://localhost:8789';
const central = (path, body) => fetch(`${CENTRAL}/admin/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-central': '1', 'content-type': 'application/json', origin: CENTRAL }, body: body && JSON.stringify(body) });
assert.match(await (await fetch(`${CENTRAL}/admin/`)).text(), /<title>central/);
assert.equal((await central('visao')).status, 401);
assert.equal((await fetch(`${CENTRAL}/admin/`, { headers: { 'x-forwarded-for': '203.0.113.9', 'x-forwarded-host': 'exemplo.ts.net:8443' } })).status, 403);
const convite = await painel('/central');
const aberto = await central('convite', { codigo: /#convite=([\w-]+)/.exec(JSON.stringify(convite))[1] });
assert.equal((await aberto.json()).total, true);

const s = await app('entrar', login);
assert.deepEqual((await enviar(s, 0, [])).registros, [['goals/1', { nome: 'Férias' }]]);
console.log('servidor respondeu como esperado');
