import type {
  BudgetSummary, CalendarDay, CardSummary, Category, CategoryKind, CategoryTotal, Cents, DailyPoint, DashboardSummary, DateISO, FinanceData, GoalProgress, HealthScore,
  ID, InstallmentCommitment, Invoice, MonthISO, MonthlyFlow, MonthlyReport, NetWorthSnapshot, Period, PeriodKey, PortfolioSummary, SmartAlert, Transaction,
} from '../types';
import { smartAlerts } from '../domain/alerts';
import { budgetSummary } from '../domain/budget';
import { calendarMonth } from '../domain/calendar';
import { cardInvoices, cardSummary, commitments } from '../domain/cards';
import { lastMonths, monthOf } from '../domain/dates';
import { type AccountChoice, accountChoices, filterTransactions, type TransactionFilter } from '../domain/filter';
import { goalProgress, monthlySalary } from '../domain/goals';
import { healthScore } from '../domain/health';
import { findSubscriptions, type Subscription, type TransactionFlag, transactionFlags } from '../domain/insights';
import { accountBalances, categoryTotals, dailySpending, makePeriod, monthlyFlow } from '../domain/ledger';
import { dashboard, netWorthBreakdown, netWorthHistory } from '../domain/networth';
import { portfolioSummary } from '../domain/portfolio';
import { type LiveInvestment, liveInvestments } from '../domain/yield';
import { monthlyReport } from '../domain/report';
import { allCategories, categoryById } from '../domain/categories';
import { type CategoryMove, categoryMoves } from '../domain/categorize';
import { useToday } from './clock';
import { type FinanceStore, useFinance } from './finance';

const SLICES = [
  'accounts', 'cards', 'paidInvoices', 'transactions', 'categories', 'rules', 'budgets', 'goals', 'investments', 'assets', 'debts', 'scheduled', 'connections', 'netWorthHistory', 'rates',
] as const satisfies readonly (keyof FinanceData)[];

let snapshot: FinanceStore | null = null;
/** Mesma referência enquanto nenhuma fatia relevante mudar: trocar o tema não recalcula nada. */
function selectData(s: FinanceStore): FinanceData {
  if (!snapshot || SLICES.some((k) => snapshot![k] !== s[k])) snapshot = s;
  return snapshot;
}

const cache = new WeakMap<object, Map<string, unknown>>();
/**
 * Cache por estado: várias telas pedem o mesmo cálculo e ele roda uma vez só. Vive fora do React para que
 * o resultado tenha referência estável mesmo entre componentes; o estado antigo é coletado junto com o cache.
 */
function memo<T>(data: FinanceData, key: string, compute: () => T): T {
  let map = cache.get(data);
  if (!map) { map = new Map(); cache.set(data, map); }
  if (!map.has(key)) {
    if (map.size > 200) map.clear(); // busca digitada gera muitas chaves
    map.set(key, compute());
  }
  return map.get(key) as T;
}

function useDerived<T>(name: string, args: unknown[], compute: (data: FinanceData, today: DateISO) => T): T {
  const data = useFinance(selectData);
  const today = useToday();
  return memo(data, JSON.stringify([name, today, ...args]), () => compute(data, today));
}

const periods = new Map<string, Period>();
export function usePeriod(key: PeriodKey, custom?: { from: DateISO; to: DateISO }): Period {
  const today = useToday();
  const p = makePeriod(key, today, custom);
  const id = `${p.key}|${p.from}|${p.to}`;
  if (!periods.has(id)) periods.set(id, p);
  return periods.get(id)!;
}

export const useDashboard = (period: Period): DashboardSummary =>
  useDerived('dashboard', [period], (d, today) => dashboard(d, period, today));
export const useMonthlyFlow = (months: number): MonthlyFlow[] =>
  useDerived('flow', [months], (d, today) => monthlyFlow(d.transactions, lastMonths(monthOf(today), months), today));
/** Despesas não incluem aportes: a soma bate com `useDashboard().expense`. */
export const useCategoryTotals = (period: Period, kind: CategoryKind = 'despesa'): CategoryTotal[] =>
  useDerived('categories', [period, kind], (d) => categoryTotals(d.transactions, period.from, period.to, kind));
export const useDailySpending = (period: Period): DailyPoint[] =>
  useDerived('daily', [period], (d) => dailySpending(d.transactions, period.from, period.to));
export const useAccountBalances = (): Record<ID, Cents> => useDerived('balances', [], accountBalances);
export const useNetWorthHistory = (months: number): NetWorthSnapshot[] =>
  useDerived('history', [months], (d, today) => netWorthHistory(d, months, today));
export const useNetWorthBreakdown = () => useDerived('breakdown', [], netWorthBreakdown);
/** As do app e as criadas pela pessoa, na ordem de exibição. */
export const useCategories = (kind?: CategoryKind): readonly Category[] => useDerived('catalog', [kind], () => allCategories(kind));
/** Acompanha a mudança de nome ou de cor; `categoryById` sozinho, dentro de uma tela, não. */
export const useCategory = (id: string): Category => useCategories().find((c) => c.id === id) ?? categoryById(id);
/** Dia do lançamento mais antigo: antes dele não há período para mostrar. */
export const useFirstDate = (): DateISO => useDerived('first', [], (d, today) => d.transactions.reduce((m, t) => (t.date < m ? t.date : m), today));
export const useCategoryMoves = (): CategoryMove[] => useDerived('moves', [], categoryMoves);
export const useBudget = (month: MonthISO): BudgetSummary => useDerived('budget', [month], (d, today) => budgetSummary(d, month, today));
export const useGoals = (): GoalProgress[] => useDerived('goals', [], (d, today) => d.goals.map((g) => goalProgress(g, today, d)));
/** Salário de um mês comum; null se nenhum foi registrado. */
export const useMonthlySalary = (): Cents | null => useDerived('salary', [], (d, today) => monthlySalary(d.transactions, today));
export const useCards = (): CardSummary[] => useDerived('cards', [], (d, today) => d.cards.map((c) => cardSummary(d, c, today)));
/** Em ordem crescente de mês. */
export const useInvoices = (cardId: ID): Invoice[] => useDerived('invoices', [cardId], (d, today) => cardInvoices(d, cardId, today));
/** A partir do mês atual: parcelas de cartão e de dívidas. */
export const useCommitments = (months: number): InstallmentCommitment[] =>
  useDerived('commitments', [months], (d, today) => commitments(d, months, today));
export const usePortfolio = (): PortfolioSummary => useDerived('portfolio', [], (d, today) => portfolioSummary(d.investments, d.rates, today));
/** Com o valor de hoje: o que rende por taxa já vem calculado. */
export const useInvestments = (): readonly LiveInvestment[] => useDerived('investments', [], (d, today) => liveInvestments(d.investments, d.rates, today));
export const useCalendar = (month: MonthISO): CalendarDay[] => useDerived('calendar', [month], (d, today) => calendarMonth(d, month, today));
export const useAlerts = (): SmartAlert[] => useDerived('alerts', [], smartAlerts);
export const useHealthScore = (): HealthScore => useDerived('health', [], (d, today) => healthScore(d, today));
export const useMonthlyReport = (month: MonthISO): MonthlyReport => useDerived('report', [month], (d, today) => monthlyReport(d, month, today));
export const useTransactionFlags = (): Record<ID, TransactionFlag[]> => useDerived('flags', [], (d, today) => transactionFlags(d.transactions, today));
export const useSubscriptions = (): Subscription[] => useDerived('subscriptions', [], (d, today) => findSubscriptions(d.transactions, today));
/** As contas para escolher em um filtro, sem repetir a que foi excluída e criada de novo. */
export const useAccountChoices = (): AccountChoice[] => useDerived('accountChoices', [], (d) => accountChoices(d.accounts, d.transactions));
/** Mais recentes primeiro. Sem `period`, lançamentos futuros não aparecem. */
export function useTransactions(filter: TransactionFilter = {}): Transaction[] {
  const flags = useTransactionFlags();
  return useDerived('transactions', [filter], (d, today) => filterTransactions(d.transactions, filter, today, flags));
}
