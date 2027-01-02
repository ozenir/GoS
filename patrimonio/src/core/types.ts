/**
 * CONTRATO DE DADOS — compartilhado entre lógica (src/core) e interface (src/app, src/ui).
 * Convenções:
 *  - Dinheiro é SEMPRE inteiro em centavos (Cents). Nunca float.
 *  - Datas de calendário são 'YYYY-MM-DD' (DateISO), no fuso local. Meses são 'YYYY-MM'.
 *  - Percentuais são frações (0.25 = 25%).
 */
export type Cents = number;
export type DateISO = string;
export type MonthISO = string;
export type ID = string;

export type AccountKind = 'corrente' | 'poupanca' | 'pagamento' | 'dinheiro';
export type DataSource = 'manual' | 'arquivo' | 'openfinance';

export interface Account {
  id: ID;
  name: string;
  institutionId: string;
  kind: AccountKind;
  /** Saldo antes de qualquer transação registrada. O saldo atual é calculado. */
  openingBalance: Cents;
  source: DataSource;
  archived?: boolean;
}

export interface Institution { id: string; name: string; short: string; color: string }

export type CategoryKind = 'receita' | 'despesa';
export interface Category {
  id: string;
  name: string;
  kind: CategoryKind;
  /** Nome do ícone Lucide em kebab-case, ex. 'shopping-cart'. */
  icon: string;
  /** Posição fixa na paleta categórica; a UI resolve a cor. */
  colorSlot: number;
}

export type TransactionType = 'receita' | 'despesa' | 'transferencia';
export type Recurrence = 'nenhuma' | 'semanal' | 'mensal' | 'anual';
export type PaymentMethod = 'pix' | 'debito' | 'credito' | 'boleto' | 'ted' | 'dinheiro' | 'outro';

export interface Transaction {
  id: ID;
  type: TransactionType;
  /** Sempre positivo; o sinal vem de `type`. */
  amount: Cents;
  date: DateISO;
  time?: string; // 'HH:mm'
  description: string;
  merchant?: string;
  categoryId: string;
  /** Conta de origem (despesa/transferência) ou destino (receita). Ausente se cardId. */
  accountId?: ID;
  /** Apenas transferências: conta de destino. */
  toAccountId?: ID;
  /** Compra no cartão de crédito. */
  cardId?: ID;
  method: PaymentMethod;
  recurrence: Recurrence;
  installment?: { groupId: ID; number: number; total: number };
  attachmentUri?: string;
  notes?: string;
  source: DataSource;
  /** Identificador externo (FITID etc.) para deduplicar importações. */
  externalId?: string;
  autoCategorized?: boolean;
}

export interface CreditCard {
  id: ID;
  name: string;
  institutionId: string;
  brand: 'visa' | 'mastercard' | 'elo' | 'amex';
  last4: string;
  limit: Cents;
  closingDay: number;
  dueDay: number;
  paymentAccountId?: ID;
}

export type InvoiceStatus = 'aberta' | 'fechada' | 'paga' | 'futura' | 'vencida';
export interface Invoice {
  cardId: ID;
  /** Mês de vencimento. */
  month: MonthISO;
  closingDate: DateISO;
  dueDate: DateISO;
  total: Cents;
  status: InvoiceStatus;
  transactions: Transaction[];
}

export interface CategoryRule { id: ID; pattern: string; categoryId: string; learned: boolean }

export interface Budget { categoryId: string; amount: Cents }

export type GoalKind = 'reserva' | 'imovel' | 'veiculo' | 'viagem' | 'independencia' | 'patrimonio' | 'outro';
/** Como o preço do que se quer comprar muda até o prazo. */
export type GoalPrice = 'inflacao' | 'desvaloriza' | 'fixo';
/** Hipóteses da projeção, em fração ao ano. São escolhas da pessoa, não previsões. */
export interface GoalPlan {
  inflation: number;
  /** Rendimento líquido do dinheiro guardado. */
  yieldRate: number;
  /** Reajuste anual do salário, repassado ao aporte. */
  raise: number;
  price: GoalPrice;
  /** Perda por uso e idade, além da inflação. Só vale com price 'desvaloriza'. */
  depreciation: number;
  /** Onde o dinheiro fica. Com taxa conhecida, ela vale no lugar de `yieldRate`. */
  place?: GoalPlace;
  /** Para onde o CDI vai em dois anos. Ausente: a previsão do mercado, do Boletim Focus. */
  cdiLong?: number;
}
export interface GoalPlace {
  assetClass: AssetClass;
  /** Texto livre, como no investimento. */
  rateLabel?: string;
  institutionId?: string;
}
export interface Goal {
  id: ID;
  name: string;
  kind: GoalKind;
  target: Cents;
  saved: Cents;
  deadline: DateISO;
  /** Aporte mensal que o usuário de fato pretende fazer. */
  monthlyContribution: Cents;
  /** Quando o aporte já tem data para mudar, como depois de uma dívida quitada. */
  later?: { from: DateISO; monthly: Cents };
  createdAt: DateISO;
  /** Ausente: valem as hipóteses padrão do tipo de meta. */
  /** Só o que a pessoa mudou: o resto acompanha as taxas do dia. */
  plan?: Partial<GoalPlan>;
  /** Investimento que guarda o dinheiro da meta: o acumulado passa a ser o valor dele. */
  investmentId?: ID;
}

export type AssetClass =
  | 'cdb' | 'tesouro' | 'lci_lca' | 'fundos' | 'acoes' | 'etf' | 'fii' | 'cripto' | 'poupanca';
export type Liquidity = 'diaria' | 'vencimento' | 'd1' | 'd2' | 'd30';

export interface InvestmentFlow { id: ID; date: DateISO; amount: Cents; cost?: Cents }
export interface Investment {
  id: ID;
  name: string;
  assetClass: AssetClass;
  institutionId: string;
  /** Total aplicado. */
  invested: Cents;
  startDate: DateISO;
  /** Texto livre, ex. '110% do CDI'. */
  rateLabel?: string;
  maturity?: DateISO;
  liquidity: Liquidity;
  taxes: Cents;
  currentValue: Cents;
  /** Dia em que `currentValue` valia. Sem ele, e com valor igual ao aplicado, o valor é o do dia da aplicação. */
  valuedAt?: DateISO;
  /** Aportes e resgates (negativos) depois desse dia, em ativos que o app faz render pela taxa. `cost` = quanto do resgate sai do total aplicado. */
  flows?: InvestmentFlow[];
  /** Histórico mensal; ordenado por mês. `income` = juros/dividendos do mês. `centDays` só existe no calculado: dinheiro novo × dias que ele rendeu. */
  history: { month: MonthISO; value: Cents; contribution: Cents; income: Cents; centDays?: number }[];
}

export type AssetKind = 'imovel' | 'veiculo' | 'outro';
export interface PhysicalAsset { id: ID; name: string; kind: AssetKind; value: Cents }
export type DebtKind = 'financiamento' | 'emprestimo' | 'consignado' | 'outro';
export interface Debt {
  id: ID;
  name: string;
  kind: DebtKind;
  balance: Cents;
  monthlyPayment: Cents;
  /** Taxa ao mês (fração). */
  monthlyRate: number;
  remainingInstallments: number;
  dueDay: number;
  /** Categoria das parcelas, escolhida pela pessoa. Sem ela, vale a do tipo da dívida. */
  categoryId?: string;
}

export interface ScheduledItem {
  id: ID;
  title: string;
  type: 'pagar' | 'receber' | 'aplicacao';
  amount: Cents;
  date: DateISO;
  recurrence: Recurrence;
  accountId?: ID;
  /** Ocorrências já concluídas. */
  doneDates: DateISO[];
  /** Ocorrências que a pessoa excluiu sem encerrar a série. */
  skipDates?: DateISO[];
  /** Escolhida pela pessoa. Sem ela, vale a sugerida pelo título. */
  categoryId?: string;
}

export type ConnectionStatus = 'ativa' | 'sincronizando' | 'expirada' | 'erro';
export interface Connection {
  id: ID;
  institutionId: string;
  status: ConnectionStatus;
  lastSync?: string; // ISO datetime
  consentExpires?: DateISO;
  permissions: string[];
  /** true quando a conexão é do provedor de demonstração. */
  demo: boolean;
}

export interface NetWorthSnapshot { month: MonthISO; assets: Cents; liabilities: Cents; net: Cents; invested: Cents }

export interface MarketRates {
  /** Meses fechados, em fração. Depois de `ipcaUntil`, o IPCA repete o último publicado. */
  monthly: { month: MonthISO; cdi: number; ipca: number }[];
  /** CDI acumulado no mês em andamento, até `asOf`. */
  current?: { month: MonthISO; cdi: number };
  /** Último dia com CDI publicado pelo Banco Central. */
  asOf: DateISO;
  /** Último mês com IPCA publicado pelo IBGE. */
  ipcaUntil: MonthISO;
  /** Taxas do dia, ao ano. */
  cdiYear: number;
  selic: number;
  /** Rendimento mensal da poupança com aniversário no dia 1º de cada mês da janela. */
  savings: Record<MonthISO, number>;
  /** Meta de inflação em vigor. */
  target: number;
  /** Boletim Focus: a mediana do mercado para a Selic no fim do ano e o IPCA do ano. */
  focus: { asOf: DateISO; selic: Record<string, number>; ipca: Record<string, number> };
  /** Juros médios que os bancos cobram das pessoas, ao mês, no último mês publicado. */
  credit?: CreditRates;
  /** Títulos do Tesouro Direto à venda, quando o servidor da pessoa conseguiu consultar. */
  treasury?: TreasuryRates;
  /** Última consulta que deu certo, neste aparelho. */
  checkedAt?: string;
}
export type CreditKind = 'cartao' | 'parcelado' | 'cheque' | 'pessoal' | 'consignado' | 'veiculo' | 'imovel';
export interface CreditRates { month: MonthISO; monthly: Record<CreditKind, number> }
/** `rate` ao ano: o que se soma à Selic ou ao IPCA, ou a taxa inteira no prefixado. */
export interface TreasuryTitle { kind: 'selic' | 'ipca' | 'prefixado'; due: DateISO; rate: number }
export interface TreasuryRates { asOf: DateISO; titles: TreasuryTitle[] }

// ───────────── Plano montado com o Patrick ─────────────

export type PlanHome = 'aluguel' | 'financiada' | 'propria' | 'cedida';
export type PlanJob = 'clt' | 'publico' | 'autonomo' | 'empresario' | 'aposentado' | 'estudante' | 'sem_renda';
export type PlanMove = 'carro' | 'moto' | 'publico' | 'app' | 'bike';
export type PlanDebtKind = CreditKind | 'outro';
export type PlanStyle = 'leve' | 'equilibrado' | 'firme';
export type PlanPlace = 'conta' | 'poupanca' | 'cdb' | 'tesouro' | 'especie';
export interface PlanDebt {
  id: ID;
  kind: PlanDebtKind;
  balance: Cents;
  /** O que a pessoa paga por mês. */
  payment: Cents;
  /** Parcelas que faltam. No cartão e no cheque especial não existe. */
  left?: number;
  /** Ao mês, em fração. Ausente: calculada pelas parcelas ou pela média do Banco Central. */
  rate?: number;
  dueDay?: number;
  late?: boolean;
}
export interface PlanGoal { id: ID; kind: GoalKind; name: string; target: Cents; saved: Cents; months: number; place?: GoalPlace }
export interface PlanAnswers {
  adults: number;
  kids: number;
  pets: number;
  home?: PlanHome;
  moves: PlanMove[];
  job?: PlanJob;
  /** Renda do mês, já com os descontos. Quando varia, a de um mês fraco. */
  income: Cents;
  /** A de um mês bom, para quem tem renda que varia. */
  incomeHigh: Cents;
  payDay: number;
  extraKind?: 'nao' | 'certa' | 'incerta';
  extra: Cents;
  bank?: string;
  balance: Cents;
  saved: Cents;
  savedAt?: PlanPlace;
  /** Gasto de um mês comum, por categoria. */
  spend: Record<string, Cents>;
  /** Categorias em que a pessoa aceitou a estimativa em vez de informar. */
  guessed: string[];
  /** IPVA, IPTU, material escolar: o total de um ano. */
  yearly: Cents;
  debts: PlanDebt[];
  goals: PlanGoal[];
  monthEnd?: 'sobra' | 'zero' | 'falta' | 'nao_sei';
  leaks: string[];
  keep: string[];
  pace?: PlanStyle;
  /** Limites que a pessoa mudou na proposta. */
  edits: Record<string, Cents>;
}
export interface PlanState {
  /** 'depois': a pessoa preferiu começar sozinha. */
  status: 'andamento' | 'depois' | 'pronto';
  step: string;
  answers: PlanAnswers;
  style?: PlanStyle;
  doneAt?: DateISO;
  /** O que o plano criou no app, para refazê-lo sem duplicar nada. */
  refs: Record<string, ID>;
}

export interface UserProfile {
  name: string;
  onboarded: boolean;
  /** JPEG pequeno em data URI; vai junto no backup. */
  photo?: string;
  plan?: PlanState;
}
export interface AppSettings {
  hideValues: boolean;
  theme: 'system' | 'light' | 'dark';
  appLock: boolean;
  /** Capítulos do tutorial já concluídos; ausente enquanto ele não foi oferecido. */
  tutorial?: string[];
}

export interface FinanceData {
  schemaVersion: number;
  /** true enquanto o app mostra dados fictícios. */
  demo: boolean;
  profile: UserProfile;
  settings: AppSettings;
  accounts: Account[];
  cards: CreditCard[];
  /** Faturas pagas: `${cardId}:${month}`. */
  paidInvoices: string[];
  transactions: Transaction[];
  /** As criadas pela pessoa; as do app ficam no catálogo. */
  categories: Category[];
  rules: CategoryRule[];
  budgets: Budget[];
  goals: Goal[];
  investments: Investment[];
  assets: PhysicalAsset[];
  debts: Debt[];
  scheduled: ScheduledItem[];
  connections: Connection[];
  netWorthHistory: NetWorthSnapshot[];
  rates: MarketRates;
}

// ───────────── Resultados derivados ─────────────

export type PeriodKey = '7d' | 'mes' | '3m' | '6m' | '12m' | 'custom';
export interface Period { key: PeriodKey; from: DateISO; to: DateISO }

export interface DashboardSummary {
  netWorth: Cents;
  available: Cents;
  income: Cents;
  expense: Cents;
  /** null quando não há receita no período. */
  savingsRate: number | null;
  invested: Cents;
  debts: Cents;
  investmentIncome: Cents;
  /** Variação da despesa contra o período anterior equivalente; null se não comparável. */
  expenseChange: number | null;
  incomeChange: number | null;
  netWorthChange: number | null;
}

export interface MonthlyFlow { month: MonthISO; income: Cents; expense: Cents; net: Cents; savingsRate: number | null }
export interface CategoryTotal { category: Category; total: Cents; share: number; count: number }
export interface DailyPoint { date: DateISO; value: Cents }

export interface BudgetLine {
  category: Category;
  budget: Cents;
  spent: Cents;
  remaining: Cents;
  usedPct: number;
  projected: Cents;
  status: 'ok' | 'atencao' | 'estourado';
}
export interface BudgetSummary { month: MonthISO; lines: BudgetLine[]; budget: Cents; spent: Cents; projected: Cents }

export interface GoalProjection {
  plan: GoalPlan;
  /** Preço no prazo e quanto dele vem de cada efeito: hoje + inflation + depreciation = cost. */
  cost: Cents;
  inflation: Cents;
  depreciation: Cents;
  /** Dinheiro no prazo: hoje + contributions + earnings - tax = balance. */
  balance: Cents;
  contributions: Cents;
  earnings: Cents;
  /** Imposto se tudo fosse resgatado no prazo. */
  tax: Cents;
  /** Rendimento médio por ano até o prazo, já sem imposto, e o que sobra dele depois da inflação. */
  netRate: number;
  realRate: number;
  /** Falso quando o rendimento é só a hipótese da pessoa. */
  priced: boolean;
  /** Positivo sobra, negativo falta. */
  gap: Cents;
  /** O que `balance` compraria, em dinheiro de hoje. */
  balanceToday: Cents;
  /** Quanto um real de hoje ainda compra no prazo (fração). */
  buyingPower: number;
  /** Aporte no último ano, já reajustado. */
  lastMonthly: Cents;
  /** Um ponto por mês, de hoje ao prazo. */
  series: { month: number; cost: Cents; balance: Cents }[];
}
export interface GoalProgress {
  /** `saved` já é o valor de hoje do investimento ligado, se houver. */
  goal: Goal;
  investment: Investment | null;
  pct: number;
  monthsLeft: number;
  /** Aporte que, começando agora e reajustado todo ano, chega ao preço no prazo. */
  requiredMonthly: Cents;
  /** null se com o aporte atual nunca será alcançada. */
  projectedDate: DateISO | null;
  onTrack: boolean;
  projection: GoalProjection;
}

export interface CardSummary {
  card: CreditCard;
  used: Cents;
  available: Cents;
  usedPct: number;
  current: Invoice;
  next: Invoice;
  futureInstallments: Cents;
}
export interface InstallmentCommitment { month: MonthISO; total: Cents; /** fração da renda média */ incomePct: number | null }

export interface PortfolioSummary {
  invested: Cents;
  current: Cents;
  gain: Cents;
  returnTotal: number;
  returnMonth: number;
  returnYear: number;
  cdiYear: number;
  ipcaYear: number;
  realReturnYear: number;
  byClass: { assetClass: AssetClass; label: string; total: Cents; share: number }[];
  byInstitution: { institution: Institution; total: Cents; share: number }[];
  /** Primeiro dia da comparação com CDI e IPCA, no máximo 12 meses atrás; nulo se ainda não há o que comparar. */
  since: DateISO | null;
  /** 'em 12 meses', 'em 3 meses' ou 'desde 20/12/2026'. */
  span: string;
  /** Ativos sem taxa e nunca atualizados: ficam fora da rentabilidade. */
  unknown: string[];
  /** Decomposição do crescimento na mesma janela. */
  growth: { contributions: Cents; income: Cents; priceChange: Cents };
  /** Índices base 100 na mesma janela. */
  benchmark: { month: MonthISO; portfolio: number; cdi: number; ipca: number }[];
}

export interface CalendarEvent {
  id: ID;
  date: DateISO;
  title: string;
  type: 'pagar' | 'receber' | 'aplicacao' | 'fatura' | 'parcela';
  amount: Cents;
  done: boolean;
  /** Preenchido quando o usuário pode marcar como concluído. */
  scheduledId?: ID;
  /** De onde veio, quando não é um compromisso. */
  transactionId?: ID;
  debtId?: ID;
  cardId?: ID;
  /** Só em `calendarMonth`; a fatura reúne várias e não tem uma. */
  categoryId?: string;
}
export interface CalendarDay { date: DateISO; events: CalendarEvent[]; projectedBalance: Cents }

export type AlertSeverity = 'info' | 'atencao' | 'critico';
export interface SmartAlert {
  id: string;
  severity: AlertSeverity;
  title: string;
  body: string;
  /** Rota do app a abrir, ex. '/orcamento'. */
  href?: string;
}

/** weight em fração (0.20); score de 0 a 100. `noData`: critério fora da nota por falta de registros. */
export interface HealthCriterion { key: string; label: string; weight: number; score: number; hint: string; noData?: boolean }
export interface HealthScore { score: number; label: string; criteria: HealthCriterion[]; history: { month: MonthISO; score: number }[] }

export interface AssistantAnswer {
  /** **Negrito** é permitido. */
  text: string;
  /** O texto traz só regras e exemplos: "ocultar valores" não o esconde. */
  general?: boolean;
  steps?: string[];
  /** A mesma dúvida aplicada aos números da pessoa. */
  own?: string;
  /** Ressalva curta sobre taxas, leis ou riscos. */
  note?: string;
  /** Perguntas para tocar em seguida ou, com `unsure`, as mais parecidas com a que foi escrita. */
  suggestions?: string[];
  /** Não foi possível entender a pergunta. */
  unsure?: boolean;
  /** Escrita pela IA do servidor, e não pelas respostas prontas. */
  ai?: boolean;
  /** Números de apoio mostrados em cartão. */
  facts?: { label: string; value: string }[];
  series?: { label: string; value: Cents }[];
  href?: string;
}

export interface MonthlyReport {
  month: MonthISO;
  income: Cents; expense: Cents; saved: Cents; savingsRate: number | null;
  netWorthChange: Cents | null;
  risingCategories: { category: Category; change: Cents; pct: number | null }[];
  topCategories: CategoryTotal[];
  portfolioReturn: number;
  vsPrevious: { income: number | null; expense: number | null };
  recommendations: string[];
}

export interface ImportPreview {
  format: 'ofx' | 'csv';
  accountId?: ID;
  /** Preenchido quando o arquivo é uma fatura de cartão. */
  cardId?: ID;
  /** Conta reconhecida na leitura; a interface muda `accountId`, nunca este campo. */
  detectedAccountId?: ID;
  rows: { transaction: Omit<Transaction, 'id'>; duplicate: boolean }[];
  errors: string[];
}
