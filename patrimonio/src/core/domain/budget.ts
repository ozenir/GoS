import type { BudgetLine, BudgetSummary, Cents, DateISO, FinanceData, MonthISO, Transaction } from '../types';
import { allCategories } from './categories';
import { merchantKey } from './categorize';
import { addDays, addMonthsToMonth, dayOf, diffMonthsOfMonth, monthEnd, monthLength, monthOf, monthStart } from './dates';
import { findRecurring, median } from './insights';
import { expenseOf, inRange, monthCutoff } from './ledger';
import { roundCents } from './money';

export const ATTENTION_PCT = 0.8;
/** Peso (em dias) do ritmo histórico, para que os primeiros dias do mês não distorçam a projeção. */
const PRIOR_DAYS = 7;

const isFixed = (t: Transaction, recurring: ReadonlySet<string>) =>
  t.installment !== undefined || t.recurrence !== 'nenhuma' || recurring.has(merchantKey(t));

/** Remove compras atípicas (> 5× a mediana) da estimativa de ritmo diário. */
function rhythm(values: readonly Cents[]): Cents {
  const cap = values.length >= 3 ? median(values) * 5 : Infinity;
  return values.reduce((s, v) => s + (v > cap ? 0 : v), 0);
}

/**
 * Projeção de fechamento do mês para uma categoria =
 *   já gasto + lançamentos futuros conhecidos + recorrentes que ainda não vieram + ritmo diário × dias restantes.
 * O ritmo usa só gastos variáveis frequentes: aluguel pago no dia 5 não é multiplicado por 30.
 */
export function projectCategory(
  transactions: readonly Transaction[], categoryId: string, month: MonthISO, today: DateISO,
  recurringKeys?: ReadonlyMap<string, Cents>,
): { spent: Cents; projected: Cents } {
  const cutoff = monthCutoff(month, today);
  const own = transactions.filter((t) => t.categoryId === categoryId && expenseOf(t) !== 0);
  const total = (list: Transaction[]) => list.reduce((s, t) => s + expenseOf(t), 0);
  const past = own.filter((t) => inRange(t, monthStart(month), cutoff));
  const spent = total(past);
  if (month < monthOf(today)) return { spent, projected: spent };

  const scheduled = own.filter((t) => t.date > cutoff && t.date >= monthStart(month) && t.date <= monthEnd(month));
  const recurring = recurringKeys ?? recurringAmounts(transactions, today);
  const names = new Set(recurring.keys());

  const seen = new Set([...past, ...scheduled].map(merchantKey));
  const previous = own.filter((t) => monthOf(t.date) === addMonthsToMonth(monthOf(today), -1));
  let pending = 0;
  for (const key of new Set(previous.map(merchantKey))) if (!seen.has(key)) pending += recurring.get(key) ?? 0;

  const committed = Math.max(0, spent) + total(scheduled) + pending;
  if (month > monthOf(today)) return { spent: 0, projected: committed };

  const variable = past.filter((t) => t.type === 'despesa' && !isFixed(t, names));
  const histStart = addMonthsToMonth(month, -3);
  const history = own.filter((t) => t.type === 'despesa' && monthOf(t.date) >= histStart && t.date < monthStart(month) && !isFixed(t, names));
  const first = history.reduce<MonthISO | null>((m, t) => (!m || monthOf(t.date) < m ? monthOf(t.date) : m), null);
  const histMonths = first ? diffMonthsOfMonth(first, month) : 0;
  const frequent = variable.length >= 3 || (histMonths > 0 && history.length / histMonths >= 4);
  if (!frequent) return { spent, projected: committed };

  const elapsed = dayOf(today);
  const now = rhythm(variable.map((t) => t.amount));
  const prior = histMonths > 0 ? rhythm(history.map((t) => t.amount)) / (histMonths * 30.4) : null;
  const daily = prior === null ? now / elapsed : (now + prior * PRIOR_DAYS) / (elapsed + PRIOR_DAYS);
  return { spent, projected: committed + roundCents(daily * (monthLength(month) - elapsed)) };
}

/** Estabelecimento → valor mensal esperado das cobranças ativas. */
export function recurringAmounts(transactions: readonly Transaction[], today: DateISO): Map<string, Cents> {
  return new Map(
    findRecurring(transactions, today)
      .filter((r) => !r.yearly && r.list[r.list.length - 1].date >= addDays(today, -45))
      .map((r) => [r.key, r.amount]),
  );
}

export function budgetSummary(data: Pick<FinanceData, 'budgets' | 'transactions'>, month: MonthISO, today: DateISO): BudgetSummary {
  const recurring = recurringAmounts(data.transactions, today);
  const lines: BudgetLine[] = [];
  for (const category of allCategories('despesa')) {
    const b = data.budgets.find((x) => x.categoryId === category.id);
    if (!b || b.amount <= 0) continue;
    const { spent, projected } = projectCategory(data.transactions, category.id, month, today, recurring);
    const usedPct = spent / b.amount;
    lines.push({
      category, budget: b.amount, spent, remaining: b.amount - spent, usedPct, projected,
      status: spent > b.amount ? 'estourado' : usedPct >= ATTENTION_PCT || projected > b.amount ? 'atencao' : 'ok',
    });
  }
  const add = (k: 'budget' | 'spent' | 'projected') => lines.reduce((s, l) => s + l[k], 0);
  return { month, lines, budget: add('budget'), spent: add('spent'), projected: add('projected') };
}
