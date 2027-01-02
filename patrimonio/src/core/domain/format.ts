import type { DateISO, MonthISO } from '../types';
import { diffDays, MONTHS_LONG, MONTHS_SHORT, splitDate, weekday, WEEKDAYS_SHORT } from './dates';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** 'curta' 15/01/2026 · 'longa' 15 de janeiro de 2026 · 'relativa' Hoje, Ontem, Seg, 12 jan. */
export function formatDateAt(date: DateISO, style: 'curta' | 'longa' | 'relativa', today: DateISO): string {
  const { y, m, d } = splitDate(date);
  if (style === 'longa') return `${d === 1 ? '1º' : d} de ${MONTHS_LONG[m - 1]} de ${y}`;
  if (style === 'curta') return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
  const delta = diffDays(today, date);
  if (delta === 0) return 'Hoje';
  if (delta === -1) return 'Ontem';
  if (delta === 1) return 'Amanhã';
  const base = `${d} ${MONTHS_SHORT[m - 1]}`;
  if (y !== splitDate(today).y) return `${base} ${y}`;
  return `${capitalize(WEEKDAYS_SHORT[weekday(date)])}, ${base}`;
}

/** 'curto' jan/26 · 'longo' janeiro de 2026. */
export function formatMonth(month: MonthISO, style: 'curto' | 'longo' = 'curto'): string {
  const i = Number(month.slice(5, 7)) - 1;
  return style === 'longo'
    ? `${MONTHS_LONG[i]} de ${month.slice(0, 4)}`
    : `${MONTHS_SHORT[i]}/${month.slice(2, 4)}`;
}
