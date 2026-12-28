import type {
  Cents, CategoryKind, CategoryTotal, DailyPoint, DateISO, FinanceData, ID, MonthISO, MonthlyFlow, Period, PeriodKey,
  Transaction,
} from '../types';
import { CATEGORIES, categoryById, INVESTMENT_CATEGORY } from './categories';
import {
  addDays, addMonths, addMonthsToMonth, dayOf, diffDays, lastMonths, minDate, monthEnd, monthOf, monthStart,
  toDayNumber, fromDayNumber,
} from './dates';

/**
 * REGRAS CONTRA CONTAGEM DUPLA — todo total do app passa por aqui.
 *  - Compra no cartão é despesa na data da compra (cada parcela, na sua data) e não debita a conta.
 *  - Pagar a fatura é transferência conta → cartão: debita a conta e não é despesa.
 *  - Transferência entre contas próprias não é receita nem despesa.
 *  - Categoria 'investimentos' (aporte ou resgate) move patrimônio: fora de renda e de consumo.
 *  - Receita lançada em categoria de despesa é estorno: abate a despesa, não aumenta a renda.
 */
export function incomeOf(t: Transaction): Cents {
  if (t.type !== 'receita' || t.categoryId === INVESTMENT_CATEGORY) return 0;
  return isRefund(t) ? 0 : t.amount;
}

export function expenseOf(t: Transaction): Cents {
  if (t.type === 'transferencia' || t.categoryId === INVESTMENT_CATEGORY) return 0;
  if (t.type === 'despesa') return t.amount;
  return isRefund(t) ? -t.amount : 0;
}

export const isRefund = (t: Transaction): boolean =>
  t.type === 'receita' && (t.cardId !== undefined || categoryById(t.categoryId).kind === 'despesa');

export const isInvoicePayment = (t: Transaction): boolean => t.type === 'transferencia' && t.cardId !== undefined;

/** Aporte líquido em investimentos visto pela conta (resgate é negativo). */
export function contributionOf(t: Transaction): Cents {
  if (t.categoryId !== INVESTMENT_CATEGORY || t.type === 'transferencia') return 0;
  return t.type === 'despesa' ? t.amount : -t.amount;
}

/** Efeito da transação em cada conta. Compras no cartão não tocam conta nenhuma. */
export function accountEffects(t: Transaction): [ID, Cents][] {
  if (t.type === 'transferencia') {
    const out: [ID, Cents][] = [];
    if (t.accountId) out.push([t.accountId, -t.amount]);
    if (t.toAccountId) out.push([t.toAccountId, t.amount]);
    return out;
  }
  if (t.cardId || !t.accountId) return [];
  return [[t.accountId, t.type === 'receita' ? t.amount : -t.amount]];
}

export function accountBalances(data: Pick<FinanceData, 'accounts' | 'transactions'>, at: DateISO): Record<ID, Cents> {
  const balances: Record<ID, Cents> = {};
  for (const a of data.accounts) balances[a.id] = a.openingBalance;
  for (const t of data.transactions) {
    if (t.date > at) continue;
    for (const [id, delta] of accountEffects(t)) if (id in balances) balances[id] += delta;
  }
  return balances;
}

/** Saldo disponível: somente contas ativas, sem investimentos nem limite de cartão. */
export function availableBalance(data: Pick<FinanceData, 'accounts' | 'transactions'>, at: DateISO): Cents {
  const balances = accountBalances(data, at);
  return data.accounts.reduce((total, a) => (a.archived ? total : total + balances[a.id]), 0);
}

export const inRange = (t: Transaction, from: DateISO, to: DateISO): boolean => t.date >= from && t.date <= to;

export function totals(transactions: readonly Transaction[], from: DateISO, to: DateISO) {
  let income = 0;
  let expense = 0;
  for (const t of transactions) {
    if (!inRange(t, from, to)) continue;
    income += incomeOf(t);
    expense += expenseOf(t);
  }
  return { income, expense };
}

/** (receita − consumo) / receita; null sem receita. */
export const savingsRate = (income: Cents, expense: Cents): number | null =>
  income > 0 ? (income - expense) / income : null;

/** Variação relativa; null quando a base é zero ou negativa (não comparável). */
export const change = (now: number, before: number): number | null => (before > 0 ? (now - before) / before : null);

/**
 * Períodos em meses começam no dia 1 e terminam hoje: 'mes' = mês atual até hoje,
 * '3m' = mês atual e os dois anteriores.
 */
export function makePeriod(key: PeriodKey, today: DateISO, custom?: { from: DateISO; to: DateISO }): Period {
  if (key === 'custom' && custom) {
    return custom.from <= custom.to ? { key, ...custom } : { key, from: custom.to, to: custom.from };
  }
  if (key === '7d') return { key, from: addDays(today, -6), to: today };
  const months = { mes: 1, '3m': 3, '6m': 6, '12m': 12, custom: 1 }[key];
  return { key, from: monthStart(addMonthsToMonth(monthOf(today), 1 - months)), to: today };
}

/** Período anterior equivalente: mesmos dias dos meses anteriores, ou a mesma quantidade de dias. */
export function previousPeriod(p: Period): { from: DateISO; to: DateISO } {
  if (dayOf(p.from) === 1 && p.key !== '7d') {
    const months = (Number(p.to.slice(0, 4)) - Number(p.from.slice(0, 4))) * 12
      + Number(p.to.slice(5, 7)) - Number(p.from.slice(5, 7)) + 1;
    const to = p.to === monthEnd(monthOf(p.to))
      ? monthEnd(addMonthsToMonth(monthOf(p.to), -months))
      : addMonths(p.to, -months);
    return { from: addMonths(p.from, -months), to };
  }
  const length = diffDays(p.from, p.to) + 1;
  return { from: addDays(p.from, -length), to: addDays(p.from, -1) };
}

/** Há registros cobrindo todo o intervalo? Evita comparar com um período anterior ao uso do app. */
export function hasHistorySince(transactions: readonly Transaction[], from: DateISO): boolean {
  return transactions.some((t) => t.date < addDays(from, 7));
}

export function monthlyFlow(transactions: readonly Transaction[], months: readonly MonthISO[], today: DateISO): MonthlyFlow[] {
  const map = new Map(months.map((m) => [m, { income: 0, expense: 0 }]));
  for (const t of transactions) {
    if (t.date > today) continue;
    const bucket = map.get(monthOf(t.date));
    if (!bucket) continue;
    bucket.income += incomeOf(t);
    bucket.expense += expenseOf(t);
  }
  return months.map((month) => {
    const { income, expense } = map.get(month)!;
    return { month, income, expense, net: income - expense, savingsRate: savingsRate(income, expense) };
  });
}

/** Total por categoria, já com estornos abatidos; ordenado do maior para o menor. */
export function categoryTotals(
  transactions: readonly Transaction[], from: DateISO, to: DateISO, kind: CategoryKind = 'despesa',
): CategoryTotal[] {
  const acc = new Map<string, { total: Cents; count: number }>();
  for (const t of transactions) {
    if (!inRange(t, from, to)) continue;
    const value = kind === 'despesa' ? expenseOf(t) : incomeOf(t);
    if (value === 0) continue;
    let id = categoryById(t.categoryId).id;
    if (kind === 'receita' && categoryById(id).kind !== 'receita') id = 'outras_receitas';
    const cur = acc.get(id) ?? { total: 0, count: 0 };
    acc.set(id, { total: cur.total + value, count: cur.count + 1 });
  }
  const rows = CATEGORIES.filter((c) => (acc.get(c.id)?.total ?? 0) > 0).map((category) => ({
    category, ...acc.get(category.id)!,
  }));
  const total = rows.reduce((s, r) => s + r.total, 0);
  return rows
    .map((r) => ({ ...r, share: total > 0 ? r.total / total : 0 }))
    .sort((a, b) => b.total - a.total);
}

export function dailySpending(transactions: readonly Transaction[], from: DateISO, to: DateISO): DailyPoint[] {
  const start = toDayNumber(from);
  const length = Math.min(Math.max(0, toDayNumber(to) - start + 1), 3700);
  const values = new Array<number>(length).fill(0);
  for (const t of transactions) {
    const i = toDayNumber(t.date) - start;
    if (i >= 0 && i < length) values[i] += expenseOf(t);
  }
  return values.map((value, i) => ({ date: fromDayNumber(start + i), value }));
}

/** Meses completos com registros, do mais antigo ao mais novo, sem o mês corrente. */
export function fullMonthsWithData(transactions: readonly Transaction[], today: DateISO, max: number): MonthISO[] {
  let first = '9999-99';
  for (const t of transactions) if (t.date.slice(0, 7) < first) first = monthOf(t.date);
  return lastMonths(addMonthsToMonth(monthOf(today), -1), max).filter((m) => m >= first);
}

/** Médias mensais dos últimos meses completos; sem histórico, usa o mês corrente. null se não há dado. */
export function monthlyAverages(transactions: readonly Transaction[], today: DateISO, max = 6) {
  const months = fullMonthsWithData(transactions, today, max);
  if (months.length > 0) {
    const flow = monthlyFlow(transactions, months, today);
    return {
      income: Math.round(flow.reduce((s, f) => s + f.income, 0) / flow.length),
      expense: Math.round(flow.reduce((s, f) => s + f.expense, 0) / flow.length),
      months: flow.length,
    };
  }
  const { income, expense } = totals(transactions, monthStart(monthOf(today)), today);
  return { income, expense, months: 0 };
}

/** Último dia analisável do mês: hoje, se for o mês corrente. */
export const monthCutoff = (month: MonthISO, today: DateISO): DateISO => minDate(monthEnd(month), today);
