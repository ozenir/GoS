import type { Cents, DateISO, FinanceData, Goal, GoalPlace, GoalPlan, GoalProgress, GoalProjection, Investment, MarketRates, Transaction } from '../types';
import { addMonths, fullMonthsBetween, lastMonths, monthOf } from './dates';
import { annualToMonthly, roundCents } from './money';
import { expectedCdi, expectedInflation, savingsYear } from './rates';
import { OFFICIAL_RATES } from './rates-table';
import { incomeTaxByMonths, LETTER_TAX_FROM, SAVINGS_SELIC, SAVINGS_SHARE, taxOfClass, TREASURY_FEE } from './tax';
import { liveInvestments, parseYield, yearlyRate } from './yield';

const HORIZON = 1200; // 100 anos

/** O que um CDB de 100% do CDI deve render por ano nos próximos `n` meses, já sem imposto. */
export function expectedNetYield(rates: MarketRates, today: DateISO, n: number): number {
  let cdi = 0;
  for (let m = 1; m <= n; m++) cdi += expectedCdi(rates, today, m) / n;
  return cdi * (1 - incomeTaxByMonths(n));
}
/** As hipóteses da meta: o que a pessoa escolheu e, no resto, o que o mercado espera, segundo o Banco Central. */
export function goalPlan(goal: Pick<Goal, 'kind' | 'plan' | 'deadline'>, today: DateISO, rates: MarketRates): GoalPlan {
  const n = Math.min(HORIZON, Math.max(1, fullMonthsBetween(today, goal.deadline)));
  const inflation = goal.plan?.inflation ?? expectedInflation(rates, today, n);
  return {
    // Sem lugar escolhido, rende como um CDB de 100% do CDI depois do imposto. O salário só repõe a inflação.
    yieldRate: Math.round(expectedNetYield(rates, today, n) * 400) / 400, raise: inflation, price: goal.kind === 'veiculo' ? 'desvaloriza' : 'inflacao', depreciation: 0.1,
    ...Object.fromEntries(Object.entries(goal.plan ?? {}).filter(([, v]) => v !== undefined)), inflation,
  };
}

/** Fator do preço depois de `m` meses: a inflação encarece, o uso e a idade barateiam. */
const priceFactor = (p: GoalPlan, m: number): number =>
  p.price === 'fixo' ? 1 : Math.pow((1 + p.inflation) * (p.price === 'desvaloriza' ? 1 - p.depreciation : 1), m / 12);
/** O aporte muda uma vez por ano, como o salário. */
const raiseFactor = (p: GoalPlan, m: number): number => Math.pow(1 + p.raise, Math.floor(Math.max(0, m - 1) / 12));

const CDI_PATH = 24;
/** Só há imposto a calcular quando a taxa é conhecida. */
const taxRates = (p: GoalPlan) => (p.place && parseYield(p.place.rateLabel, p.place.assetClass) ? taxOfClass(p.place.assetClass) : null);

/** Quanto o dinheiro cresce no mês `m`, com o CDI indo para onde o mercado espera ou para onde a pessoa disse. */
function growth(p: GoalPlan, rates: MarketRates, today: DateISO): (m: number) => number {
  const y = p.place ? parseYield(p.place.rateLabel, p.place.assetClass) : null;
  if (!y) { const r = 1 + annualToMonthly(p.yieldRate); return () => r; }
  const fee = p.place!.assetClass === 'tesouro' ? 1 - TREASURY_FEE : 1;
  const long = p.cdiLong;
  const cdiAt = (m: number) => (long === undefined ? expectedCdi(rates, today, m) : long + (rates.cdiYear - long) * Math.max(0, 1 - m / CDI_PATH));
  const savings = savingsYear(rates);
  const year = (cdi: number): number => {
    if (y.index === 'ipca') return (1 + p.inflation) * (1 + y.spread);
    if (y.index === 'poupanca') return 1 + (cdi > SAVINGS_SELIC ? savings : Math.min(savings, SAVINGS_SHARE * cdi));
    return yearlyRate(y, { ...rates, cdiYear: cdi }) + 1;
  };
  const known = new Map<number, number>();
  return (m) => {
    // O Focus vai até quatro ou cinco anos à frente; dali em diante a taxa é a mesma.
    const k = Math.min(m, 73);
    if (!known.has(k)) known.set(k, Math.pow(year(cdiAt(k - 0.5)) * fee, 1 / 12));
    return known.get(k)!;
  };
}
/** Para onde o CDI vai em dois anos, na conta desta meta. */
export const longCdi = (p: Pick<GoalPlan, 'cdiLong'>, rates: MarketRates, today: DateISO): number => p.cdiLong ?? expectedCdi(rates, today, CDI_PATH);

interface Start { saved: number; /** Quanto de `saved` foi aplicado, e há quantos meses. */ cost: number; age: number; monthly: number; /** Novo aporte depois do mês `m`. */ later?: { m: number; monthly: number } }
/** Anda mês a mês. `visit` recebe o valor bruto e o líquido de imposto, e para o passeio ao devolver verdadeiro. */
function walk(p: GoalPlan, grow: (m: number) => number, o: Start, n: number, visit: (m: number, gross: number, net: number, paid: number) => boolean | void): void {
  const taxed = taxRates(p);
  // Aportes com menos de dois anos ainda mudam de alíquota; os outros andam juntos.
  const old = { value: 0, cost: 0 };
  let young = [{ value: o.saved, cost: Math.min(o.cost, o.saved), born: -o.age }];
  let paid = 0;
  for (let m = 0; m <= n; m++) {
    if (m > 0) {
      const g = grow(m);
      old.value *= g;
      for (const l of young) l.value *= g;
      const add = (o.later && m > o.later.m ? o.later.monthly : o.monthly) * raiseFactor(p, m);
      paid += add;
      if (taxed) young.push({ value: add, cost: add, born: m });
      else { old.value += add; old.cost += add; }
    }
    if (!taxed || m - young[0]?.born >= 24) young = young.filter((l) => { if (taxed && m - l.born < 24) return true; old.value += l.value; old.cost += l.cost; return false; });
    let gross = old.value;
    let tax = taxed ? Math.max(0, old.value - old.cost) * taxed(24) : 0;
    for (const l of young) { gross += l.value; if (taxed) tax += Math.max(0, l.value - l.cost) * taxed(m - l.born); }
    if (visit(m, gross, gross - tax, paid)) return;
  }
}
const endOf = (p: GoalPlan, grow: (m: number) => number, o: Start, n: number): number => { let v = 0; walk(p, grow, o, n, (_m, _g, net) => { v = net; }); return v; };

function project(goal: Goal, plan: GoalPlan, grow: (m: number) => number, from: Start, n: number): GoalProjection {
  const series: GoalProjection['series'] = [];
  let tax = 0;
  let contributions = 0;
  walk(plan, grow, from, n, (m, gross, net, paid) => {
    series.push({ month: m, cost: m ? roundCents(goal.target * priceFactor(plan, m)) : goal.target, balance: m ? roundCents(net) : goal.saved });
    tax = m ? roundCents(gross - net) : 0;
    contributions = paid;
  });
  const end = series[n];
  const inflated = plan.price === 'fixo' ? goal.target : roundCents(goal.target * Math.pow(1 + plan.inflation, n / 12));
  const paid = roundCents(contributions);
  const buyingPower = Math.pow(1 + plan.inflation, -n / 12);
  const span = Math.max(1, n);
  const netRate = Math.pow(endOf(plan, grow, { saved: 1, cost: 1, age: 0, monthly: 0 }, span), 12 / span) - 1;
  return {
    plan, series, tax, netRate, realRate: (1 + netRate) / (1 + plan.inflation) - 1,
    priced: !!plan.place && parseYield(plan.place.rateLabel, plan.place.assetClass) !== null,
    cost: end.cost, inflation: inflated - goal.target, depreciation: end.cost - inflated,
    balance: end.balance, contributions: paid, earnings: end.balance + tax - goal.saved - paid,
    gap: end.balance - end.cost, balanceToday: roundCents(end.balance * buyingPower), buyingPower,
    lastMonthly: roundCents((from.later && n > from.later.m ? from.later.monthly : goal.monthlyContribution) * raiseFactor(plan, n)),
  };
}

/** Aporte inicial que alcança o preço em `n` meses. */
function required(goal: Goal, plan: GoalPlan, grow: (m: number) => number, from: Start, n: number): Cents {
  if (n === 0) return Math.max(0, goal.target - goal.saved);
  const missing = goal.target * priceFactor(plan, n) - endOf(plan, grow, { ...from, monthly: 0, later: undefined }, n);
  return Math.max(0, Math.ceil(missing / endOf(plan, grow, { saved: 0, cost: 0, age: 0, monthly: 1 }, n) - 1e-6));
}

/** Primeiro mês em que o dinheiro cobre o preço daquele mês. */
function reach(goal: Goal, plan: GoalPlan, grow: (m: number) => number, from: Start): number | null {
  let at: number | null = null;
  walk(plan, grow, from, HORIZON, (m, _gross, net) => {
    if (roundCents(net) < roundCents(goal.target * priceFactor(plan, m))) return false;
    at = m;
    return true;
  });
  return at;
}

type Market = Pick<FinanceData, 'investments' | 'rates'>;
const placeOf = (i: Pick<Investment, 'assetClass' | 'rateLabel' | 'institutionId'>): GoalPlace => ({ assetClass: i.assetClass, institutionId: i.institutionId, ...(i.rateLabel ? { rateLabel: i.rateLabel } : {}) });

/** Quando chega a data do próximo aporte, ele passa a ser o aporte. */
export const currentGoal = (g: Goal, today: DateISO): Goal => (g.later && g.later.from <= today ? { ...g, monthlyContribution: g.later.monthly, later: undefined } : g);

/** A meta com o valor de hoje do investimento que a guarda. */
export function liveGoal(raw: Goal, today: DateISO, data?: Market): { goal: Goal; plan: GoalPlan; investment: Investment | null } {
  const goal = currentGoal(raw, today);
  const plan = goalPlan(goal, today, data?.rates ?? OFFICIAL_RATES);
  const investment = (goal.investmentId && data && liveInvestments(data.investments, data.rates, today).find((i) => i.id === goal.investmentId)) || null;
  return investment ? { goal: { ...goal, saved: Math.max(0, investment.currentValue) }, plan: { ...plan, place: placeOf(investment) }, investment } : { goal, plan, investment };
}

export function goalProgress(raw: Goal, today: DateISO, data?: Market): GoalProgress {
  const { goal, plan, investment } = liveGoal(raw, today, data);
  const grow = growth(plan, data?.rates ?? OFFICIAL_RATES, today);
  // O que uma LCI antiga já rendeu é isento.
  const taxedGain = investment && !(investment.assetClass === 'lci_lca' && investment.startDate < LETTER_TAX_FROM);
  const from: Start = { saved: goal.saved, monthly: goal.monthlyContribution, cost: taxedGain ? investment.invested : goal.saved, age: investment ? Math.max(0, fullMonthsBetween(investment.startDate, today)) : 0,
    ...(goal.later ? { later: { m: fullMonthsBetween(today, goal.later.from), monthly: goal.later.monthly } } : {}),
  };
  const done = goal.saved >= goal.target;
  const monthsLeft = Math.min(HORIZON, Math.max(0, fullMonthsBetween(today, goal.deadline)));
  const n = done ? 0 : reach(goal, plan, grow, from);
  const projectedDate = n === null ? null : addMonths(today, n);
  return {
    goal, investment, monthsLeft, projectedDate,
    pct: goal.target > 0 ? Math.min(1, Math.max(0, goal.saved / goal.target)) : 1,
    requiredMonthly: done ? 0 : required(goal, plan, grow, from, monthsLeft),
    onTrack: done || (projectedDate !== null && projectedDate <= goal.deadline),
    projection: project(goal, plan, grow, from, monthsLeft),
  };
}

/** Aplicações comuns, com taxas de exemplo que a pessoa troca pela do banco dela. */
export const GOAL_PLACES: readonly GoalPlace[] = [
  { assetClass: 'cdb', rateLabel: '100% do CDI' }, { assetClass: 'lci_lca', rateLabel: '90% do CDI' }, { assetClass: 'tesouro', rateLabel: 'Selic' },
  { assetClass: 'tesouro', rateLabel: 'IPCA + 6%' }, { assetClass: 'tesouro', rateLabel: '12% ao ano' }, { assetClass: 'poupanca' },
];
/** A mesma meta em cada lugar, do que mais junta até o prazo para o que menos junta. */
export function comparePlaces(goal: Goal, today: DateISO, data: Market, places: readonly GoalPlace[] = GOAL_PLACES): { place: GoalPlace; progress: GoalProgress }[] {
  const now = liveGoal(goal, today, data);
  const free = { ...now.goal, investmentId: undefined };
  return places.map((place) => ({ place, progress: goalProgress({ ...free, plan: { ...now.plan, place } }, today, data) }))
    .sort((a, b) => b.progress.projection.balance - a.progress.projection.balance);
}

/** Salário de um mês comum: a mediana dos últimos seis meses com salário deixa 13º e férias de fora. */
export function monthlySalary(transactions: readonly Transaction[], today: DateISO): Cents | null {
  const months = new Map(lastMonths(monthOf(today), 7).map((m) => [m, 0]));
  for (const t of transactions) {
    if (t.type !== 'receita' || t.categoryId !== 'salario' || t.date > today) continue;
    const m = monthOf(t.date);
    if (months.has(m)) months.set(m, months.get(m)! + t.amount);
  }
  const paid = [...months.values()].filter((v) => v > 0).sort((a, b) => a - b);
  return paid.length ? paid[Math.floor((paid.length - 1) / 2)] : null;
}
