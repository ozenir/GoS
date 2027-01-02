import type { AssistantAnswer, DateISO, FinanceData, TransactionType } from './types';
import { suggestCategoryWith } from './domain/categorize';
import { formatDateAt } from './domain/format';
import * as simulators from './domain/simulators';
import { systemToday } from './store/clock';
import { useFinance } from './store/finance';

export * from './types';

// Store
export { flushStorage, lastStorageError, setOpenFinanceProvider, useFinance, useHydrated } from './store/finance';
export type { FinanceActions, FinanceStore, NewInvestment, NewScheduled, NewTransaction, SpaceAccess, SpaceRef } from './store/finance';
export { useToday } from './store/clock';
export { makePeriod } from './domain/ledger';
export { monthPeriod, movePeriod, periodName, yearPeriod } from './domain/periods';
export * from './store/hooks';
export { accountName } from './domain/filter';
export type { AccountChoice, TransactionFilter } from './domain/filter';
export { scheduledCategory, type CategoryMove } from './domain/categorize';
export { estimatedTax, liveInvestments, parseYield, yearlyRate, yieldOf, type LiveInvestment } from './domain/yield';
export { portfolioSummary } from './domain/portfolio';
export { normalizeText } from './domain/text';
export type { Subscription, TransactionFlag } from './domain/insights';
export type { OpenFinanceProvider } from './domain/openfinance';

// Catálogos
export { ASSET_CLASS_LABELS, categoryById, categoryOf, chartSlots, COLOR_SLOTS, INSTITUTIONS, INVESTMENT_CATEGORY, isCustomId, institutionById, TRANSFER_CATEGORY } from './domain/categories';
export { comparePlaces, currentGoal, GOAL_PLACES, expectedNetYield, goalPlan, goalProgress, liveGoal, longCdi } from './domain/goals';
export {
  activeSpend, DEBT_NAMES, debtRate, emptyAnswers, ESSENTIAL, estimate, fillEstimates, HABITS, isOpenEnded, missing, monthsAhead, planIncome, type PlanStep, planSteps,
  RESULT_STEPS, spendCategories, startAnswers, varies,
} from './domain/plan/answers';
export { type Diagnosis, diagnose, debtLines, goalNeed, hiddenSpending, installment, monthsToPay, PLAN_STYLES, type PlanGoalLine, type PlanLimit, type PlanNote, type PlanProposal, proposal, proposals, recommended, reserveMonths, spentNow, STYLE_NAMES, toFuture, yearlyShare } from './domain/plan/engine';
export { PLAN_GROUPS, type PlanChange, type PlanGroup, planResult } from './domain/plan/apply';
export { cdbToMatch, type InvestOption, investOptions, freshTreasury } from './domain/plan/invest';
export { movementKind, type MovementKind } from './domain/movement';

/** Categoria sugerida para a descrição, considerando as regras aprendidas. */
export function suggestCategory(description: string, type: TransactionType): string {
  return suggestCategoryWith(description, type, useFinance.getState().rules).categoryId;
}

// Formatação
export { formatMoney, formatPct, parseMoney } from './domain/money';
export { formatMonth } from './domain/format';
/** 'curta' 15/01/2026 · 'longa' 15 de janeiro de 2026 · 'relativa' Hoje, Ontem ou Seg, 12 jan. */
export const formatDate = (date: DateISO, style: 'curta' | 'longa' | 'relativa' = 'curta'): string => formatDateAt(date, style, systemToday());

// Assistente
export { ASSISTANT_SUGGESTIONS, similarQuestions } from './domain/assistant';
export { askPatrick, wakePatrick } from './sync/patrick';
export { refreshTreasury } from './sync/market';

// Simuladores
export const sim = {
  compoundInterest: simulators.compoundInterest,
  emergencyFund: simulators.emergencyFund,
  financialIndependence: simulators.financialIndependence,
  drawdown: simulators.drawdown,
  capitalFor: simulators.capitalFor,
  withdrawalFor: simulators.withdrawalFor,
  loan: simulators.loan,
  inflation: simulators.inflation,
  passiveIncome: simulators.passiveIncome,
  payoffStrategies: simulators.payoffStrategies,
  scenarios: simulators.scenarios,
};
export type {
  CompoundInput, CompoundResult, EmergencyFundInput, EmergencyFundResult, FinancialIndependenceInput, FinancialIndependenceResult, GrowthPoint, InflationInput,
  InflationResult, LoanInput, LoanResult, LoanRow, PassiveIncomeInput, PassiveIncomeResult, PayoffDebt, PayoffInput, PayoffPlan, PayoffResult, ScenarioResult, ScenariosInput,
} from './domain/simulators';

// Importar e exportar
export { parseStatement } from './domain/importer';
export { REPORTS } from './domain/export-tables';
export type { ReportFormat, ReportKind } from './domain/export-tables';
export { expectedInflation, ipcaYear } from './domain/rates';
export { watchRates } from './platform/bcb';
export { clearExports, deliverAgain, exportBackup, type Exported, exportReport } from './platform/exporter';
export { pickStatement } from './platform/pick';
export { lock } from './platform/lock';

// Servidor: contas, segurança e sincronização entre aparelhos
export { cancelChoice, choose as chooseData, type Choice, openSpace, refreshMe, removeServerAccount, signIn, type SignInMode, signOut, syncNow, type SyncStatus, useAccount, useSync, watchSync } from './sync/client';
export * from './sync/account';
export * from './sync/rules';
export { type AuditItem, type Device, type Me, type Person, type Role, type SharedSpace, type SpaceMember, ServerError, serverUrl, setDeviceName } from './sync/api';
export { emailLink, hideLink, host, leaveLink } from './platform/host';
