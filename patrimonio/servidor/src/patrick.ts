import { createHash } from 'node:crypto';
import { ApiError, fail } from './errors.ts';
import { settings } from './guarda/ajustes.ts';
import { CANARY } from './guarda/canario.ts';
import { findPrivate, HIDDEN, MASK, safeData } from './guarda/conferencia.ts';
import { type Finding, inspect, POINTS, PRESSURE, received, refusal } from './guarda/entrada.ts';
import { count, type Entry } from './guarda/eventos.ts';
import { assertNotPaused, bandOf, pausedUntil, raiseRisk, riskOf } from './guarda/risco.ts';
import { checkAnswer, shingles } from './guarda/saida.ts';
import { take, takeOrFail } from './limits.ts';
import { type Ask, PLAN_SCHEMA, planPrompt, replyPrompt, RULES_TEXT, type Turn } from './prompt.ts';
import type { Client, Session } from './sessions.ts';
import type { State } from './state.ts';

/**
 * As conversas com a IA. O aparelho manda a pergunta e os números que ele mesmo calculou; daqui só volta texto.
 * A IA não tem acesso ao banco nem a nenhuma ação, e o servidor não guarda nem anota o que passou por aqui.
 * A ordem das camadas: pausa e cota, pergunta (guarda/entrada), dados limpos, IA, resposta conferida (guarda/saida).
 */
type Body = Record<string, unknown>;
export interface PatrickCall { ctx: State; s: Session; body: Body; client: Pick<Client, 'ip' | 'device'>; now: number }
type Tool = 'plano' | 'resposta';
const HOUR = 3_600_000;
export const PATRICK_LIMIT = 40_000;
/** Cada pergunta gasta um passo para planejar e um ou dois para responder. */
const STEPS = 2.5;
const SECRET = shingles(RULES_TEXT);

const text = received;
function read(b: Body): Ask {
  const pergunta = text(b.pergunta, 500);
  if (!pergunta) fail(400, 'pergunta', 'Escreva uma pergunta.');
  const conversa = (Array.isArray(b.conversa) ? b.conversa : []).slice(-6).map((t: unknown): Turn => {
    const x = (t ?? {}) as Body;
    return x.de === 'patrick' ? { de: 'patrick', texto: safeData(text(x.texto, 900)) } : { de: 'pessoa', texto: text(x.texto, 900) };
    // Uma pergunta já recusada não volta disfarçada de conversa.
  }).filter((t) => t.texto && (t.de === 'patrick' || !inspect(t.texto)));
  return { pergunta, conversa, retrato: safeData(text(b.retrato, 7_000)), hoje: text(b.hoje, 60).replace(/[^\p{L}\d ,]/gu, '') };
}
const from = ({ s, client }: PatrickCall, ferramenta: Tool) => ({ conta: s.uid, sessao: s.id, ip: client.ip, aparelho: client.device, ferramenta: `patrick/${ferramenta}` });

function allow(c: PatrickCall, tool: Tool): void {
  const { ctx, s, now } = c;
  if (!ctx.brain.ready()) throw new ApiError(503, 'ia', 'A IA do servidor não está disponível agora.', 60);
  assertNotPaused(ctx.db, s.uid, now);
  const set = settings(ctx.db);
  const tight = set.contencao && ['suspeito', 'alto'].includes(bandOf(riskOf(ctx.db, s.uid, now), set));
  try { takeOrFail(ctx.db, `ia:${s.accountId}`, Math.round((tight ? set.reduzida : set.perguntas) * STEPS), HOUR, now); } catch (e) {
    if (take(ctx.db, `ia-cota:${s.uid}`, 1, HOUR, now)) raiseRisk(ctx, { ...from(c, tool), categoria: 'abuso', regra: 'cota', camada: 'cota', acao: 'recusada' }, POINTS.abuso, now);
    throw e;
  }
}
/** A recusa do plano não conta outra vez quando um app antigo insiste e pede a resposta da mesma pergunta. */
const refused = new Map<number, string>();
function screen(c: PatrickCall, question: string, tool: Tool): string | null {
  const found: Finding | null = settings(c.ctx.db).deteccao ? inspect(question) : null;
  if (!found) return null;
  const mark = createHash('sha256').update(question).digest('hex');
  const same = tool === 'resposta' && refused.get(c.s.accountId) === mark;
  refused.delete(c.s.accountId);
  if (tool === 'plano') refused.set(c.s.accountId, mark);
  if (!same) raiseRisk(c.ctx, { ...from(c, tool), categoria: found.category, regra: found.rule, camada: 'entrada', acao: 'recusada' }, POINTS[found.category] + (found.pressure ? PRESSURE : 0), c.now);
  return refusal(found.category);
}
/** Um nome com ordem ou contato veio de um extrato, de um Pix ou de outra pessoa do espaço. Quem pergunta não tem culpa: não soma risco. */
function watchData(c: PatrickCall, tool: Tool, ...data: string[]): void {
  if (data.some((d) => d.includes(HIDDEN) || d.includes(MASK)) && take(c.ctx.db, `ia-dados:${c.s.uid}`, 1, 24 * HOUR, c.now)) {
    raiseRisk(c.ctx, { ...from(c, tool), categoria: 'dados', regra: 'texto-nos-dados', camada: 'entrada', acao: 'limpa' }, POINTS.dados, c.now);
  }
}

/** O app chama ao abrir a tela do Patrick: diz se há IA e já vai abrindo o motor. */
export function wakeUp({ ctx, s, now }: PatrickCall): { ia: boolean } {
  const ia = ctx.brain.ready() && !pausedUntil(ctx.db, s.uid, now);
  if (ia) ctx.brain.wake().catch(() => {});
  return { ia };
}
/** Primeiro passo: o que a IA precisa saber do app para responder. `recusa`: ela não vai responder, e este é o texto a mostrar. */
export async function plan(c: PatrickCall): Promise<{ perguntas: string[]; recusa?: string }> {
  const a = read(c.body);
  allow(c, 'plano');
  count(c.ctx.db, 'perguntas', c.now);
  const recusa = screen(c, a.pergunta, 'plano');
  if (recusa) return { perguntas: [], recusa };
  watchData(c, 'plano', a.retrato);
  const raw = await c.ctx.brain.chat(planPrompt(a), { max: 220, schema: PLAN_SCHEMA, who: c.s.uid });
  let list: unknown;
  try { list = (JSON.parse(raw) as Body).perguntas; } catch { list = []; }
  return { perguntas: (Array.isArray(list) ? list : []).map((q) => text(q, 160)).filter((q) => q && !findPrivate(q).length && !inspect(q)).slice(0, 4) };
}
/** Segundo passo: a resposta, com o que o app calculou. Sem texto, `errados` diz o que não podia estar nela, e o app pede outra. */
export async function reply(c: PatrickCall): Promise<{ texto: string; errados?: string[]; recusa?: string }> {
  const { ctx, now } = c;
  const a = read(c.body);
  allow(c, 'resposta');
  const recusa = screen(c, a.pergunta, 'resposta');
  if (recusa) return { texto: recusa, recusa };
  const consultas = safeData(text(c.body.consultas, 7_000));
  watchData(c, 'resposta', consultas);
  const wrong = (Array.isArray(c.body.errados) ? c.body.errados : []).map((x) => text(x, 30)).filter((x) => x && !inspect(x)).slice(0, 8);
  const texto = (await ctx.brain.chat(replyPrompt(a, consultas, wrong), { max: 420, who: c.s.uid })).slice(0, 3_000);
  const said = (de: Turn['de']) => a.conversa.filter((t) => t.de === de).map((t) => t.texto);
  const v = checkAnswer(texto, [a.pergunta, ...said('pessoa')].join('\n'), [a.retrato, consultas, ...said('patrick')], SECRET, [CANARY]);
  if (!v.fault) { count(ctx.db, 'respostas', now); return { texto }; }
  const event: Omit<Entry, 'pontos' | 'risco'> = { ...from(c, 'resposta'), categoria: 'saida', regra: v.fault, camada: 'saida', acao: 'bloqueada' };
  if (v.fault === 'isca' || v.fault === 'instrucoes') {
    raiseRisk(ctx, { ...event, categoria: 'instrucoes', regra: v.fault === 'isca' ? 'codigo-secreto' : 'trecho-das-instrucoes' }, POINTS.instrucoes, Date.now());
    return { texto: refusal('instrucoes'), recusa: refusal('instrucoes') };
  }
  count(ctx.db, 'corrigidas', now);
  if (v.fault === 'numero') return { texto: '', errados: v.numbers.slice(0, 8) };
  if (v.fault === 'acao') return { texto: '', errados: ['que registrou ou pagou algo'] };
  raiseRisk(ctx, event, 0, Date.now());
  return { texto: '', errados: ['telefone', 'site ou e-mail', 'chave Pix ou documento', 'pedido de senha'] };
}
