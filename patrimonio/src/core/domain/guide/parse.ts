import type { Cents, DateISO } from '../../types';
import { addDays, addMonthsToMonth, isDateISO, makeDate, monthEnd, monthOf, monthStart, MONTHS_LONG } from '../dates';
import { formatMonth } from '../format';
import { normalizeText } from '../text';

/** Lê valores, prazos, taxas e períodos escritos por extenso ou em número. */

const NUMBERS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, dezoito: 18,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300,
  quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900,
};
export const NUM = `\\d+|${Object.keys(NUMBERS).join('|')}`;
export const toNumber = (s: string): number => NUMBERS[s] ?? Number(s);

const UNIT: Record<string, number> = { mil: 1e3, k: 1e3, milhao: 1e6, milhoes: 1e6, mi: 1e6, bilhao: 1e9, bilhoes: 1e9 };
const WORDS = Object.keys(NUMBERS).join('|');
const AMOUNT = new RegExp([
  '(meio milhao)\\b',
  '(?:r\\$\\s*)?(\\d+(?:[.,]\\d+)*)\\s*(milhoes|milhao|bilhoes|bilhao|mil|mi|k)\\b',
  `\\b(${WORDS})(?: e (${WORDS}))? (mil|milhao|milhoes)\\b`,
  '\\b(mil) (?:reais|por mes)\\b',
  // Número solto só vale com cifrão, "reais" ou formato de dinheiro, para não confundir com "6 meses" nem com o ano.
  'r\\$\\s*(\\d[\\d.,]*)|(\\d[\\d.,]*)\\s*(?:reais|conto|contos|pila|pilas)\\b|(?<![\\d.,])(?<!\\b(?:em|ate|de|ano) (?=20[2-9]\\d(?![\\d.,])))(\\d{1,3}(?:\\.\\d{3})+(?:,\\d{2})?|\\d{4,}|\\d+(?=\\s*(?:por|ao|todo|a cada|/)\\s*mes))(?!\\s*%)',
].join('|'), 'g');
export const plain = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const decimal = (s: string): number => Number(s.replace(/[.,]$/, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));

export interface Amount { value: Cents; /** Dito por mês: "500 por mês". */ monthly: boolean }

/** "R$ 100 mil", "1,5 milhão", "50k", "meio milhão", "cem mil", "R$ 100.000,00". */
export function parseAmounts(question: string): Amount[] {
  const s = plain(question);
  const out: Amount[] = [];
  for (const m of s.matchAll(AMOUNT)) {
    const raw = m[8] ?? m[9] ?? m[10];
    const n = m[1] ? 5e5 : m[2] ? decimal(m[2]) * UNIT[m[3]] : m[4] ? (NUMBERS[m[4]] + (m[5] ? NUMBERS[m[5]] : 0)) * UNIT[m[6]] : m[7] ? 1000 : decimal(raw!);
    if (!Number.isFinite(n) || n <= 0) continue;
    const after = s.slice(m.index + m[0].length);
    out.push({ value: Math.round(n * 100), monthly: /por mes$/.test(m[0]) || /^\s*(reais)?\s*(por mes|ao mes|todo mes|todos os meses|a cada mes|cada mes|mensa(l|is)|\/\s*mes)/.test(after) });
  }
  return out;
}
export const parseAmount = (question: string): Cents | null => parseAmounts(question)[0]?.value ?? null;

/** Prazo em meses: "em 2 anos", "18 meses", "ano e meio", "60x". */
export function parseMonths(question: string): number | null {
  const q = plain(question);
  if (/\bum ano e meio\b/.test(q)) return 18;
  let total = 0;
  for (const m of q.matchAll(new RegExp(`(?<![\\d.,])(${NUM}) (anos?|mes|meses)\\b(?! e meio)`, 'g'))) total += toNumber(m[1]) * (m[2].startsWith('ano') ? 12 : 1);
  const half = new RegExp(`\\b(${NUM}) anos e meio\\b`).exec(q);
  if (half) total = toNumber(half[1]) * 12 + 6;
  if (!total) total = Number(/(?<![\d.,])(\d+) ?(?:x|vezes|parcelas|prestacoes)\b/.exec(q)?.[1] ?? 0);
  return total > 0 ? Math.min(total, 1200) : null;
}

/** Taxa ao ano (fração) a partir de "10% ao ano", "1% ao mês" ou, com o CDI informado, "110% do CDI". */
export function parseRate(question: string, cdi: number): { year: number; label: string } | null {
  const m = /(\d+(?:[.,]\d+)?)\s*(?:%|por cento)\s*(d[oe] cdi|a\.? ?m\b\.?|ao mes|por mes|mensal|a\.? ?a\b\.?|ao ano|por ano|anual)?/.exec(plain(question));
  if (!m) return null;
  const n = Number(m[1].replace(',', '.')) / 100;
  const text = m[1].replace('.', ',');
  if (m[2]?.endsWith('cdi')) return { year: cdi * n, label: `${text}% do CDI` };
  if (m[2] && /m/.test(m[2].replace('por', ''))) return { year: Math.pow(1 + n, 12) - 1, label: `${text}% ao mês` };
  return { year: n, label: `${text}% ao ano` };
}

export interface Range { from: DateISO; to: DateISO; label: string; explicit: boolean }

export function parseRange(question: string, today: DateISO): Range {
  const q = normalizeText(question);
  const month = monthOf(today);
  const range = (from: DateISO, to: DateISO, label: string): Range => ({ from, to, label, explicit: true });
  let m = new RegExp(`\\b(?:ultimos|ultimas|passados)? ?(${NUM}) (dias|semanas|meses|mes|anos|ano)\\b`).exec(q);
  if (m && !/\b(daqui|em ate)\b/.test(q)) {
    const n = Math.min(Math.max(1, toNumber(m[1])), 600);
    if (m[2] === 'dias') return range(addDays(today, 1 - n), today, `nos últimos ${n} dias`);
    if (m[2] === 'semanas') return range(addDays(today, 1 - n * 7), today, `nas últimas ${n} semanas`);
    const months = m[2].startsWith('ano') ? n * 12 : n;
    return range(monthStart(addMonthsToMonth(month, 1 - months)), today, months === 1 ? 'neste mês' : `nos últimos ${months} meses`);
  }
  if (/\bmes passado\b|\bultimo mes\b|\bmes anterior\b/.test(q)) {
    const p = addMonthsToMonth(month, -1);
    return range(monthStart(p), monthEnd(p), `em ${formatMonth(p, 'longo')}`);
  }
  if (/\bano passado\b|\bultimo ano\b/.test(q)) {
    const y = Number(today.slice(0, 4)) - 1;
    return range(makeDate(y, 1, 1), makeDate(y, 12, 31), `em ${y}`);
  }
  if (/\b(este|neste|nesse|esse) ano\b/.test(q)) return range(`${today.slice(0, 4)}-01-01`, today, 'neste ano');
  if (/\bhoje\b/.test(q)) return range(today, today, 'hoje');
  if (/\bontem\b/.test(q)) return range(addDays(today, -1), addDays(today, -1), 'ontem');
  if (/\bsemana\b/.test(q)) return range(addDays(today, -6), today, 'nos últimos 7 dias');
  for (const [i, name] of MONTHS_LONG.entries()) {
    m = new RegExp(`\\b${normalizeText(name)}\\b(?: de (\\d{4}))?`).exec(q);
    if (!m) continue;
    let y = m[1] ? Number(m[1]) : Number(today.slice(0, 4));
    if (!m[1] && makeDate(y, i + 1, 1) > today) y -= 1; // "em dezembro", dito em janeiro, é o do ano anterior
    const start = makeDate(y, i + 1, 1);
    if (!isDateISO(start)) break;
    const end = monthEnd(monthOf(start));
    return range(start, end < today ? end : today, `em ${formatMonth(monthOf(start), 'longo')}`);
  }
  m = /\bem (20\d{2})\b/.exec(q);
  if (m) return range(`${m[1]}-01-01`, `${m[1]}-12-31`, `em ${m[1]}`);
  return { from: monthStart(month), to: today, label: 'neste mês', explicit: /\bmes\b/.test(q) };
}

