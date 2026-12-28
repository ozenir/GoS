import type { Cents } from '../types';
import { annualToMonthly, roundCents } from './money';

/**
 * Simuladores. Dinheiro em centavos, taxas em fração. `annualRate` é efetiva ao ano; `monthlyRate`, ao mês.
 * Aportes entram no fim de cada mês. `null` em prazo significa que o objetivo não é alcançado.
 */

const HORIZON = 1200; // 100 anos

const months = (n: number) => (Number.isFinite(n) ? Math.min(HORIZON, Math.max(0, Math.round(n))) : 0);
const cents = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0);
const rate = (n: number) => (Number.isFinite(n) ? Math.max(-0.99, n) : 0);

export interface GrowthPoint { month: number; invested: Cents; total: Cents }
export interface CompoundInput { principal: Cents; monthly?: Cents; annualRate: number; months: number }
export interface CompoundResult { final: Cents; invested: Cents; interest: Cents; series: GrowthPoint[] }

export function compoundInterest(input: CompoundInput): CompoundResult {
  const r = annualToMonthly(rate(input.annualRate));
  const monthly = cents(input.monthly ?? 0);
  let total = cents(input.principal);
  let invested = total;
  const series: GrowthPoint[] = [{ month: 0, invested, total }];
  for (let m = 1; m <= months(input.months); m++) {
    total = total * (1 + r) + monthly;
    invested += monthly;
    series.push({ month: m, invested, total: roundCents(total) });
  }
  const final = roundCents(total);
  return { final, invested, interest: final - invested, series };
}

/** Meses até `target`; null se não chega em 100 anos. */
export function monthsToReach(target: Cents, current: Cents, monthly: Cents, monthlyRate: number): number | null {
  let total = current;
  for (let m = 0; m <= HORIZON; m++) {
    if (roundCents(total) >= target) return m;
    const next = total * (1 + monthlyRate) + monthly;
    if (next <= total) return null;
    total = next;
  }
  return null;
}

export interface EmergencyFundInput { monthlyExpense: Cents; months: number; current?: Cents; monthly?: Cents; annualRate?: number }
export interface EmergencyFundResult { target: Cents; missing: Cents; coverageMonths: number; pct: number; monthsToReach: number | null }

export function emergencyFund(input: EmergencyFundInput): EmergencyFundResult {
  const expense = cents(input.monthlyExpense);
  const current = cents(input.current ?? 0);
  const target = roundCents(expense * months(input.months));
  return {
    target,
    missing: Math.max(0, target - current),
    coverageMonths: expense > 0 ? current / expense : 0,
    pct: target > 0 ? Math.min(1, current / target) : 1,
    monthsToReach: monthsToReach(target, current, cents(input.monthly ?? 0), annualToMonthly(rate(input.annualRate ?? 0))),
  };
}

export interface FinancialIndependenceInput {
  monthlyExpense: Cents; current: Cents; monthly: Cents;
  /** Rentabilidade REAL (acima da inflação), para o resultado sair em dinheiro de hoje. */
  annualRealRate: number;
  /** Retirada anual sustentável; padrão 4%. */
  withdrawalRate?: number;
}
export interface FinancialIndependenceResult {
  target: Cents; pct: number; months: number | null; years: number | null;
  /** Renda mensal que o patrimônio atual já sustentaria. */
  currentMonthlyIncome: Cents; series: GrowthPoint[];
}

export function financialIndependence(input: FinancialIndependenceInput): FinancialIndependenceResult {
  const w = input.withdrawalRate !== undefined && input.withdrawalRate > 0 ? input.withdrawalRate : 0.04;
  const target = roundCents((cents(input.monthlyExpense) * 12) / w);
  const current = cents(input.current);
  const n = monthsToReach(target, current, cents(input.monthly), annualToMonthly(rate(input.annualRealRate)));
  return {
    target,
    pct: target > 0 ? Math.min(1, current / target) : 1,
    months: n,
    years: n === null ? null : n / 12,
    currentMonthlyIncome: roundCents((current * w) / 12),
    series: compoundInterest({ principal: current, monthly: input.monthly, annualRate: input.annualRealRate, months: n ?? 360 }).series,
  };
}

export interface LoanInput { principal: Cents; monthlyRate: number; months: number }
export interface LoanRow { number: number; payment: Cents; interest: Cents; amortization: Cents; balance: Cents }
export interface LoanResult { firstPayment: Cents; lastPayment: Cents; totalPaid: Cents; totalInterest: Cents; schedule: LoanRow[] }

function loanSchedule(input: LoanInput, system: 'price' | 'sac'): LoanResult {
  const n = months(input.months);
  const principal = roundCents(cents(input.principal));
  const r = Math.max(0, rate(input.monthlyRate));
  const schedule: LoanRow[] = [];
  let balance = principal;
  const fixed = n === 0 ? 0 : r === 0 ? roundCents(principal / n) : roundCents((principal * r) / (1 - Math.pow(1 + r, -n)));
  for (let number = 1; number <= n; number++) {
    const interest = roundCents(balance * r);
    // A última parcela absorve os arredondamentos para o saldo terminar em zero.
    const amortization = number === n ? balance
      : Math.min(balance, Math.max(0, system === 'price' ? fixed - interest : roundCents(principal / n)));
    balance -= amortization;
    schedule.push({ number, payment: amortization + interest, interest, amortization, balance });
  }
  const totalPaid = schedule.reduce((s, x) => s + x.payment, 0);
  return {
    firstPayment: schedule[0]?.payment ?? 0,
    lastPayment: schedule[schedule.length - 1]?.payment ?? 0,
    totalPaid, totalInterest: n === 0 ? 0 : totalPaid - principal, schedule,
  };
}

/** Compara os dois sistemas para o mesmo empréstimo. */
export function loan(input: LoanInput): { price: LoanResult; sac: LoanResult } {
  return { price: loanSchedule(input, 'price'), sac: loanSchedule(input, 'sac') };
}

export interface InflationInput { amount: Cents; annualRate: number; years: number }
export interface InflationResult {
  /** Quanto custará no futuro o que hoje custa `amount`. */
  futureCost: Cents;
  /** Quanto `amount` guardado sem render valerá, em dinheiro de hoje. */
  purchasingPower: Cents;
  loss: Cents; series: { year: number; futureCost: Cents; purchasingPower: Cents }[];
}

export function inflation(input: InflationInput): InflationResult {
  const amount = cents(input.amount);
  const r = rate(input.annualRate);
  const at = (year: number) => ({
    year, futureCost: roundCents(amount * Math.pow(1 + r, year)), purchasingPower: roundCents(amount / Math.pow(1 + r, year)),
  });
  const years = Math.min(100, Math.max(0, Number.isFinite(input.years) ? input.years : 0));
  const series = Array.from({ length: Math.floor(years) + 1 }, (_, y) => at(y));
  const end = at(years);
  return { futureCost: end.futureCost, purchasingPower: end.purchasingPower, loss: amount - end.purchasingPower, series };
}

export interface PassiveIncomeInput { desiredMonthly: Cents; annualRate: number; current?: Cents; monthly?: Cents }
export interface PassiveIncomeResult { required: Cents | null; currentMonthly: Cents; months: number | null; pct: number }

/** Patrimônio que gera `desiredMonthly` sem consumir o principal; null com taxa zero (nunca gera renda). */
export function passiveIncome(input: PassiveIncomeInput): PassiveIncomeResult {
  const r = annualToMonthly(rate(input.annualRate));
  const current = cents(input.current ?? 0);
  if (r <= 0) return { required: null, currentMonthly: 0, months: null, pct: 0 };
  const required = roundCents(cents(input.desiredMonthly) / r);
  return {
    required,
    currentMonthly: roundCents(current * r),
    months: monthsToReach(required, current, cents(input.monthly ?? 0), r),
    pct: required > 0 ? Math.min(1, current / required) : 1,
  };
}

export interface PayoffDebt { name: string; balance: Cents; monthlyRate: number; minPayment: Cents }
export interface PayoffPlan {
  /** null quando os pagamentos não vencem os juros. */
  months: number | null;
  totalInterest: Cents | null;
  /** Ordem em que as dívidas são quitadas. */
  order: { name: string; month: number }[];
  series: { month: number; balance: Cents }[];
}
export interface PayoffInput { debts: PayoffDebt[]; extra?: Cents }

function payoff(input: PayoffInput, compare: (a: PayoffDebt, b: PayoffDebt) => number): PayoffPlan {
  const debts = input.debts
    .map((d) => ({ ...d, balance: roundCents(cents(d.balance)), minPayment: cents(d.minPayment), monthlyRate: Math.max(0, rate(d.monthlyRate)) }))
    .filter((d) => d.balance > 0);
  // A parcela das dívidas quitadas continua sendo paga e reforça a próxima.
  const budget = debts.reduce((s, d) => s + d.minPayment, 0) + cents(input.extra ?? 0);
  const total = () => debts.reduce((s, d) => s + d.balance, 0);
  const start = total();
  const series = [{ month: 0, balance: start }];
  const order: PayoffPlan['order'] = [];
  let interest = 0;
  for (let month = 1; month <= HORIZON && total() > 0; month++) {
    let cash = budget;
    for (const d of debts) {
      if (d.balance <= 0) continue;
      const i = roundCents(d.balance * d.monthlyRate);
      interest += i;
      d.balance += i;
      const pay = Math.min(d.minPayment, d.balance, cash);
      d.balance -= pay;
      cash -= pay;
    }
    for (const d of debts.filter((x) => x.balance > 0).sort(compare)) {
      const pay = Math.min(cash, d.balance);
      d.balance -= pay;
      cash -= pay;
    }
    for (const d of debts) if (d.balance === 0 && !order.some((o) => o.name === d.name)) order.push({ name: d.name, month });
    series.push({ month, balance: total() });
    if (total() > start * 10) break;
  }
  const done = total() === 0;
  return { months: done ? series.length - 1 : null, totalInterest: done ? interest : null, order, series: done ? series : series.slice(0, 121) };
}

export interface PayoffResult { avalanche: PayoffPlan; snowball: PayoffPlan; /** juros economizados pela avalanche */ savings: Cents | null }

export function payoffStrategies(input: PayoffInput): PayoffResult {
  const avalanche = payoff(input, (a, b) => b.monthlyRate - a.monthlyRate || a.balance - b.balance);
  const snowball = payoff(input, (a, b) => a.balance - b.balance || b.monthlyRate - a.monthlyRate);
  const savings = avalanche.totalInterest !== null && snowball.totalInterest !== null ? snowball.totalInterest - avalanche.totalInterest : null;
  return { avalanche, snowball, savings };
}

export interface ScenariosInput {
  principal: Cents; monthly: Cents; months: number;
  /** Taxas nominais ao ano. */
  rates?: { pessimista: number; base: number; otimista: number };
  annualInflation?: number;
}
export interface ScenarioResult extends CompoundResult { key: 'pessimista' | 'base' | 'otimista'; label: string; annualRate: number; /** valor final em dinheiro de hoje */ realFinal: Cents }

export function scenarios(input: ScenariosInput): ScenarioResult[] {
  const rates = input.rates ?? { pessimista: 0.06, base: 0.1, otimista: 0.13 };
  const inf = rate(input.annualInflation ?? 0.045);
  return ([['pessimista', 'Conservador'], ['base', 'Moderado'], ['otimista', 'Otimista']] as const).map(([key, label]) => {
    const res = compoundInterest({ principal: input.principal, monthly: input.monthly, months: input.months, annualRate: rates[key] });
    return { key, label, annualRate: rates[key], ...res, realFinal: roundCents(res.final / Math.pow(1 + inf, months(input.months) / 12)) };
  });
}
