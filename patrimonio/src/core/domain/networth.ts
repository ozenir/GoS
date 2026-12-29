import type { Cents, DashboardSummary, DateISO, FinanceData, NetWorthSnapshot, Period } from '../types';
import { totalCardDebt } from './cards';
import { addMonthsToMonth, diffMonthsOfMonth, lastMonths, monthEnd, monthOf, monthRange } from './dates';
import {
  accountBalances, availableBalance, change, hasHistorySince, inRange, incomeOf, previousPeriod, savingsRate, totals,
} from './ledger';
import { investmentValueAt } from './portfolio';
import { liveInvestments } from './yield';

/** Patrimônio = contas + investimentos + bens − dívidas − cartão em aberto (com parcelas futuras). */
export function netWorthParts(data: FinanceData, at: DateISO, today: DateISO = at) {
  const balances = accountBalances(data, at);
  let cash = 0;
  let overdraft = 0;
  for (const a of data.accounts) {
    if (a.archived) continue;
    if (balances[a.id] >= 0) cash += balances[a.id];
    else overdraft -= balances[a.id];
  }
  const invested = liveInvestments(data.investments, data.rates, today).reduce((s, i) => s + investmentValueAt(i, monthOf(at), today), 0);
  const card = totalCardDebt(data, at);
  return {
    cash, overdraft, invested,
    physical: data.assets.reduce((s, a) => s + a.value, 0),
    cardDebt: Math.max(0, card),
    cardCredit: Math.max(0, -card),
    debts: data.debts.reduce((s, d) => s + d.balance, 0),
  };
}

export function netWorthAt(data: FinanceData, at: DateISO, today: DateISO = at): NetWorthSnapshot {
  const p = netWorthParts(data, at, today);
  const assets = p.cash + p.invested + p.physical + p.cardCredit;
  const liabilities = p.overdraft + p.cardDebt + p.debts;
  return { month: monthOf(at), assets, liabilities, net: assets - liabilities, invested: p.invested };
}

export function netWorthBreakdown(data: FinanceData, today: DateISO) {
  const p = netWorthParts(data, today);
  const rows = (items: [string, Cents][]) => items.filter(([, v]) => v > 0).map(([label, value]) => ({ label, value }));
  const kind = (k: 'imovel' | 'veiculo' | 'outro') => data.assets.filter((a) => a.kind === k).reduce((s, a) => s + a.value, 0);
  const debt = (k: string[]) => data.debts.filter((d) => k.includes(d.kind)).reduce((s, d) => s + d.balance, 0);
  return {
    assets: rows([
      ['Contas', p.cash], ['Investimentos', p.invested], ['Imóveis', kind('imovel')], ['Veículos', kind('veiculo')],
      ['Outros bens', kind('outro')], ['Crédito no cartão', p.cardCredit],
    ]),
    liabilities: rows([
      ['Cartões de crédito', p.cardDebt], ['Financiamentos', debt(['financiamento'])],
      ['Empréstimos', debt(['emprestimo', 'consignado'])], ['Outras dívidas', debt(['outro'])], ['Saldo negativo em conta', p.overdraft],
    ]),
    net: netWorthAt(data, today).net,
  };
}

export function netWorthHistory(data: FinanceData, months: number, today: DateISO): NetWorthSnapshot[] {
  const now = monthOf(today);
  const wanted = new Set(lastMonths(now, months));
  return [
    ...data.netWorthHistory.filter((s) => s.month < now && wanted.has(s.month)).sort((a, b) => (a.month < b.month ? -1 : 1)),
    netWorthAt(data, today),
  ];
}

/**
 * Fecha os meses que viraram desde a última abertura do app e registra o corrente como provisório.
 * Devolve a mesma referência quando nada muda.
 */
export function rollSnapshots(data: FinanceData, today: DateISO): NetWorthSnapshot[] {
  const now = monthOf(today);
  const last = data.netWorthHistory.reduce<string | null>((m, s) => (!m || s.month > m ? s.month : m), null);
  if (last !== null && last >= now) return data.netWorthHistory;
  const empty = !data.accounts.length && !data.investments.length && !data.assets.length && !data.debts.length && !data.cards.length;
  if (last === null && empty) return data.netWorthHistory;
  const start = last === null || diffMonthsOfMonth(last, now) > 120 ? now : last;
  const closed = monthRange(start, addMonthsToMonth(now, -1)).map((m) => netWorthAt(data, monthEnd(m), today));
  return [...data.netWorthHistory.filter((s) => s.month < start), ...closed, netWorthAt(data, today)];
}

export function dashboard(data: FinanceData, period: Period, today: DateISO): DashboardSummary {
  const { income, expense } = totals(data.transactions, period.from, period.to);
  const prev = previousPeriod(period);
  const comparable = hasHistorySince(data.transactions, prev.from);
  const before = totals(data.transactions, prev.from, prev.to);
  const now = netWorthAt(data, today);
  const baseMonth = addMonthsToMonth(monthOf(period.from), -1);
  const base = period.key === '7d' ? undefined : data.netWorthHistory.find((s) => s.month === baseMonth);
  // Em 7 dias não há como fatiar o rendimento mensal dos ativos: vale só o que caiu em conta.
  const investmentIncome = period.key === '7d'
    ? data.transactions.filter((t) => t.categoryId === 'rendimentos' && inRange(t, period.from, period.to)).reduce((s, t) => s + incomeOf(t), 0)
    : liveInvestments(data.investments, data.rates, today).reduce((s, inv) => s + inv.history
      .filter((h) => h.month >= monthOf(period.from) && h.month <= monthOf(period.to))
      .reduce((x, h) => x + h.income, 0), 0);
  return {
    netWorth: now.net,
    available: availableBalance(data, today),
    income, expense,
    savingsRate: savingsRate(income, expense),
    invested: now.invested,
    debts: now.liabilities,
    investmentIncome,
    expenseChange: comparable ? change(expense, before.expense) : null,
    incomeChange: comparable ? change(income, before.income) : null,
    netWorthChange: base && base.net > 0 ? (now.net - base.net) / base.net : null,
  };
}
