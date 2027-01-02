import type { Db } from '../db.ts';
import { ApiError } from '../errors.ts';
import type { State } from '../state.ts';
import { settings } from './ajustes.ts';
import { POINTS } from './entrada.ts';
import { type Entry, note } from './eventos.ts';

/**
 * GUARDIAN: a pontuação de cada conta e o que ela muda. Cai pela metade a cada meia hora e vem do último evento gravado: reiniciar o servidor não zera.
 * O que ela alcança é só a IA daquela conta, por no máximo uma hora. Bloquear uma pessoa é sempre decisão de alguém, na Central.
 */
const HALF = 30 * 60_000;
/** Insistir logo depois de uma recusa conta a mais: é assim que se tira algo aos poucos. */
export const AGAIN = 15;
export type Band = 'normal' | 'atencao' | 'suspeito' | 'alto';

export function riskOf(db: Db, conta: string, now: number): number {
  const r = db.get('SELECT risco, quando FROM ia_eventos WHERE conta = ? ORDER BY id DESC LIMIT 1', conta);
  return r ? Math.round(Number(r.risco) * 0.5 ** (Math.max(0, now - Number(r.quando)) / HALF)) : 0;
}
export const bandOf = (risk: number, s: { suspeito: number; alto: number }): Band => (risk >= s.alto ? 'alto' : risk >= s.suspeito ? 'suspeito' : risk >= 30 ? 'atencao' : 'normal');
const pauseKey = (conta: string) => `ia-pausa:${conta}`;
export const pausedUntil = (db: Db, conta: string, now: number): number => { const t = Number(db.get('SELECT ate FROM limites WHERE chave = ?', pauseKey(conta))?.ate ?? 0); return t > now ? t : 0; };
export function assertNotPaused(db: Db, conta: string, now: number): void {
  const until = pausedUntil(db, conta, now);
  if (!until) return;
  const min = Math.ceil((until - now) / 60_000);
  throw new ApiError(429, 'ia-pausada', `A IA está em pausa para a sua conta por mais ${min === 1 ? '1 minuto' : `${min} minutos`}. As respostas prontas continuam.`, Math.ceil((until - now) / 1000));
}
/** Anota, soma e, passando do limite, pausa. */
export function raiseRisk(ctx: State, e: Omit<Entry, 'pontos' | 'risco'>, points: number, now: number): Band {
  const { db, vault } = ctx;
  const s = settings(db);
  return db.atomic(() => {
    if (!e.conta) { note(db, vault, now, { ...e, pontos: points, risco: 0 }); return 'normal'; }
    // Perguntar demais pesa pouco, e sozinho nunca pausa.
    const attack = points > POINTS.abuso;
    const again = attack && !!db.get('SELECT 1 FROM ia_eventos WHERE conta = ? AND quando > ? AND pontos > ? LIMIT 1', e.conta, now - HALF, POINTS.abuso);
    const pontos = points + (again ? AGAIN : 0);
    const risco = Math.min(100, riskOf(db, e.conta, now) + pontos);
    const band = bandOf(risco, s);
    const pause = s.contencao && attack && band === 'alto';
    note(db, vault, now, { ...e, pontos, risco, ...(pause ? { acao: 'pausada' as const } : {}) });
    if (pause) db.run('INSERT OR REPLACE INTO limites VALUES (?, 1, ?, ?)', pauseKey(e.conta), now + s.pausa * 60_000, now);
    return band;
  });
}
/** Alguém na Central conferiu: a pausa acaba e a pontuação volta a zero. */
export function release(ctx: State, conta: string, now: number): void {
  const db = ctx.central;
  db.run('DELETE FROM limites WHERE chave = ?', pauseKey(conta));
  note(db, ctx.vault, now, { conta, categoria: 'revisao', regra: 'liberada', camada: 'central', pontos: 0, risco: 0, acao: 'liberada' });
}
