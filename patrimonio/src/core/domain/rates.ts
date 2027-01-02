import type { CreditKind, CreditRates, DateISO, MarketRates, MonthISO } from '../types';
import { addMonthsToMonth, isDateISO, monthOf } from './dates';
import { OFFICIAL_RATES } from './rates-table';

/** Séries do SGS, do Banco Central: CDI (% ao dia), IPCA (% ao mês, calculado pelo IBGE), meta da Selic (% ao ano), poupança (% ao mês) e meta de inflação (% ao ano). */
export const SERIES = { cdi: 12, ipca: 433, selic: 432, savings: 195, target: 13521 } as const;
/** Mediana do Boletim Focus para os próximos anos. Os dados de um dia cabem em 20 linhas. */
export const FOCUS_URL = "https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?%24top=20&%24format=json&%24filter=(Indicador%20eq%20'Selic'%20or%20Indicador%20eq%20'IPCA')%20and%20baseCalculo%20eq%200&%24orderby=Data%20desc&%24select=Indicador,Data,DataReferencia,Mediana";
export type RateExtras = Pick<MarketRates, 'savings' | 'target' | 'focus' | 'credit'>;
/** Juros médios das operações com pessoas físicas, em % ao mês: rotativo e parcelado do cartão, cheque especial, pessoal sem consignação, consignado, veículos e imóveis. */
export const CREDIT_SERIES: Record<CreditKind, number> = { cartao: 25477, parcelado: 25478, cheque: 25463, pessoal: 25464, consignado: 25469, veiculo: 25471, imovel: 25497 };
/** O Banco Central publica no fim do mês seguinte: antes disso não há o que buscar. */
export const creditIsOld = (known: CreditRates | undefined, today: DateISO): boolean => !known || known.month < addMonthsToMonth(monthOf(today), -1);
export function buildCredit(rows: Record<CreditKind, SeriesRows>): CreditRates {
  const kinds = Object.keys(CREDIT_SERIES) as CreditKind[];
  const last = kinds.map((k) => rows[k][rows[k].length - 1]);
  return { month: last.map((r) => monthOf(r.date)).sort()[0], monthly: Object.fromEntries(kinds.map((k, i) => [k, last[i].value / 100])) as Record<CreditKind, number> };
}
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

/** Junta as séries. O mês corrente fica separado, porque ainda não fechou. */
export function buildRates(cdi: SeriesRows, ipca: SeriesRows, selic: SeriesRows, today: DateISO, extras: RateExtras): MarketRates {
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
    savings: extras.savings, target: extras.target, focus: extras.focus, ...(extras.credit ? { credit: extras.credit } : {}),
    ...(factor.has(now) ? { current: { month: now, cdi: factor.get(now)! - 1 } } : {}),
  };
}

export function parseFocus(raw: unknown): MarketRates['focus'] {
  const rows = (raw as { value?: { Indicador?: string; Data?: string; DataReferencia?: string; Mediana?: number }[] } | null)?.value;
  const asOf = Array.isArray(rows) ? rows.reduce((m, r) => (isDateISO(r?.Data) && r.Data > m ? r.Data : m), '') : '';
  const out = { asOf, selic: {} as Record<string, number>, ipca: {} as Record<string, number> };
  for (const r of asOf ? rows! : []) {
    if (r.Data !== asOf || !/^20\d\d$/.test(r.DataReferencia ?? '') || typeof r.Mediana !== 'number' || !(r.Mediana >= -5 && r.Mediana <= 60)) continue;
    (r.Indicador === 'Selic' ? out.selic : out.ipca)[r.DataReferencia!] = Math.round(r.Mediana * 1e4) / 1e6;
  }
  if (!Object.keys(out.selic).length || !Object.keys(out.ipca).length) throw new Error('Resposta inesperada do Banco Central.');
  return out;
}
/** Só o depósito do dia 1º de cada mês. */
export const parseSavings = (rows: SeriesRows): MarketRates['savings'] => Object.fromEntries(rows.filter((r) => r.date.endsWith('-01')).map((r) => [monthOf(r.date), Math.round(r.value * 1e4) / 1e6]));

/** Entre as taxas guardadas e as que vieram com o app, valem as mais novas. */
export const newestRates = (saved?: Partial<MarketRates> | null): MarketRates =>
  (saved?.asOf && saved.monthly?.length && saved.asOf > OFFICIAL_RATES.asOf
    ? (saved.focus && saved.savings && saved.target !== undefined ? (saved as MarketRates) : { savings: OFFICIAL_RATES.savings, target: OFFICIAL_RATES.target, focus: OFFICIAL_RATES.focus, ...saved } as MarketRates)
    : OFFICIAL_RATES);

/** IPCA dos últimos 12 meses publicados. */
export function ipcaYear(rates: MarketRates): number {
  const list = rates.monthly.filter((r) => r.month <= rates.ipcaUntil).slice(-12);
  return list.length ? Math.pow(list.reduce((p, r) => p * (1 + r.ipca), 1), 12 / list.length) - 1 : 0;
}

const yearOf = (byYear: Record<string, number>, year: number, now: number): number => {
  const years = Object.keys(byYear).map(Number).sort((a, b) => a - b);
  // Depois do último ano que o mercado prevê, repete-se o último.
  return byYear[years.filter((y) => y <= year).at(-1) ?? years[0]] ?? now;
};
/** Inflação média por ano que o mercado espera para os próximos `months` meses. */
export function expectedInflation(rates: MarketRates, today: DateISO, months: number): number {
  const n = Math.max(12, months);
  let log = 0;
  for (let m = 1; m <= n; m++) log += Math.log(1 + yearOf(rates.focus.ipca, Number(addMonthsToMonth(monthOf(today), m).slice(0, 4)), ipcaYear(rates)));
  return Math.round((Math.exp(log / n) - 1) * 1e4) / 1e4;
}
/** CDI esperado daqui a `m` meses: caminha em linha reta entre os fins de ano previstos para a Selic. */
export function expectedCdi(rates: MarketRates, today: DateISO, m: number): number {
  const [y, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))];
  const gap = rates.selic - rates.cdiYear;
  let from = { m: 0, v: rates.cdiYear };
  for (const year of Object.keys(rates.focus.selic).map(Number).sort((a, b) => a - b)) {
    const to = { m: (year - y) * 12 + 12 - month, v: rates.focus.selic[year] - gap };
    if (to.m <= from.m) continue;
    if (m <= to.m) return from.v + (to.v - from.v) * ((m - from.m) / (to.m - from.m));
    from = to;
  }
  return from.v;
}
/** Quanto a poupança rende em um ano, pelo último mês publicado. */
export const savingsYear = (rates: MarketRates): number => Math.pow(1 + (rates.savings[Object.keys(rates.savings).sort().at(-1)!] ?? 0.005), 12) - 1;
