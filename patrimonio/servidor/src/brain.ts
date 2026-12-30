import { type ChildProcess, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type AddressInfo } from 'node:net';
import { dirname } from 'node:path';
import { ApiError } from './errors.ts';
import type { Message } from './prompt.ts';

/**
 * A IA do Patrick: um programa separado (llama.cpp) neste mesmo PC, que só escuta aqui dentro e com uma chave sorteada a cada abertura.
 * Abre na primeira pergunta e fecha depois de um tempo parado, para devolver a placa de vídeo. Nada do que se pergunta é anotado.
 */
export type BrainState = 'ausente' | 'desligada' | 'dormindo' | 'acordando' | 'pronta' | 'falhou';
export interface Brain {
  state(): BrainState;
  /** Nome do modelo instalado; vazio quando não há. */
  model(): string;
  problem(): string;
  setOn(on: boolean): void;
  /** Vale a pena mandar uma pergunta agora? */
  ready(): boolean;
  wake(): Promise<void>;
  chat(messages: Message[], o: { max: number; schema?: object; /** De quem é a pergunta: uma conta não ocupa a fila inteira. */ who?: string }): Promise<string>;
  close(): void;
}

const IDLE = 10 * 60_000;
const LOAD = 120_000;
const ANSWER = 60_000;
/** Depois de uma falha, espera antes de tentar abrir de novo. */
const REST = 5 * 60_000;
const QUEUE = 4;
/** Uma sendo respondida e outra à espera. */
const EACH = 2;
const CONTEXT = 8192;

const busy = () => new ApiError(503, 'ia-ocupada', 'O Patrick ainda está respondendo. Tente de novo em instantes.', 10);
const down = () => new ApiError(503, 'ia', 'A IA do servidor não está disponível agora.', 60);
const freePort = () => new Promise<number>((ok, no) => {
  const s = createServer().once('error', no);
  s.listen(0, '127.0.0.1', () => { const { port } = s.address() as AddressInfo; s.close(() => ok(port)); });
});

/** `file` é gravado pelo instalador da IA, em uma pasta em que só administradores escrevem: `{ motor, modelo, nome }`. `off` marca que alguém desligou pelo painel. */
export function openBrain(file: string, off: string, log: (m: string) => void, idle = IDLE): Brain {
  let child: ChildProcess | null = null;
  let up: Promise<{ url: string; key: string }> | null = null;
  let live = false;
  let failedAt = 0;
  let why = '';
  let waiting = 0;
  const each = new Map<string, number>();
  let turn: Promise<unknown> = Promise.resolve();
  let sleep: NodeJS.Timeout | undefined;

  const config = (): { motor: string; modelo: string; nome: string } | null => {
    try {
      const c = JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, '')) as Record<string, unknown>;
      return typeof c.motor === 'string' && typeof c.modelo === 'string' && existsSync(c.motor) && existsSync(c.modelo) ? { motor: c.motor, modelo: c.modelo, nome: String(c.nome ?? '') } : null;
    } catch { return null; }
  };
  const stop = () => {
    clearTimeout(sleep);
    const c = child;
    child = null; up = null; live = false;
    c?.kill();
  };
  const rest = () => { clearTimeout(sleep); sleep = setTimeout(() => { if (waiting) rest(); else stop(); }, idle); sleep.unref(); };

  async function open(c: { motor: string; modelo: string }): Promise<{ url: string; key: string }> {
    const port = await freePort();
    const key = randomBytes(24).toString('base64url');
    const args = ['-m', c.modelo, '--host', '127.0.0.1', '--port', String(port), '-c', String(CONTEXT), '-np', '1', '--jinja', '--reasoning', 'off', '--no-ui', '--no-slots', '--offline', '--cache-ram', '0',
      // Se o servidor for encerrado à força, o motor que sobrar solta a placa sozinho.
      '--sleep-idle-seconds', String(Math.ceil(idle / 1000) + 60)];
    // A chave vai pelo ambiente: a linha de comando de um programa é visível para os outros.
    const { SystemRoot, TEMP, TMP, PATH, LD_LIBRARY_PATH } = process.env;
    const p = spawn(c.motor, args, { cwd: dirname(c.motor), windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], env: { ...(SystemRoot && { SystemRoot }), ...(TEMP && { TEMP }), ...(TMP && { TMP }), ...(PATH && { PATH }), ...(LD_LIBRARY_PATH && { LD_LIBRARY_PATH }), LLAMA_API_KEY: key } });
    child = p;
    let tail = '';
    // Só interessa o que ele diz ao abrir. Depois a saída é jogada fora.
    p.stderr!.on('data', (d: Buffer) => { if (!live) tail = (tail + d.toString('utf8')).slice(-600); });
    const gone = new Promise<never>((_, no) => {
      p.once('error', (e) => no(e));
      p.once('exit', (code) => {
        if (child === p) { child = null; up = null; live = false; clearTimeout(sleep); }
        no(new Error(`o motor fechou (${code})`));
      });
    });
    gone.catch(() => {});
    const url = `http://127.0.0.1:${port}`;
    const until = Date.now() + LOAD;
    const healthy = async () => {
      while (Date.now() < until) {
        const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(3_000) }).catch(() => null);
        if (r?.ok) return;
        await new Promise((ok) => setTimeout(ok, 250));
      }
      throw new Error('o motor demorou demais para abrir');
    };
    try { await Promise.race([healthy(), gone]); } catch (e) {
      p.kill();
      const line = tail.split('\n').reverse().find((l) => /error|failed|unable/i.test(l));
      throw new Error(`${(e as Error).message}${line ? `: ${line.trim().slice(0, 200)}` : ''}`);
    }
    live = true;
    return { url, key };
  }
  const isOff = () => existsSync(off);
  const wake = () => {
    const c = isOff() ? null : config();
    if (!c || (failedAt && Date.now() - failedAt < REST)) return Promise.reject(down());
    up ??= open(c).then((x) => { failedAt = 0; why = ''; rest(); return x; }, (e: Error) => {
      child = null; up = null; live = false;
      failedAt = Date.now(); why = e.message;
      log(`IA do Patrick: ${e.message}`);
      throw down();
    });
    return up;
  };

  return {
    state: () => (!config() ? 'ausente' : isOff() ? 'desligada' : live ? 'pronta' : up ? 'acordando' : failedAt && Date.now() - failedAt < REST ? 'falhou' : 'dormindo'),
    model: () => config()?.nome ?? '',
    problem: () => why,
    ready() { return ['dormindo', 'acordando', 'pronta'].includes(this.state()); },
    setOn(on) {
      if (on === !isOff()) return;
      failedAt = 0; why = '';
      if (on) rmSync(off, { force: true }); else writeFileSync(off, '');
      if (!on) stop();
    },
    wake: () => wake().then(() => {}),
    async chat(messages, { max, schema, who = '' }) {
      const mine = each.get(who) ?? 0;
      if (waiting >= QUEUE || mine >= EACH) throw busy();
      waiting++;
      each.set(who, mine + 1);
      const before = turn;
      let done = () => {};
      turn = new Promise<void>((ok) => { done = ok; });
      try {
        await before;
        const { url, key } = await wake();
        const r = await fetch(`${url}/v1/chat/completions`, {
          method: 'POST', signal: AbortSignal.timeout(ANSWER), headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
          body: JSON.stringify({ messages, max_tokens: max, temperature: schema ? 0 : 0.4, top_p: 0.9, cache_prompt: true, ...(schema ? { response_format: { type: 'json_schema', json_schema: { name: 'r', strict: true, schema } } } : {}) }),
        }).catch(() => { /* caiu ou travou: a próxima pergunta abre outro */ stop(); throw down(); });
        const out = await r.json().catch(() => null) as { choices?: { message?: { content?: string } }[] } | null;
        const text = out?.choices?.[0]?.message?.content;
        if (!r.ok || typeof text !== 'string' || !text.trim()) { log(`IA do Patrick: resposta ${r.status} sem texto`); throw down(); }
        rest();
        return text.trim();
      } finally {
        waiting--;
        const left = (each.get(who) ?? 1) - 1;
        if (left) each.set(who, left); else each.delete(who);
        done();
      }
    },
    close: stop,
  };
}
