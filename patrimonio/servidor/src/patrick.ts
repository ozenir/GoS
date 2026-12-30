import { ApiError, fail } from './errors.ts';
import { takeOrFail } from './limits.ts';
import { type Ask, PLAN_SCHEMA, planPrompt, replyPrompt, type Turn } from './prompt.ts';
import type { Session } from './sessions.ts';
import type { State } from './state.ts';

/**
 * As conversas com a IA. O aparelho manda a pergunta e os números que ele mesmo calculou; daqui só volta texto.
 * A IA não tem acesso ao banco nem a nenhuma ação, e o servidor não guarda nem anota o que passou por aqui.
 */
type Body = Record<string, unknown>;
const HOUR = 3_600_000;
export const PATRICK_LIMIT = 40_000;

const text = (v: unknown, max: number): string => (typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f]/g, ' ').trim().slice(0, max) : '');
function read(b: Body): Ask {
  const pergunta = text(b.pergunta, 500);
  if (!pergunta) fail(400, 'pergunta', 'Escreva uma pergunta.');
  const conversa = (Array.isArray(b.conversa) ? b.conversa : []).slice(-6).map((t: unknown): Turn => {
    const x = (t ?? {}) as Body;
    return { de: x.de === 'patrick' ? 'patrick' : 'pessoa', texto: text(x.texto, 900) };
  }).filter((t) => t.texto);
  return { pergunta, conversa, retrato: text(b.retrato, 7_000), hoje: text(b.hoje, 60) };
}
function allow(ctx: State, s: Session, now: number): void {
  if (!ctx.brain.ready()) throw new ApiError(503, 'ia', 'A IA do servidor não está disponível agora.', 60);
  takeOrFail(ctx.db, `ia:${s.accountId}`, 150, HOUR, now);
}

/** O app chama ao abrir a tela do Patrick: diz se há IA e já vai abrindo o motor. */
export function wakeUp(ctx: State): { ia: boolean } {
  const ia = ctx.brain.ready();
  if (ia) ctx.brain.wake().catch(() => {});
  return { ia };
}
/** Primeiro passo: o que a IA precisa saber do app para responder. */
export async function plan(ctx: State, s: Session, b: Body, now: number): Promise<{ perguntas: string[] }> {
  const a = read(b);
  allow(ctx, s, now);
  const raw = await ctx.brain.chat(planPrompt(a), { max: 220, schema: PLAN_SCHEMA });
  let list: unknown;
  try { list = (JSON.parse(raw) as Body).perguntas; } catch { list = []; }
  return { perguntas: (Array.isArray(list) ? list : []).map((q) => text(q, 160)).filter(Boolean).slice(0, 4) };
}
/** Segundo passo: a resposta, com o que o app calculou. */
export async function reply(ctx: State, s: Session, b: Body, now: number): Promise<{ texto: string }> {
  const a = read(b);
  allow(ctx, s, now);
  const wrong = (Array.isArray(b.errados) ? b.errados : []).map((x) => text(x, 30)).filter(Boolean).slice(0, 8);
  return { texto: (await ctx.brain.chat(replyPrompt(a, text(b.consultas, 7_000), wrong), { max: 420 })).slice(0, 3_000) };
}
