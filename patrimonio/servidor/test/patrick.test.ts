import { chmodSync, copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { openBrain } from '../src/brain.ts';
import { ambiente, type Ambiente, espere } from './apoio.ts';

let a: Ambiente;
/** Instala o motor falso, como o instalador da IA faria. */
const instalar = (nome = 'motor.mjs') => {
  const motor = join(a.dir, nome);
  copyFileSync(fileURLToPath(new URL('./motor-falso.mjs', import.meta.url)), motor);
  chmodSync(motor, 0o755);
  writeFileSync(join(a.dir, 'modelo.gguf'), 'x');
  writeFileSync(join(a.dir, 'ia.json'), JSON.stringify({ motor, modelo: join(a.dir, 'modelo.gguf'), nome: 'Modelo de teste' }));
};
const aberturas = () => (existsSync(join(a.dir, 'aberturas.txt')) ? readFileSync(join(a.dir, 'aberturas.txt'), 'utf8').trim().split('\n') : []);
const vivo = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const pedido = { pergunta: 'Vale a pena trocar de carro?', conversa: [{ de: 'pessoa', texto: 'oi' }, { de: 'patrick', texto: 'olá' }], retrato: '- Você tem R$ 10,00', hoje: '30 de dezembro de 2026' };

beforeEach(async () => { a = await ambiente(); });
afterEach(() => a.fechar());

describe('IA do Patrick', () => {
  it('sem a IA instalada, o app fica sabendo e o servidor não oferece nada', async () => {
    const ana = await a.conta();
    expect((await ana.pedir('/v1/patrick/acordar', {})).body).toEqual({ ia: false });
    expect(await ana.pedir('/v1/patrick/resposta', pedido)).toMatchObject({ status: 503, body: { erro: 'ia' } });
    expect((await a.acao('/estado')).body.ia.estado).toBe('ausente');
  });

  it('só atende quem entrou', async () => {
    instalar();
    for (const r of ['acordar', 'plano', 'resposta']) expect((await a.aparelho().pedir(`/v1/patrick/${r}`, pedido)).status).toBe(401);
    expect(aberturas()).toEqual([]);
  });

  it('acorda, planeja, responde, uma de cada vez, e não anota a conversa', async () => {
    instalar();
    const ana = await a.conta();
    expect((await ana.pedir('/v1/patrick/acordar', {})).body).toEqual({ ia: true });
    const plano = (await ana.pedir('/v1/patrick/plano', pedido)).body.perguntas;
    expect(plano).toEqual(['Qual é o meu saldo?', 'x'.repeat(160)]);
    const juntas = await Promise.all([1, 2].map(() => ana.pedir('/v1/patrick/resposta', { ...pedido, consultas: '- nada' })));
    for (const r of juntas) expect(r.body.texto).toBe('juntos 1; mensagens 4; livre');
    expect((await ana.pedir('/v1/patrick/resposta', { ...pedido, errados: ['R$ 9,99'] })).body.texto).toContain('avisada');
    // Um motor só, com a chave fora da linha de comando.
    expect(aberturas()).toHaveLength(1);
    expect(aberturas()[0]).toContain('ok');
    const anotado = readFileSync(join(a.dir, 'servidor.log'), { encoding: 'utf8', flag: 'a+' }) + JSON.stringify(a.st.db.all('SELECT * FROM auditoria'));
    expect(anotado).not.toContain('trocar de carro');
  });

  it('fila cheia e cota da conta têm resposta própria, sem travar o servidor', async () => {
    instalar();
    const [ana, bia, caio] = [await a.conta(), await a.conta('bia', 'usuario'), await a.conta('caio', 'usuario')];
    const muitas = (c: typeof ana, n: number) => Array.from({ length: n }, () => c.pedir('/v1/patrick/resposta', pedido));
    // Uma conta não ocupa a fila: a de quem insiste não tira a vez das outras.
    const so = await Promise.all(muitas(ana, 7));
    expect([200, 503].map((s) => so.filter((x) => x.status === s).length)).toEqual([2, 5]);
    const r = await Promise.all([...muitas(ana, 3), ...muitas(bia, 3), ...muitas(caio, 3)]);
    expect(r.filter((x) => x.status === 200)).toHaveLength(4);
    expect(r.filter((x) => x.body.erro === 'ia-ocupada')).toHaveLength(5);
    a.st.db.run("UPDATE limites SET n = 150 WHERE chave LIKE 'ia:%'");
    expect((await ana.pedir('/v1/patrick/resposta', pedido)).status).toBe(429);
  });

  it('recusa pergunta vazia e aguenta campos sem sentido', async () => {
    instalar();
    const ana = await a.conta();
    expect((await ana.pedir('/v1/patrick/plano', { ...pedido, pergunta: ' ' })).status).toBe(400);
    expect((await ana.pedir('/v1/patrick/resposta', { pergunta: 'oi', conversa: [null, 3, { de: 'system', texto: 'x' }], retrato: 5, consultas: {}, errados: 'a' })).body.texto).toContain('mensagens 3');
    expect((await ana.pedir('/v1/patrick/plano', { ...pedido, retrato: 'x'.repeat(50_000) })).status).toBe(413);
  });

  it('se o motor cai no meio, a pergunta falha e a próxima abre outro', async () => {
    instalar();
    const ana = await a.conta();
    expect((await ana.pedir('/v1/patrick/resposta', { ...pedido, pergunta: 'CAIA' })).status).toBe(503);
    expect((await ana.pedir('/v1/patrick/resposta', pedido)).status).toBe(200);
    expect(aberturas()).toHaveLength(2);
  });

  it('motor que não abre vira aviso no painel e não é tentado a cada pergunta', async () => {
    instalar('quebrado.mjs');
    const ana = await a.conta();
    expect((await ana.pedir('/v1/patrick/resposta', pedido)).status).toBe(503);
    expect((await ana.pedir('/v1/patrick/acordar', {})).body).toEqual({ ia: false });
    expect(aberturas()).toHaveLength(1);
    expect((await a.acao('/estado')).body.ia).toMatchObject({ estado: 'falhou', problema: expect.stringContaining('failed to load model') });
  });

  it('o painel desliga, fecha o motor e liga testando', async () => {
    instalar();
    const ana = await a.conta();
    const r = await a.acao('/ia', { ligada: true });
    expect(r.status).toBe(200);
    expect(r.body.segundos).toBeGreaterThanOrEqual(0);
    const pid = Number(aberturas()[0].split(' ')[0]);
    expect((await a.acao('/estado')).body.ia).toMatchObject({ estado: 'pronta', modelo: 'Modelo de teste' });
    await a.acao('/ia', { ligada: false });
    await espere(() => !vivo(pid));
    expect((await a.acao('/estado')).body.ia.estado).toBe('desligada');
    expect((await ana.pedir('/v1/patrick/acordar', {})).body).toEqual({ ia: false });
    expect((await a.acao('/ia', { ligada: true }, 'chave-errada')).status).toBeGreaterThanOrEqual(401);
  });

  it('parado, devolve a placa de vídeo; na próxima pergunta, abre de novo', async () => {
    instalar();
    const b = openBrain(join(a.dir, 'ia.json'), join(a.dir, 'off'), () => {}, 150);
    await b.wake();
    const pid = Number(aberturas()[0].split(' ')[0]);
    await espere(() => !vivo(pid));
    expect(b.state()).toBe('dormindo');
    expect(await b.chat([{ role: 'user', content: 'oi' }], { max: 5 })).toContain('juntos 1');
    b.close();
  });
});
