import type { Cents, DateISO, Investment, MarketRates, MonthISO, PortfolioSummary } from '../types';
import { ASSET_CLASS_LABELS, institutionById } from './categories';
import { addMonthsToMonth, dayOf, lastMonths, monthLength, monthOf } from './dates';

/**
 * Convenção do histórico: valor[t] = valor[t−1] + contribution + income + variação de preço.
 * `contribution` é líquida de tudo que saiu do ativo — resgates e também proventos creditados em conta.
 * Assim aportes + rendimentos + preço fecham exatamente com a variação do valor.
 */
interface MonthFlow { base: Cents; value: Cents; contribution: Cents; income: Cents; price: Cents; /** posição que já existia antes do histórico */ opening: Cents }

export function investmentMonth(inv: Investment, month: MonthISO): MonthFlow {
  const h = inv.history;
  let prev: Cents | null = null;
  for (const e of h) {
    if (e.month < month) prev = e.value;
    if (e.month === month) {
      if (prev === null && monthOf(inv.startDate) < month) {
        return { base: 0, value: e.value, contribution: 0, income: 0, price: 0, opening: e.value };
      }
      const base = prev ?? 0;
      return { base, value: e.value, contribution: e.contribution, income: e.income, price: e.value - base - e.contribution - e.income, opening: 0 };
    }
    if (e.month > month) break;
  }
  const v = prev ?? 0;
  return { base: v, value: v, contribution: 0, income: 0, price: 0, opening: 0 };
}

export function investmentValueAt(inv: Investment, month: MonthISO, today: DateISO): Cents {
  if (month >= monthOf(today)) return inv.currentValue;
  return investmentMonth(inv, month).value;
}

/** Dietz modificado: aportes pesam meio mês, pois só conhecemos o total mensal. */
export function monthReturn(investments: readonly Investment[], month: MonthISO): number {
  let gain = 0;
  let capital = 0;
  for (const inv of investments) {
    const f = investmentMonth(inv, month);
    gain += f.income + f.price;
    capital += f.base + f.contribution / 2;
  }
  return capital > 0 ? gain / capital : 0;
}

const compound = (rates: readonly number[]) => rates.reduce((acc, r) => acc * (1 + r), 1) - 1;

/** Taxa do mês. No corrente vale o CDI já acumulado; o que falta publicar repete o último mês conhecido, proporcional aos dias. */
export function rateFor(rates: MarketRates, month: MonthISO, today: DateISO): { cdi: number; ipca: number } {
  let found: { month: MonthISO; cdi: number; ipca: number } | undefined;
  for (const r of rates.monthly) if (r.month <= month && (!found || r.month > found.month)) found = r;
  found ??= rates.monthly[0];
  if (!found) return { cdi: 0, ipca: 0 };
  if (month !== monthOf(today)) return { cdi: found.cdi, ipca: found.ipca };
  const part = dayOf(today) / monthLength(month);
  return { cdi: rates.current?.month === month ? rates.current.cdi : Math.pow(1 + found.cdi, part) - 1, ipca: Math.pow(1 + found.ipca, part) - 1 };
}

export const realReturn = (nominal: number, inflation: number): number => (1 + nominal) / (1 + inflation) - 1;

export function growthSplit(investments: readonly Investment[], months: readonly MonthISO[]) {
  const out = { contributions: 0, income: 0, priceChange: 0 };
  for (const inv of investments) {
    for (const m of months) {
      const f = investmentMonth(inv, m);
      out.contributions += f.contribution;
      out.income += f.income;
      out.priceChange += f.price;
    }
  }
  return out;
}

export function portfolioSummary(investments: readonly Investment[], rates: MarketRates, today: DateISO): PortfolioSummary {
  const current = investments.reduce((s, i) => s + i.currentValue, 0);
  const invested = investments.reduce((s, i) => s + i.invested, 0);
  const firstMonth = investments.reduce<MonthISO | null>((min, i) => {
    const m = i.history[0]?.month;
    return m && (!min || m < min) ? m : min;
  }, null);
  const thisMonth = monthOf(today);
  // Compara a carteira e os índices na mesma janela: nunca CDI de 12 meses contra 3 de carteira.
  const months = lastMonths(thisMonth, 12).filter((m) => firstMonth !== null && m >= firstMonth);
  const returns = months.map((m) => monthReturn(investments, m));
  const idx = months.map((m) => rateFor(rates, m, today));

  let p = 100;
  let c = 100;
  let i = 100;
  const benchmark = months.length
    ? [{ month: addMonthsToMonth(months[0], -1), portfolio: 100, cdi: 100, ipca: 100 }]
    : [];
  months.forEach((month, k) => {
    p *= 1 + returns[k];
    c *= 1 + idx[k].cdi;
    i *= 1 + idx[k].ipca;
    benchmark.push({ month, portfolio: p, cdi: c, ipca: i });
  });

  const group = <K extends string>(key: (inv: Investment) => K) => {
    const map = new Map<K, Cents>();
    for (const inv of investments) map.set(key(inv), (map.get(key(inv)) ?? 0) + inv.currentValue);
    return [...map].filter(([, total]) => total > 0).sort((a, b) => b[1] - a[1])
      .map(([k, total]) => ({ k, total, share: current > 0 ? total / current : 0 }));
  };
  const returnYear = compound(returns);
  const ipcaYear = compound(idx.map((r) => r.ipca));
  return {
    invested, current, gain: current - invested,
    returnTotal: invested > 0 ? (current - invested) / invested : 0,
    returnMonth: months.length ? returns[returns.length - 1] : 0,
    returnYear, ipcaYear,
    cdiYear: compound(idx.map((r) => r.cdi)),
    realReturnYear: realReturn(returnYear, ipcaYear),
    byClass: group((x) => x.assetClass).map(({ k, total, share }) => ({ assetClass: k, label: ASSET_CLASS_LABELS[k], total, share })),
    byInstitution: group((x) => x.institutionId).map(({ k, total, share }) => ({ institution: institutionById(k), total, share })),
    growth: growthSplit(investments, months),
    benchmark,
  };
}
