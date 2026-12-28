import type { DateISO, MonthISO } from '../types';

/**
 * Aritmética de calendário sobre strings 'YYYY-MM-DD'. Nada aqui usa `Date`,
 * portanto o resultado não depende de fuso nem de horário de verão.
 */

export const MONTHS_LONG = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];
export const MONTHS_SHORT = MONTHS_LONG.map((m) => m.slice(0, 3));
export const WEEKDAYS_SHORT = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

const pad = (n: number, size = 2) => String(n).padStart(size, '0');

export const isLeap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;

export function daysInMonth(y: number, m: number): number {
  if (m === 2) return isLeap(y) ? 29 : 28;
  return m === 4 || m === 6 || m === 9 || m === 11 ? 30 : 31;
}

export function makeDate(y: number, m: number, d: number): DateISO {
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
}

export function splitDate(date: DateISO): { y: number; m: number; d: number } {
  return { y: Number(date.slice(0, 4)), m: Number(date.slice(5, 7)), d: Number(date.slice(8, 10)) };
}

export function isDateISO(value: unknown): value is DateISO {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const { y, m, d } = splitDate(value);
  return y >= 1900 && m >= 1 && m <= 12 && d >= 1 && d <= daysInMonth(y, m);
}

export function isMonthISO(value: unknown): value is MonthISO {
  return typeof value === 'string' && isDateISO(`${value}-01`);
}

/** Dias desde 1970-01-01 no calendário gregoriano (algoritmo days_from_civil). */
export function toDayNumber(date: DateISO): number {
  const { y: year, m, d } = splitDate(date);
  const y = m <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function fromDayNumber(n: number): DateISO {
  const z = n + 719468;
  const era = Math.floor(z / 146097);
  const doe = z - era * 146097;
  const yoe = Math.floor(
    (doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365,
  );
  const doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
  const mp = Math.floor((5 * doy + 2) / 153);
  const d = doy - Math.floor((153 * mp + 2) / 5) + 1;
  const m = mp < 10 ? mp + 3 : mp - 9;
  return makeDate(yoe + era * 400 + (m <= 2 ? 1 : 0), m, d);
}

export const addDays = (date: DateISO, n: number): DateISO => fromDayNumber(toDayNumber(date) + n);
/** b − a em dias. */
export const diffDays = (a: DateISO, b: DateISO): number => toDayNumber(b) - toDayNumber(a);
/** 0 = domingo. */
export const weekday = (date: DateISO): number => (((toDayNumber(date) + 4) % 7) + 7) % 7;

export const monthOf = (date: DateISO): MonthISO => date.slice(0, 7);
export const dayOf = (date: DateISO): number => Number(date.slice(8, 10));

const monthIndex = (month: MonthISO) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5, 7)) - 1;

export function addMonthsToMonth(month: MonthISO, n: number): MonthISO {
  const i = monthIndex(month) + n;
  return `${pad(Math.floor(i / 12), 4)}-${pad((((i % 12) + 12) % 12) + 1)}`;
}

/** b − a em meses de calendário. */
export const diffMonthsOfMonth = (a: MonthISO, b: MonthISO): number => monthIndex(b) - monthIndex(a);

export const monthLength = (month: MonthISO): number =>
  daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5, 7)));

/** Dia `day` do mês, ajustado ao último dia quando o mês é mais curto. */
export const dayInMonth = (month: MonthISO, day: number): DateISO =>
  `${month}-${pad(Math.min(Math.max(1, day), monthLength(month)))}`;

export const monthStart = (month: MonthISO): DateISO => `${month}-01`;
export const monthEnd = (month: MonthISO): DateISO => dayInMonth(month, 31);

/** 31/jan + 1 mês = 28 ou 29/fev. */
export const addMonths = (date: DateISO, n: number): DateISO =>
  dayInMonth(addMonthsToMonth(monthOf(date), n), dayOf(date));

/** Meses completos entre a e b (negativo se b < a). */
export function fullMonthsBetween(a: DateISO, b: DateISO): number {
  if (b < a) return -fullMonthsBetween(b, a);
  const n = diffMonthsOfMonth(monthOf(a), monthOf(b));
  return addMonths(a, n) <= b ? n : n - 1;
}

/** Meses de `from` a `to`, inclusive. */
export function monthRange(from: MonthISO, to: MonthISO): MonthISO[] {
  const n = diffMonthsOfMonth(from, to);
  return n < 0 ? [] : Array.from({ length: n + 1 }, (_, i) => addMonthsToMonth(from, i));
}

/** Os últimos `count` meses terminando em `month`. */
export const lastMonths = (month: MonthISO, count: number): MonthISO[] =>
  count <= 0 ? [] : monthRange(addMonthsToMonth(month, 1 - count), month);

export const minDate = (a: DateISO, b: DateISO): DateISO => (a < b ? a : b);
export const maxDate = (a: DateISO, b: DateISO): DateISO => (a > b ? a : b);
