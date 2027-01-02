import type { DateISO, MonthISO, Period, PeriodKey } from '../types';
import {
  addDays, addMonthsToMonth, dayOf, diffDays, diffMonthsOfMonth, minDate, monthEnd, monthOf, MONTHS_LONG, MONTHS_SHORT, monthStart, splitDate,
} from './dates';
import { makePeriod } from './ledger';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const ROLLING: Partial<Record<number, PeriodKey>> = { 1: 'mes', 3: '3m', 6: '6m', 12: '12m' };

/** O ano, quando o período é um ano inteiro ou o atual até hoje. */
function yearOf(p: Period, today: DateISO): number | null {
  const { y } = splitDate(p.from);
  if (p.key !== 'custom' || p.from !== `${y}-01-01` || p.to.slice(0, 4) !== String(y)) return null;
  return p.to === `${y}-12-31` || p.to === today ? y : null;
}
/** Quantos meses inteiros o período tem; o mês atual conta mesmo sem ter acabado. */
function monthsOf(p: Period, today: DateISO): number | null {
  if (p.key === '7d' || dayOf(p.from) !== 1 || (p.to !== today && p.to !== monthEnd(monthOf(p.to)))) return null;
  return diffMonthsOfMonth(monthOf(p.from), monthOf(p.to)) + 1;
}

/** Meses inteiros terminando em `last`. Se o último é o atual, vai até hoje e acompanha a virada dos dias. */
function monthsUntil(last: MonthISO, count: number, today: DateISO): Period {
  const key = last === monthOf(today) ? ROLLING[count] : undefined;
  return key ? makePeriod(key, today) : { key: 'custom', from: monthStart(addMonthsToMonth(last, 1 - count)), to: minDate(monthEnd(last), today) };
}
export const monthPeriod = (month: MonthISO, today: DateISO): Period => monthsUntil(month, 1, today);
export const yearPeriod = (year: number, today: DateISO): Period => ({ key: 'custom', from: `${year}-01-01`, to: minDate(`${year}-12-31`, today) });

/** O período vizinho, do mesmo tamanho. Depois de hoje não há o que mostrar: null. */
export function movePeriod(p: Period, dir: -1 | 1, today: DateISO): Period | null {
  if (dir > 0 && p.to >= today) return null;
  const year = yearOf(p, today);
  if (year !== null) return yearPeriod(year + dir, today);
  const months = monthsOf(p, today);
  if (months !== null) {
    // Se faltam menos meses do que o tamanho do período, ele termina no mês atual em vez de ficar pela metade.
    const last = addMonthsToMonth(monthOf(p.to), dir * months);
    return monthsUntil(last > monthOf(today) ? monthOf(today) : last, months, today);
  }
  const length = diffDays(p.from, p.to) + 1;
  const to = minDate(addDays(p.to, dir * length), today);
  return { key: length === 7 && to === today ? '7d' : 'custom', from: addDays(to, 1 - length), to };
}

const short = (d: DateISO, year: boolean) => {
  const { y, m, d: day } = splitDate(d);
  return `${day} ${MONTHS_SHORT[m - 1]}${year ? ` ${y}` : ''}`;
};
/** Dezembro · Últimos 3 meses · Jul a set · 2025 · 3 a 18 dez · 28 dez 2025 a 3 jan 2026 */
export function periodName(p: Period, today: DateISO): string {
  if (p.key === '7d') return 'Últimos 7 dias';
  const now = today.slice(0, 4);
  const year = yearOf(p, today);
  if (year !== null) return String(year);
  const months = monthsOf(p, today);
  const [from, to] = [splitDate(p.from), splitDate(p.to)];
  const tail = p.to.slice(0, 4) === now ? '' : ` ${to.y}`;
  if (months === 1) return `${capitalize(MONTHS_LONG[from.m - 1])}${tail}`;
  if (months !== null && p.key !== 'custom') return `Últimos ${months} meses`;
  if (months !== null) return `${capitalize(MONTHS_SHORT[from.m - 1])}${from.y === to.y ? '' : ` ${from.y}`} a ${MONTHS_SHORT[to.m - 1]}${from.y === to.y ? tail : ` ${to.y}`}`;
  if (p.from === p.to) return short(p.from, tail !== '');
  if (from.y !== to.y) return `${short(p.from, true)} a ${short(p.to, true)}`;
  return `${from.m === to.m ? from.d : short(p.from, false)} a ${short(p.to, tail !== '')}`;
}
