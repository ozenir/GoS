import type { DateISO, MarketRates, MonthISO } from '../types';
import { addMonthsToMonth, isDateISO, monthOf } from './dates';
import { OFFICIAL_RATES } from './rates-table';

/** Séries do SGS, do Banco Central: CDI (% ao dia), IPCA (% ao mês, calculado pelo IBGE) e meta da Selic (% ao ano). */
export const SERIES = { cdi: 12, ipca: 433, selic: 432, savings: 195 } as const;
export type SeriesRows = { date: DateISO; value: number }[];

/** Primeiro dia da janela que o app guarda: 24 meses inteiros antes do atual. */
export const windowStart = (today: DateISO): DateISO => `${addMonthsToMonth(monthOf(today), -24)}-01`;

/** Resposta do Banco Central: [{ data: "01/11/2026", valor: "0.36" }]. Qualquer coisa fora disso é recusada. */
export function parseSeries(raw: unknown, min: number, max: number): SeriesRows {
  if (!Array.isArray(raw) || !raw.length) throw new Error('Resposta inesperada do Banco Central.');
  return raw.map((r: { data?: unknown; valor?: unknown }) => {
    const [d, m, y] = String(r?.data).split('/');
    const date = `${y}-${m}-${d}`;
    const value = Number(String(r?.valor || NaN).replace(',', '.'));
    if (!isDateISO(date) || !(value >= min && value <= max)) throw new Error('Resposta inesperada do Banco Central.');
    return { date, value };
  }).sort((a, b) => (a.date < b.date ? -1 : 1));
}

/** Junta as três séries. O mês corrente fica separado, porque ainda não fechou. */
export function buildRates(cdi: SeriesRows, ipca: SeriesRows, selic: SeriesRows, today: DateISO): MarketRates {
  const now = monthOf(today);
  const factor = new Map<MonthISO, number>();
  for (const r of cdi) factor.set(monthOf(r.date), (factor.get(monthOf(r.date)) ?? 1) * (1 + r.value / 100));
  const prices = new Map(ipca.map((r) => [monthOf(r.date), r.value / 100]));
  const ipcaUntil = monthOf(ipca[ipca.length - 1].date);
  const last = prices.get(ipcaUntil)!;
  const day = cdi[cdi.length - 1];
  return {
    asOf: day.date,
    ipcaUntil,
    cdiYear: Math.round((Math.pow(1 + day.value / 100, 252) - 1) * 1e4) / 1e4,
    selic: selic.filter((r) => r.date <= today).at(-1)!.value / 100,
    // O IPCA sai por volta do dia 10 do mês seguinte: até lá, vale o último.
    monthly: [...factor].filter(([m]) => m < now).map(([month, f]) => ({ month, cdi: f - 1, ipca: prices.get(month) ?? last })),
    ...(factor.has(now) ? { current: { month: now, cdi: factor.get(now)! - 1 } } : {}),
  };
}

/** Entre as taxas guardadas e as que vieram com o app, valem as mais novas. */
export const newestRates = (saved?: Partial<MarketRates> | null): MarketRates =>
  (saved?.asOf && saved.monthly?.length && saved.asOf > OFFICIAL_RATES.asOf ? (saved as MarketRates) : OFFICIAL_RATES);

/** IPCA dos últimos 12 meses publicados. */
export function ipcaYear(rates: MarketRates): number {
  const list = rates.monthly.filter((r) => r.month <= rates.ipcaUntil).slice(-12);
  return list.length ? Math.pow(list.reduce((p, r) => p * (1 + r.ipca), 1), 12 / list.length) - 1 : 0;
}
