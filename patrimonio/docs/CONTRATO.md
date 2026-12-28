# Contrato entre interface e lógica

| Pasta | Dono | Conteúdo |
|---|---|---|
| `src/core/**` | Lógica | domínio puro, store, persistência, importação, exportação, assistente, testes |
| `src/ui/**`, `src/app/**`, `assets/**`, `app.json` | Interface | design system, gráficos, telas, navegação |
| `src/core/types.ts` | Ambos | só muda por acordo |

A interface importa **somente** de `@/core` (o `index.ts`). `src/core/domain/**` é TypeScript puro:
não importa React, React Native ou Expo, e recebe `today: DateISO` como parâmetro (nunca lê o relógio).

## API pública de `@/core`

```ts
export * from './types';

// Store (zustand + AsyncStorage)
useFinance<T>(selector: (s: FinanceStore) => T): T
useHydrated(): boolean
useToday(): DateISO                 // atualiza quando o app volta ao primeiro plano

interface FinanceStore extends FinanceData {
  // todas validam a entrada e lançam Error com mensagem em português
  addTransaction(t: Omit<Transaction,'id'|'source'>, opts?: { installments?: number }): void
  updateTransaction(id, patch): void
  recategorize(id, categoryId, opts: { learn: boolean }): number   // quantas transações mudaram
  removeTransaction(id, opts?: { wholeInstallmentGroup?: boolean }): void
  addAccount / updateAccount / removeAccount
  addCard / updateCard / removeCard ; payInvoice(cardId, month, accountId)
  setBudget(categoryId, amount)      // 0 remove
  addGoal / updateGoal / removeGoal ; contributeToGoal(id, amount)
  addInvestment / updateInvestment / removeInvestment ; contributeToInvestment(id, amount, accountId)
  addAsset / updateAsset / removeAsset ; addDebt / updateDebt / removeDebt ; payDebtInstallment(id, accountId)
  addScheduled / updateScheduled / removeScheduled ; toggleScheduledDone(id, date)
  removeRule(id)
  connectInstitution(institutionId): Promise<void> ; syncConnection(id): Promise<void> ; disconnect(id): void
  setProfile(patch) ; setSettings(patch)
  importTransactions(preview: ImportPreview): number
  startEmpty(name) ; loadDemo(name?) ; restoreBackup(json: string) ; eraseAll()
}

// Hooks derivados (memoizados)
usePeriod(key, custom?): Period
useDashboard(period): DashboardSummary
useMonthlyFlow(months: number): MonthlyFlow[]
useCategoryTotals(period, kind?): CategoryTotal[]
useDailySpending(period): DailyPoint[]
useAccountBalances(): Record<ID, Cents>
useNetWorthHistory(months): NetWorthSnapshot[]        // inclui o mês atual calculado
useNetWorthBreakdown(): { assets: {label, value}[]; liabilities: {label, value}[]; net }
useBudget(month): BudgetSummary
useGoals(): GoalProgress[]
useCards(): CardSummary[] ; useInvoices(cardId): Invoice[] ; useCommitments(months): InstallmentCommitment[]
usePortfolio(): PortfolioSummary
useCalendar(month): CalendarDay[]
useAlerts(): SmartAlert[]
useHealthScore(): HealthScore
useMonthlyReport(month): MonthlyReport
useTransactions(filter): Transaction[]   // {query, accountId, cardId, categoryId, type, period, flags?: 'duplicada'|'incomum'|'recorrente'}
useTransactionFlags(): Record<ID, ('duplicada'|'incomum'|'recorrente')[]>
useSubscriptions(): { merchant, monthly: Cents, lastDate, transactionIds }[]

// Funções
CATEGORIES, INSTITUTIONS, ASSET_CLASS_LABELS, categoryById(id), institutionById(id), suggestCategory(description, type)
formatMoney(c, {compact?, signed?}) ; formatPct(f, digits?) ; formatDate(d, 'curta'|'longa'|'relativa') ; formatMonth(m, 'curto'|'longo') ; parseMoney(text): Cents | null
askAssistant(question, data: FinanceData, today): Promise<AssistantAnswer> ; ASSISTANT_SUGGESTIONS: string[]
sim: { compoundInterest, emergencyFund, financialIndependence, loan (Price e SAC), inflation, passiveIncome, payoffStrategies (avalanche x bola de neve), scenarios }
parseStatement(text, filename, data): ImportPreview ; pickStatement(): Promise<{name,text}|null>
exportReport(kind, format: 'pdf'|'xlsx'|'csv', period): Promise<void> ; exportBackup(): Promise<void> ; REPORTS: {kind,label,description}[]
lock: { isAvailable(), authenticate(): Promise<boolean> }
```

## Rotas

Abas: `/` Início · `/movimentacoes` · `/planejamento` · `/patrimonio` · `/mais`.
Demais: `/contas` `/cartoes` `/cartoes/[id]` `/orcamento` `/investimentos` `/investimentos/[id]` `/metas` `/metas/[id]`
`/calendario` `/simuladores` `/simuladores/[id]` `/assistente` `/relatorios` `/relatorio-mensal` `/configuracoes`
`/alertas` `/saude` `/importar` `/transacao/[id]` e folhas modais em `/nova/*` (transacao, conta, cartao, meta, investimento, bem, divida, compromisso).

## Honestidade dos dados

Nada fictício se passa por real: dados de demonstração, conexões Open Finance simuladas e taxas
ilustrativas de CDI/IPCA são sempre rotulados na interface.
