import type { DateISO, FinanceData, MonthISO, MonthlyReport } from '../types';
import { categoryById } from './categories';
import { budgetSummary } from './budget';
import { addMonths, addMonthsToMonth, monthEnd, monthOf, monthStart } from './dates';
import { goalProgress } from './goals';
import { findSubscriptions } from './insights';
import { categoryTotals, change, hasHistorySince, monthCutoff, savingsRate, totals } from './ledger';
import { formatMoney, formatPct } from './money';
import { netWorthAt } from './networth';
import { monthReturn } from './portfolio';

/** Mês corrente é comparado com os mesmos dias do mês anterior. */
export function monthlyReport(data: FinanceData, month: MonthISO, today: DateISO): MonthlyReport {
  const from = monthStart(month);
  const to = monthCutoff(month, today);
  const prevMonth = addMonthsToMonth(month, -1);
  const prevTo = to === monthEnd(month) ? monthEnd(prevMonth) : addMonths(to < from ? from : to, -1);
  const { income, expense } = totals(data.transactions, from, to);
  const before = totals(data.transactions, monthStart(prevMonth), prevTo);
  const comparable = hasHistorySince(data.transactions, monthStart(prevMonth));

  const now = categoryTotals(data.transactions, from, to);
  const past = new Map(categoryTotals(data.transactions, monthStart(prevMonth), prevTo).map((c) => [c.category.id, c.total]));
  const rising = comparable ? now
    .map((c) => {
      const base = past.get(c.category.id) ?? 0;
      return { category: categoryById(c.category.id), change: c.total - base, pct: change(c.total, base) };
    })
    .filter((c) => c.change >= 2_000 && (c.pct === null || c.pct >= 0.05))
    .sort((a, b) => b.change - a.change).slice(0, 4) : [];

  const snap = (m: MonthISO) => (m === monthOf(today) ? netWorthAt(data, today) : data.netWorthHistory.find((s) => s.month === m));
  const end = snap(month);
  const start = snap(prevMonth);
  const rate = savingsRate(income, expense);

  const recommendations: string[] = [];
  const add = (text: string) => { if (recommendations.length < 4) recommendations.push(text); };
  if (income > 0 && expense > income) add(`Você gastou ${formatMoney(expense - income)} além do que recebeu. Comece revendo ${now[0]?.category.name ?? 'as maiores despesas'}.`);
  const over = budgetSummary(data, month, today).lines.filter((l) => l.status === 'estourado').sort((a, b) => a.remaining - b.remaining)[0];
  if (over) add(`${over.category.name} passou ${formatMoney(-over.remaining)} do orçamento. Ajuste o limite ou segure os gastos dessa categoria.`);
  if (rate !== null && rate >= 0 && rate < 0.1) add(`Sua taxa de poupança foi de ${formatPct(rate, 0)}. Separar o aporte logo após o salário ajuda a chegar a 20%.`);
  if (rising[0]?.pct && rising[0].pct >= 0.2) add(`${rising[0].category.name} subiu ${formatPct(rising[0].pct, 0)} em relação ao mês anterior. Vale conferir o que mudou.`);
  const late = data.goals.map((g) => goalProgress(g, today, data)).find((g) => !g.onTrack);
  if (late) add(`Para cumprir a meta "${late.goal.name}" no prazo, aporte ${formatMoney(late.requiredMonthly)} por mês.`);
  const subs = findSubscriptions(data.transactions, today).reduce((s, x) => s + x.monthly, 0);
  if (income > 0 && subs > income * 0.03) add(`Suas assinaturas somam ${formatMoney(subs)} por mês. Cancele o que não usa.`);
  if (rate !== null && rate >= 0.2) add(`Você poupou ${formatPct(rate, 0)} da renda. Mantenha o ritmo e direcione o excedente às suas metas.`);

  return {
    month, income, expense, saved: income - expense, savingsRate: rate,
    netWorthChange: end && start ? end.net - start.net : null,
    risingCategories: rising, topCategories: now.slice(0, 5),
    portfolioReturn: monthReturn(data.investments, month, data.rates, today),
    vsPrevious: { income: comparable ? change(income, before.income) : null, expense: comparable ? change(expense, before.expense) : null },
    recommendations,
  };
}
