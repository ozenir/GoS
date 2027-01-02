import type { Cents, DateISO, Investment, MarketRates, MonthISO, PortfolioSummary } from '../types';
import { ASSET_CLASS_LABELS, institutionById } from './categories';
import { addMonthsToMonth, dayOf, diffDays, maxDate, minDate, monthOf, monthRange, monthStart } from './dates';
import { formatDateAt } from './format';
import { CDI, growthFactor, IPCA, liveInvestments, yieldOf } from './yield';

/**
 * Convenção do histórico: valor[t] = valor[t−1] + contribution + income + variação de preço.
 * `contribution` é líquida de tudo que saiu do ativo — resgates e também proventos creditados em conta.
 * Assim aportes + rendimentos + preço fecham exatamente com a variação do valor.
 */
interface MonthFlow { /** dinheiro novo × dias que rendeu; indefinido quando o dia não é conhecido */ centDays?: number; base: Cents; value: Cents; contribution: Cents; income: Cents; price: Cents; /** posição que já existia antes do histórico */ opening: Cents }

export function investmentMonth(inv: Investment, month: MonthISO): MonthFlow {
  const h = inv.history;
  let prev: Cents | null = null;
  for (const e of h) {
    if (e.month < month) prev = e.value;
    if (e.month === month) {
      if (prev === null && monthOf(inv.startDate) < month) {
        // Calculado pela taxa, sabe-se o que rendeu depois da abertura; informado, não.
        return e.centDays === undefined ? { base: 0, value: e.value, contribution: 0, income: 0, price: 0, opening: e.value }
          : { base: 0, value: e.value, contribution: e.contribution, income: e.income, price: 0, opening: e.value - e.contribution - e.income, centDays: e.centDays };
      }
      const base = prev ?? 0;
      return { base, value: e.value, contribution: e.contribution, income: e.income, price: e.value - base - e.contribution - e.income, opening: 0, centDays: e.centDays };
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

/**
 * Dietz modificado: cada aporte pesa pelos dias que rendeu; sem o dia, meio mês. `from` é o primeiro dia contado,
 * para um mês que começou pela metade não ser diluído. Quem nunca teve taxa nem atualização fica de fora: 0% seria um palpite.
 */
export function monthReturn(investments: readonly Investment[], month: MonthISO, rates: MarketRates, today: DateISO, from: DateISO = monthStart(month)): number {
  const days = diffDays(from, minDate(today, monthStart(addMonthsToMonth(month, 1))));
  let gain = 0;
  let capital = 0;
  for (const inv of liveInvestments(investments, rates, today)) {
    if (!inv.since || monthOf(inv.since) > month) continue;
    const f = investmentMonth(inv, month);
    gain += f.income + f.price;
    capital += f.base + (f.centDays === undefined ? f.contribution / 2 : days > 0 ? f.centDays / days : 0);
  }
  return capital > 0 ? gain / capital : 0;
}

const compound = (rates: readonly number[]) => rates.reduce((acc, r) => acc * (1 + r), 1) - 1;

/** CDI e IPCA de um mês; no corrente, o que já correu. */
export function rateFor(rates: MarketRates, month: MonthISO, today: DateISO, from: DateISO = monthStart(month)): { cdi: number; ipca: number } {
  const to = month === monthOf(today) ? today : monthStart(addMonthsToMonth(month, 1));
  return { cdi: growthFactor(CDI, rates, from, to) - 1, ipca: growthFactor(IPCA, rates, from, to) - 1 };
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

export function portfolioSummary(list: readonly Investment[], rates: MarketRates, today: DateISO): PortfolioSummary {
  const investments = liveInvestments(list, rates, today);
  const current = investments.reduce((s, i) => s + i.currentValue, 0);
  const invested = investments.reduce((s, i) => s + i.invested, 0);
  const thisMonth = monthOf(today);
  // Compara a carteira e os índices nos mesmos dias: nunca CDI de um mês inteiro contra dez dias de carteira.
  const first = investments.reduce<DateISO | null>((min, i) => (i.since && i.since < today && (!min || i.since < min) ? i.since : min), null);
  const since = first && maxDate(first, monthStart(addMonthsToMonth(thisMonth, -11)));
  const months = since ? monthRange(monthOf(since), thisMonth) : [];
  const start = (m: MonthISO) => (since && m === monthOf(since) ? since : monthStart(m));
  const returns = months.map((m) => monthReturn(investments, m, rates, today, start(m)));
  const idx = months.map((m) => rateFor(rates, m, today, start(m)));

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
    returnYear, ipcaYear, since,
    span: !since ? '' : months.length === 12 && dayOf(since) === 1 ? 'em 12 meses' : dayOf(since) === 1 && months.length > 1 ? `em ${months.length} meses` : `desde ${formatDateAt(since, 'curta', today)}`,
    unknown: investments.filter((i) => !i.since && i.currentValue > 0 && !yieldOf(i)).map((i) => i.name),
    cdiYear: compound(idx.map((r) => r.cdi)),
    realReturnYear: realReturn(returnYear, ipcaYear),
    byClass: group((x) => x.assetClass).map(({ k, total, share }) => ({ assetClass: k, label: ASSET_CLASS_LABELS[k], total, share })),
    byInstitution: group((x) => x.institutionId).map(({ k, total, share }) => ({ institution: institutionById(k), total, share })),
    growth: growthSplit(investments, months),
    benchmark,
  };
}
