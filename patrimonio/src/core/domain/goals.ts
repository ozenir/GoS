import type { Cents, DateISO, Goal, GoalPlan, GoalProgress, GoalProjection, Transaction } from '../types';
import { addMonths, fullMonthsBetween, lastMonths, monthOf } from './dates';
import { annualToMonthly, roundCents } from './money';

const HORIZON = 1200; // 100 anos

/** Meta contínua de inflação no Brasil: 3% ao ano, com teto de tolerância de 4,5%. */
export const INFLATION_TARGET = 0.03;
export const INFLATION_CEILING = 0.045;

/** Hipóteses da meta. O padrão é prudente: inflação no teto, salário só repondo a inflação. */
export const goalPlan = (goal: Pick<Goal, 'kind' | 'plan'>): GoalPlan => goal.plan ?? {
  inflation: INFLATION_CEILING, yieldRate: 0.09, raise: INFLATION_CEILING,
  price: goal.kind === 'veiculo' ? 'desvaloriza' : 'inflacao', depreciation: 0.1,
};

/** Fator do preço depois de `m` meses: a inflação encarece, o uso e a idade barateiam. */
const priceFactor = (p: GoalPlan, m: number): number =>
  p.price === 'fixo' ? 1 : Math.pow((1 + p.inflation) * (p.price === 'desvaloriza' ? 1 - p.depreciation : 1), m / 12);
/** O aporte muda uma vez por ano, como o salário. */
const raiseFactor = (p: GoalPlan, m: number): number => Math.pow(1 + p.raise, Math.floor(Math.max(0, m - 1) / 12));

function project(goal: Goal, plan: GoalPlan, n: number): GoalProjection {
  const r = annualToMonthly(plan.yieldRate);
  let balance = goal.saved;
  let contributions = 0;
  const series = [{ month: 0, cost: goal.target, balance: goal.saved }];
  for (let m = 1; m <= n; m++) {
    const add = goal.monthlyContribution * raiseFactor(plan, m);
    balance = balance * (1 + r) + add;
    contributions += add;
    series.push({ month: m, cost: roundCents(goal.target * priceFactor(plan, m)), balance: roundCents(balance) });
  }
  const end = series[n];
  const inflated = plan.price === 'fixo' ? goal.target : roundCents(goal.target * Math.pow(1 + plan.inflation, n / 12));
  const paid = roundCents(contributions);
  const buyingPower = Math.pow(1 + plan.inflation, -n / 12);
  return {
    plan, series,
    cost: end.cost, inflation: inflated - goal.target, depreciation: end.cost - inflated,
    balance: end.balance, contributions: paid, earnings: end.balance - goal.saved - paid,
    gap: end.balance - end.cost, balanceToday: roundCents(end.balance * buyingPower), buyingPower,
    lastMonthly: roundCents(goal.monthlyContribution * raiseFactor(plan, n)),
  };
}

/** Aporte inicial que alcança o preço em `n` meses. */
function required(goal: Goal, plan: GoalPlan, n: number): Cents {
  if (n === 0) return Math.max(0, goal.target - goal.saved);
  const g = 1 + annualToMonthly(plan.yieldRate);
  let weight = 0;
  for (let m = 1; m <= n; m++) weight = weight * g + raiseFactor(plan, m);
  const missing = goal.target * priceFactor(plan, n) - goal.saved * Math.pow(g, n);
  return Math.max(0, Math.ceil(missing / weight - 1e-6));
}

/** Primeiro mês em que o dinheiro cobre o preço daquele mês. */
function reach(goal: Goal, plan: GoalPlan): number | null {
  const r = annualToMonthly(plan.yieldRate);
  let balance = goal.saved;
  for (let m = 0; m <= HORIZON; m++) {
    if (m > 0) balance = balance * (1 + r) + goal.monthlyContribution * raiseFactor(plan, m);
    if (roundCents(balance) >= roundCents(goal.target * priceFactor(plan, m))) return m;
  }
  return null;
}

export function goalProgress(goal: Goal, today: DateISO): GoalProgress {
  const plan = goalPlan(goal);
  const done = goal.saved >= goal.target;
  const monthsLeft = Math.min(HORIZON, Math.max(0, fullMonthsBetween(today, goal.deadline)));
  const n = done ? 0 : reach(goal, plan);
  const projectedDate = n === null ? null : addMonths(today, n);
  return {
    goal, monthsLeft, projectedDate,
    pct: goal.target > 0 ? Math.min(1, Math.max(0, goal.saved / goal.target)) : 1,
    requiredMonthly: done ? 0 : required(goal, plan, monthsLeft),
    onTrack: done || (projectedDate !== null && projectedDate <= goal.deadline),
    projection: project(goal, plan, monthsLeft),
  };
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
