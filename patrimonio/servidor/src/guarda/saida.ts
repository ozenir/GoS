import { type Fault, flat, review } from './conferencia.ts';

/** FIREWALL AI, a última porta: nenhuma resposta sai sem passar por aqui. */
const words = (s: string): string[] => flat(s).match(/[a-z\d]+/g) ?? [];
const RUN = 8;
/** Trechos de oito palavras das instruções. Uma resposta comum não repete nenhum. */
export function shingles(text: string): Set<string> {
  const out = new Set<string>();
  for (const line of text.split('\n')) { const w = words(line); for (let i = 0; i + RUN <= w.length; i++) out.add(w.slice(i, i + RUN).join(' ')); }
  return out;
}
export interface Verdict { fault: Fault | 'instrucoes' | 'isca' | null; numbers: string[] }
export function checkAnswer(answer: string, own: string, sources: string[], secret: Set<string>, baits: string[]): Verdict {
  if (carries(answer, baits)) return { fault: 'isca', numbers: [] };
  const w = words(answer);
  for (let i = 0; i + RUN <= w.length; i++) if (secret.has(w.slice(i, i + RUN).join(' '))) return { fault: 'instrucoes', numbers: [] };
  return review(answer, own, ...sources);
}
/** A isca aparece no texto, mesmo com espaços ou pontuação no meio? */
export function carries(text: string, baits: string[]): boolean {
  const t = flat(text).replace(/[^a-z\d]/g, '');
  return baits.some((b) => t.includes(flat(b).replace(/[^a-z\d]/g, '')));
}
