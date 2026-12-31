import { useSyncExternalStore } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  Account, AppSettings, Category, Cents, CreditCard, DateISO, Debt, FinanceData, Goal, ID, ImportPreview, Investment, MonthISO, PhysicalAsset, PlanState, PlanStyle, ScheduledItem,
  Transaction, UserProfile,
} from '../types';
import { migrate, parseBackup, pickData } from '../domain/backup';
import { occurrences, scheduledTransactionId } from '../domain/calendar';
import { cardInvoices, invoiceKey, invoicePaymentId } from '../domain/cards';
import { applyRecategorize, type CategoryMove, debtCategory, scheduledCategory, suggestCategoryWith } from '../domain/categorize';
import {
  allCategories, categoryById, CUSTOM_PREFIX, INSTITUTIONS, INVESTMENT_CATEGORY, isCategoryId, MAX_CUSTOM_CATEGORIES, setCustomCategories, TRANSFER_CATEGORY_ID,
} from '../domain/categories';
import { addMonths, diffDays, minDate, monthOf } from '../domain/dates';
import { demoData } from '../domain/demo';
import { emptyData, SCHEMA_VERSION } from '../domain/empty';
import { newestRates } from '../domain/rates';
import { formatDateAt } from '../domain/format';
import { applyImport } from '../domain/importer';
import { correctInvestment, openInvestment, reviseInvestment } from '../domain/investments';
import { contributionId, debtPaidIn, debtPaymentId, hasFixedCategory, isLinked, moveInvestment, settleDebt, splitDebtPayment, undoLinks, withdrawalId } from '../domain/links';
import { splitInstallments } from '../domain/money';
import { rollSnapshots } from '../domain/networth';
import { emptyAnswers } from '../domain/plan/answers';
import { type PlanGroup, planResult } from '../domain/plan/apply';
import { liveGoal } from '../domain/goals';
import { liveInvestments, stampValues, yieldOf } from '../domain/yield';
import { connectionAccountId, createDemoProvider, type OpenFinanceProvider, syncStart } from '../domain/openfinance';
import { normalizeMerchant, normalizeText } from '../domain/text';
import * as check from '../domain/validate';
import { subscribeToday, systemToday } from './clock';
import { newId } from './ids';
import { createChunkedStorage } from './storage';

export type NewTransaction = Omit<Transaction, 'id' | 'source'>;
/** `history` é montado pelo store quando ausente ou vazio. */
export type NewInvestment = Omit<Investment, 'id' | 'history' | 'currentValue' | 'flows'> & { history?: Investment['history']; /** Sem ele, vale o total aplicado, que rende pela taxa desde a data da aplicação. */ currentValue?: Cents };
export type NewScheduled = Omit<ScheduledItem, 'id' | 'doneDates'> & { doneDates?: DateISO[] };
type Patch<T> = Partial<Omit<T, 'id'>>;

/** Todas as ações validam a entrada e lançam Error com mensagem em português. As de criação devolvem o novo id. */
export interface FinanceActions {
  /**
   * `amount` é o valor total da compra; com `installments` ela vira N transações mensais que somam exatamente o total.
   * Fora do cartão, `recurrence` diferente de 'nenhuma' também agenda as próximas ocorrências no calendário.
   */
  addTransaction(t: NewTransaction, opts?: { installments?: number }): ID;
  /** Passar `undefined` em um campo opcional o remove. */
  updateTransaction(id: ID, patch: Patch<Transaction>): void;
  /** Devolve quantas transações mudaram, incluindo a própria. */
  recategorize(id: ID, categoryId: string, opts: { learn: boolean }): number;
  removeTransaction(id: ID, opts?: { wholeInstallmentGroup?: boolean }): void;
  addAccount(a: Omit<Account, 'id' | 'source'> & { source?: Account['source'] }): ID;
  updateAccount(id: ID, patch: Patch<Account>): void;
  /** Conta com movimentações é arquivada (`archived: true`) para preservar o histórico; sem movimentações, é apagada. */
  removeAccount(id: ID): void;
  addCard(c: Omit<CreditCard, 'id'>): ID;
  updateCard(id: ID, patch: Patch<CreditCard>): void;
  /** As compras já feitas continuam no histórico de gastos; as parcelas futuras são apagadas. */
  removeCard(id: ID): void;
  /** Só faturas fechadas ou vencidas. Cria uma transferência da conta para o cartão. */
  payInvoice(cardId: ID, month: MonthISO, accountId: ID): void;
  setBudget(categoryId: string, amount: Cents): void;
  addGoal(g: Omit<Goal, 'id' | 'createdAt'> & { createdAt?: DateISO }): ID;
  updateGoal(id: ID, patch: Patch<Goal>): void;
  removeGoal(id: ID): void;
  /** Valor negativo retira da meta. */
  contributeToGoal(id: ID, amount: Cents): void;
  addInvestment(i: NewInvestment): ID;
  /** Mudar `invested`/`currentValue` atualiza o histórico do mês corrente. */
  updateInvestment(id: ID, patch: Patch<Investment>): void;
  /** Esquece o valor informado: volta a calcular pela taxa, como se tudo tivesse sido aplicado em `startDate`. */
  recalculateInvestment(id: ID): void;
  removeInvestment(id: ID): void;
  /** Aporte: tira da conta e soma ao investimento na mesma operação, sem alterar o patrimônio. */
  contributeToInvestment(id: ID, amount: Cents, accountId: ID): ID;
  /** Resgate: tira do investimento e põe na conta. Não é prejuízo nem receita. */
  withdrawFromInvestment(id: ID, amount: Cents, accountId: ID): ID;
  addAsset(a: Omit<PhysicalAsset, 'id'>): ID;
  updateAsset(id: ID, patch: Patch<PhysicalAsset>): void;
  removeAsset(id: ID): void;
  addDebt(d: Omit<Debt, 'id'>): ID;
  updateDebt(id: ID, patch: Patch<Debt>): void;
  removeDebt(id: ID): void;
  /** Paga a parcela do mês: lança a despesa e abate do saldo devedor só a amortização. */
  payDebtInstallment(id: ID, accountId: ID): ID;
  addScheduled(s: NewScheduled): ID;
  updateScheduled(id: ID, patch: Patch<ScheduledItem>): void;
  removeScheduled(id: ID): void;
  /** Tira só esta ocorrência; as outras da série continuam. */
  skipScheduled(id: ID, date: DateISO): void;
  /** Concluir lança a transação na conta do compromisso (se ela ainda não existir); desfazer a remove. */
  toggleScheduledDone(id: ID, date: DateISO): void;
  removeRule(id: ID): void;
  addCategory(c: Omit<Category, 'id'>): string;
  /** O tipo (despesa ou receita) não muda depois de criada. */
  updateCategory(id: string, patch: Partial<Omit<Category, 'id' | 'kind'>>): void;
  /** O que estava nela vai para `to`; o limite do orçamento e as regras dela são apagados. Devolve quantas movimentações mudaram. */
  removeCategory(id: string, to: string): number;
  /** Aplica a proposta de `categoryMoves` que a pessoa aceitou. */
  moveToCategories(moves: readonly Pick<CategoryMove, 'categoryId' | 'ids'>[]): number;
  connectInstitution(institutionId: string): Promise<void>;
  syncConnection(id: ID): Promise<void>;
  /** Conexões de demonstração levam embora as contas fictícias que criaram; contas reais viram manuais. */
  disconnect(id: ID): void;
  setProfile(patch: Partial<UserProfile>): void;
  setSettings(patch: Partial<AppSettings>): void;
  /** Guarda as respostas do plano a cada passo, para continuar depois ou em outro aparelho. */
  savePlan(patch: Partial<PlanState>): void;
  /** Cria de uma vez o que o plano escolhido prevê. Ou entra tudo, ou nada. */
  applyPlan(style: PlanStyle, groups: readonly PlanGroup[]): void;
  /** Devolve quantas linhas entraram; duplicadas ficam de fora. */
  importTransactions(preview: ImportPreview): number;
  startEmpty(name: string): void;
  loadDemo(name?: string): void;
  restoreBackup(json: string): void;
  /** Apaga também as cópias de recuperação guardadas no aparelho. */
  eraseAll(): void;
}
/** Vínculo com o servidor. Fica junto dos dados para os dois serem gravados na mesma operação. */
export interface Link {
  url: string;
  user: string;
  /** Muda quando o servidor é restaurado de um backup. */
  epoch: string;
  /** Última versão do servidor que este aparelho já tem. */
  rev: number;
  /** Impressão digital de cada registro nessa versão: o que difere dela mudou aqui. */
  seen: Record<string, string>;
  /** Sem "Manter conectado": a cópia dos dados sai deste navegador quando ele fecha. */
  brief?: boolean;
  /** O espaço compartilhado destes dados. Ausente no pessoal. */
  space?: SpaceRef;
  /** Quem registrou cada lançamento do espaço, como o servidor informou. */
  by?: Record<string, string>;
}
export type SpaceAccess = 'dono' | 'editar' | 'ver';
export interface SpaceRef { id: string; name: string; access: SpaceAccess }
/** Perfil, ajustes e taxas são da pessoa e deste aparelho: valem em todos os espaços e ficam só no estado principal. */
export type SpaceData = Omit<FinanceData, 'schemaVersion' | 'demo' | 'profile' | 'settings' | 'rates'>;
/** Um espaço que não está aberto agora. Fica na mesma gravação do aberto, para a troca ser uma operação só. */
export interface Shelved { link: Link; data: SpaceData }
type Saved = FinanceData & { link: Link | null; shelf: Shelved[] };
export type FinanceStore = Saved & FinanceActions;

let provider: OpenFinanceProvider = createDemoProvider();
/** Ponto de troca para um provedor real de Open Finance. */
export const setOpenFinanceProvider = (p: OpenFinanceProvider): void => { provider = p; };

const STORAGE_KEY = 'patrimonio:dados';
let storageError: unknown = null;
export const financeStorage = createChunkedStorage<Saved>((e) => { storageError = e; });
/** Último erro de leitura/gravação local, ou null. */
export const lastStorageError = (): unknown => storageError;

const find = <T extends { id: ID }>(items: readonly T[], id: ID, label: string): T => items.find((x) => x.id === id) ?? check.fail(`${label} não encontrad${/a$|ão$/.test(label.split(' ')[0]) && label !== 'Cartão' ? 'a' : 'o'}.`);
const replace = <T extends { id: ID }>(items: readonly T[], next: T): T[] => items.map((x) => (x.id === next.id ? next : x));
const without = <T extends { id: ID }>(items: readonly T[], id: ID): T[] => items.filter((x) => x.id !== id);

/** Valem mesmo para quem só pode ver o espaço: mexem no que é da pessoa ou têm a própria conferência. */
const OPEN_TO_ALL = ['setProfile', 'setSettings', 'startEmpty', 'loadDemo', 'restoreBackup', 'eraseAll'];
/** Quem só pode ver recebe o aviso antes de qualquer mudança. O servidor recusa de qualquer forma. */
function guarded<S extends Saved & FinanceActions>(state: S, get: () => Saved): S {
  const out = { ...state } as Record<string, unknown>;
  for (const [k, f] of Object.entries(state)) {
    if (typeof f !== 'function' || OPEN_TO_ALL.includes(k)) continue;
    out[k] = (...a: unknown[]) => (get().link?.space?.access === 'ver' ? check.fail('Neste espaço você só pode ver.') : (f as (...x: unknown[]) => unknown)(...a));
  }
  return out as S;
}
const personalOnly = (s: Saved, what: string) => { if (s.link?.space) check.fail(`Volte para o seu espaço pessoal para ${what}.`); };

export const useFinance = create<FinanceStore>()(
  persist<FinanceStore, [], [], Saved>(
    (set, get) => {
      const uses = (t: Transaction, accountId: ID) => t.accountId === accountId || t.toAccountId === accountId;
      const accountExists = (id: ID) => (get().accounts.some((a) => a.id === id) ? id : check.fail('A conta escolhida não existe mais.'));
      /** Conta removida guarda o histórico, mas não recebe nada novo: o valor sumiria do saldo. */
      const accountOpen = (id: ID) => { if (find(get().accounts, accountExists(id), 'Conta').archived) check.fail('Esta conta foi removida. Escolha outra.'); };
      const freeInvestment = (g: Goal) => { if (g.investmentId && get().goals.some((x) => x.id !== g.id && x.investmentId === g.investmentId)) check.fail('Este investimento já guarda o dinheiro de outra meta.'); };

      /** Busca e mescla os dados de uma conexão. O estado é relido depois da espera: o usuário pode ter mexido no meio. */
      const pull = async (connectionId: ID, institutionId: string): Promise<void> => {
        const today = systemToday();
        const since = syncStart(today);
        const result = await provider.fetch(connectionId, institutionId, since, today);
        const s = get();
        if (!s.connections.some((c) => c.id === connectionId)) return;
        const accounts = [...s.accounts];
        const ids = new Map<string, ID>();
        for (const { externalId, ...a } of result.accounts) {
          const id = connectionAccountId(connectionId, externalId);
          ids.set(externalId, id);
          if (!accounts.some((x) => x.id === id)) accounts.push(check.account({ ...a, id, source: 'openfinance' }));
        }
        const known = new Set(s.transactions.filter((t) => t.accountId).map((t) => `${t.accountId}|${t.externalId}`));
        const fresh = result.transactions.flatMap(({ accountExternalId, ...t }) => {
          const accountId = ids.get(accountExternalId);
          if (!accountId || known.has(`${accountId}|${t.externalId}`)) return [];
          const categoryId = t.type === 'transferencia' ? TRANSFER_CATEGORY_ID : suggestCategoryWith(t.merchant ?? t.description, t.type, s.rules).matched
            ? suggestCategoryWith(t.merchant ?? t.description, t.type, s.rules).categoryId : t.categoryId;
          return [check.references(check.transaction({ ...t, categoryId, accountId, id: newId(), source: 'openfinance' }), { accounts, cards: s.cards })];
        });
        set({
          accounts, transactions: [...s.transactions, ...fresh],
          connections: s.connections.map((c) => (c.id === connectionId ? { ...c, status: 'ativa' as const, lastSync: new Date().toISOString() } : c)),
        });
      };
      const setStatus = (id: ID, status: 'ativa' | 'sincronizando' | 'erro') =>
        set((s) => ({ connections: s.connections.map((c) => (c.id === id ? { ...c, status } : c)) }));

      const freeName = (c: Category): Category => {
        const same = allCategories(c.kind).find((x) => x.id !== c.id && normalizeText(x.name) === normalizeText(c.name));
        return same ? check.fail(`Já existe a categoria ${same.name}.`) : c;
      };

      return guarded({
        ...emptyData(systemToday()), link: null, shelf: [],

        addTransaction(input, opts = {}) {
          const count = opts.installments ?? 1;
          if (!Number.isInteger(count) || count < 1 || count > 120) check.fail('O número de parcelas deve ficar entre 1 e 120.');
          if (count > 1 && input.type !== 'despesa') check.fail('Só despesas podem ser parceladas.');
          const s = get();
          const base = check.references(check.transaction({ ...input, id: newId(), source: 'manual' }), s);
          for (const id of [base.accountId, base.toAccountId]) if (id) accountOpen(id);
          if (count === 1) {
            set({ transactions: [...s.transactions, base], scheduled: [...s.scheduled, ...followUps(base, s)] });
            return base.id;
          }
          if (base.amount < count) check.fail('O valor é baixo demais para esse número de parcelas.');
          const groupId = newId();
          const parts = splitInstallments(base.amount, count).map((amount, i): Transaction => ({
            ...base, id: i === 0 ? base.id : newId(), amount, date: addMonths(base.date, i), recurrence: 'nenhuma', installment: { groupId, number: i + 1, total: count },
          }));
          set({ transactions: [...s.transactions, ...parts] });
          return base.id;
        },

        updateTransaction(id, patch) {
          const s = get();
          const before = find(s.transactions, id, 'Transação');
          const merged = { ...before, ...patch, id };
          if (isLinked(before) && (['amount', 'type', ...(hasFixedCategory(before) ? ['categoryId' as const] : []), 'cardId'] as const).some((k) => merged[k] !== before[k])) {
            check.fail('Este lançamento está ligado a uma fatura, dívida ou investimento. Para mudar o valor ou a categoria, exclua-o e registre de novo.');
          }
          if (patch.categoryId !== undefined && patch.categoryId !== before.categoryId) merged.autoCategorized = false;
          // Trocar de conta para cartão (ou o inverso) descarta a origem anterior.
          if (merged.type !== 'transferencia' && patch.accountId && !patch.cardId) merged.cardId = undefined;
          const next = check.references(check.transaction(merged), s, merged.cardId !== before.cardId);
          set({ transactions: replace(s.transactions, next) });
        },

        recategorize(id, categoryId, { learn }) {
          const s = get();
          if (!isCategoryId(categoryId) || categoryId === TRANSFER_CATEGORY_ID) check.fail('Escolha uma categoria.');
          if (hasFixedCategory(find(s.transactions, id, 'Transação'))) check.fail('A categoria deste lançamento é definida pela fatura ou pelo investimento a que ele pertence.');
          const r = applyRecategorize(s.transactions, s.rules, id, categoryId, learn, newId);
          check.transaction(r.transactions.find((t) => t.id === id));
          // O que ainda vai vencer com o mesmo nome acompanha a escolha.
          const t = find(s.transactions, id, 'Transação');
          const key = normalizeMerchant(t.merchant || t.description);
          const scheduled = learn && key ? s.scheduled.map((x) => (x.categoryId && (x.type === 'receber') === (t.type === 'receita') && normalizeMerchant(x.title) === key ? { ...x, categoryId } : x)) : s.scheduled;
          set({ transactions: r.transactions, rules: r.rules, scheduled });
          return r.changed;
        },

        removeTransaction(id, opts = {}) {
          const s = get();
          const t = find(s.transactions, id, 'Transação');
          const group = opts.wholeInstallmentGroup ? t.installment?.groupId : undefined;
          const gone = s.transactions.filter((x) => x.id === id || (group !== undefined && x.installment?.groupId === group));
          const goneIds = new Set(gone.map((x) => x.id));
          const external = new Set(gone.map((x) => x.externalId).filter(Boolean));
          set({
            transactions: s.transactions.filter((x) => !goneIds.has(x.id)),
            // Apagar um aporte ou parcela devolve o valor ao investimento ou à dívida.
            ...undoLinks(s, gone, systemToday()),
            // Apagar o pagamento reabre a fatura; apagar o lançamento da agenda reabre o compromisso.
            paidInvoices: s.paidInvoices.filter((k) => !external.has(`fatura:${k}`)),
            scheduled: s.scheduled.map((x) => {
              const doneDates = x.doneDates.filter((d) => !external.has(scheduledTransactionId(x.id, d)));
              return doneDates.length === x.doneDates.length ? x : { ...x, doneDates };
            }),
          });
        },

        addAccount(a) {
          const next = check.account({ source: 'manual', ...a, id: newId() });
          set((s) => ({ accounts: [...s.accounts, next] }));
          return next.id;
        },
        updateAccount(id, patch) {
          set((s) => ({ accounts: replace(s.accounts, check.account({ ...find(s.accounts, id, 'Conta'), ...patch, id })) }));
        },
        removeAccount(id) {
          const s = get();
          const a = find(s.accounts, id, 'Conta');
          set({
            accounts: s.transactions.some((t) => uses(t, id)) ? replace(s.accounts, { ...a, archived: true }) : without(s.accounts, id),
            cards: s.cards.map((c) => (c.paymentAccountId === id ? { ...c, paymentAccountId: undefined } : c)),
            scheduled: s.scheduled.map((x) => (x.accountId === id ? { ...x, accountId: undefined } : x)),
          });
        },

        addCard(c) {
          const next = check.card({ ...c, id: newId() });
          if (next.paymentAccountId) accountOpen(next.paymentAccountId);
          set((s) => ({ cards: [...s.cards, next] }));
          return next.id;
        },
        updateCard(id, patch) {
          const next = check.card({ ...find(get().cards, id, 'Cartão'), ...patch, id });
          if (next.paymentAccountId) accountExists(next.paymentAccountId);
          set((s) => ({ cards: replace(s.cards, next) }));
        },
        removeCard(id) {
          const s = get();
          find(s.cards, id, 'Cartão');
          const today = systemToday();
          set({
            cards: without(s.cards, id), transactions: s.transactions.filter((t) => t.cardId !== id || t.date <= today),
            paidInvoices: s.paidInvoices.filter((k) => !k.startsWith(`${id}:`)),
          });
        },
        payInvoice(cardId, month, accountId) {
          const s = get();
          const today = systemToday();
          const target = find(s.cards, cardId, 'Cartão');
          accountOpen(accountId);
          const invoice = cardInvoices(s, cardId, today).find((i) => i.month === month) ?? check.fail('Fatura não encontrada.');
          if (invoice.status === 'paga') check.fail('Esta fatura já está paga.');
          if (invoice.status === 'aberta' || invoice.status === 'futura') check.fail(`Esta fatura ainda não fechou. O fechamento é em ${formatDateAt(invoice.closingDate, 'curta', today)}.`);
          const payment = check.transaction({
            id: newId(), type: 'transferencia', amount: invoice.total, date: today, description: `Pagamento da fatura ${target.name}`, categoryId: TRANSFER_CATEGORY_ID,
            accountId, cardId, method: 'boleto', recurrence: 'nenhuma', source: 'manual', externalId: invoicePaymentId(cardId, month),
          });
          set({ transactions: [...s.transactions, payment], paidInvoices: [...s.paidInvoices, invoiceKey(cardId, month)] });
        },

        setBudget(categoryId, amount) {
          const next = check.budget({ categoryId, amount });
          set((s) => {
            const rest = s.budgets.filter((b) => b.categoryId !== categoryId);
            return { budgets: next.amount === 0 ? rest : [...rest, next] };
          });
        },

        addGoal(g) {
          const next = check.goal({ createdAt: systemToday(), ...g, id: newId() });
          freeInvestment(next);
          set((s) => ({ goals: [...s.goals, next] }));
          return next.id;
        },
        updateGoal(id, patch) {
          const next = check.goal({ ...find(get().goals, id, 'Meta'), ...patch, id });
          freeInvestment(next);
          set((s) => ({ goals: replace(s.goals, next) }));
        },
        removeGoal(id) { set((s) => ({ goals: without(s.goals, find(s.goals, id, 'Meta').id) })); },
        contributeToGoal(id, amount) {
          const g = find(get().goals, id, 'Meta');
          if (!Number.isSafeInteger(amount) || amount === 0) check.fail('Informe o valor do aporte.');
          if (liveGoal(g, systemToday(), get()).investment) check.fail('O dinheiro desta meta está em um investimento. Registre o aporte nele.');
          if (g.saved + amount < 0) check.fail('A retirada é maior que o valor guardado na meta.');
          set((s) => ({ goals: replace(s.goals, check.goal({ ...g, saved: g.saved + amount })) }));
        },

        addInvestment(i) {
          const today = systemToday();
          const currentValue = i.currentValue ?? i.invested;
          const next = check.investment(openInvestment({ ...i, currentValue, ...(currentValue !== i.invested && !i.history ? { valuedAt: today } : {}), id: newId() }, today));
          set((s) => ({ investments: [...s.investments, next] }));
          return next.id;
        },
        updateInvestment(id, patch) {
          const before = find(get().investments, id, 'Investimento');
          const today = systemToday();
          const now = liveInvestments([before], get().rates, today)[0];
          const history = patch.history ?? before.history;
          let after: Investment = { ...before, ...patch, id, history };
          if (patch.currentValue !== undefined && patch.currentValue !== now.currentValue) {
            // Outro valor informado hoje: o que foi calculado até aqui vira histórico, e a conta recomeça dele.
            const at = check.investment({ ...now, history: patch.history ?? now.history });
            after = { ...reviseInvestment(at, { ...at, ...patch, history: at.history, id }, today), flows: undefined, valuedAt: today };
          } else {
            after.currentValue = before.currentValue;
            if (after.invested !== before.invested || after.startDate !== before.startDate) after = correctInvestment(before, after, today);
          }
          set((s) => ({ investments: replace(s.investments, check.investment(after)) }));
        },
        contributeToInvestment(id, amount, accountId) {
          const s = get();
          const today = systemToday();
          const target = find(s.investments, id, 'Investimento');
          if (!Number.isSafeInteger(amount) || amount <= 0) check.fail('Informe o valor do aporte.');
          const flow = newId();
          accountOpen(accountId);
          const t = check.transaction({
            id: newId(), type: 'despesa', amount, date: today, description: `Aporte em ${target.name}`.slice(0, 120), categoryId: INVESTMENT_CATEGORY,
            accountId, method: 'pix', recurrence: 'nenhuma', source: 'manual', externalId: contributionId(id, flow),
          });
          const next = yieldOf(target) ? { ...stampValues([target], today)[0], invested: target.invested + amount, flows: [...target.flows ?? [], { id: flow, date: today, amount }] } : moveInvestment(target, amount, today);
          set({ transactions: [...s.transactions, t], investments: replace(s.investments, check.investment(next)) });
          return t.id;
        },
        withdrawFromInvestment(id, amount, accountId) {
          const s = get();
          const today = systemToday();
          const target = find(s.investments, id, 'Investimento');
          const { currentValue } = liveInvestments([target], s.rates, today)[0];
          if (!Number.isSafeInteger(amount) || amount <= 0) check.fail('Informe o valor do resgate.');
          if (amount > currentValue) check.fail('O resgate é maior que o valor do investimento.');
          accountOpen(accountId);
          const flow = newId();
          // Sai na mesma proporção o que foi aplicado e o que rendeu.
          const cost = Math.round(target.invested * (amount / currentValue));
          const t = check.transaction({
            id: newId(), type: 'receita', amount, date: today, description: `Resgate de ${target.name}`.slice(0, 120), categoryId: INVESTMENT_CATEGORY,
            accountId, method: 'pix', recurrence: 'nenhuma', source: 'manual', externalId: withdrawalId(id, flow, cost),
          });
          const next = yieldOf(target) ? { ...stampValues([target], today)[0], invested: target.invested - cost, flows: [...target.flows ?? [], { id: flow, date: today, amount: -amount, cost }] } : moveInvestment(target, -amount, today, -cost);
          set({ transactions: [...s.transactions, t], investments: replace(s.investments, check.investment(next)) });
          return t.id;
        },
        recalculateInvestment(id) {
          const { valuedAt: _, flows: _f, history: _h, ...item } = find(get().investments, id, 'Investimento');
          const next = check.investment(openInvestment({ ...item, currentValue: item.invested }, systemToday()));
          set((s) => ({ investments: replace(s.investments, next) }));
        },
        removeInvestment(id) {
          find(get().investments, id, 'Investimento');
          const today = systemToday();
          set((s) => ({
            investments: without(s.investments, id),
            // A meta guarda o último valor e onde o dinheiro estava.
            goals: s.goals.map((g) => {
              if (g.investmentId !== id) return g;
              const { goal: { investmentId: _, ...rest }, plan } = liveGoal(g, today, s);
              return check.goal({ ...rest, plan: { ...g.plan, place: plan.place } });
            }),
          }));
        },

        addAsset(a) {
          const next = check.asset({ ...a, id: newId() });
          set((s) => ({ assets: [...s.assets, next] }));
          return next.id;
        },
        updateAsset(id, patch) { set((s) => ({ assets: replace(s.assets, check.asset({ ...find(s.assets, id, 'Bem'), ...patch, id })) })); },
        removeAsset(id) { set((s) => ({ assets: without(s.assets, find(s.assets, id, 'Bem').id) })); },
        addDebt(d) {
          const next = check.debt({ ...d, id: newId() });
          set((s) => ({ debts: [...s.debts, next] }));
          return next.id;
        },
        updateDebt(id, patch) { set((s) => ({ debts: replace(s.debts, check.debt({ ...find(s.debts, id, 'Dívida'), ...patch, id })) })); },
        payDebtInstallment(id, accountId) {
          const s = get();
          const today = systemToday();
          const target = find(s.debts, id, 'Dívida');
          accountOpen(accountId);
          if (target.balance <= 0) check.fail('Esta dívida já está quitada.');
          if (target.monthlyPayment <= 0) check.fail('Informe o valor da parcela antes de registrar o pagamento.');
          if (debtPaidIn(s.transactions, id, monthOf(today))) check.fail('A parcela deste mês já foi registrada.');
          const { amount, principal } = splitDebtPayment(target);
          const t = check.transaction({
            id: newId(), type: 'despesa', amount, date: today, description: `Parcela ${target.name}`.slice(0, 120),
            categoryId: debtCategory(target, s.rules), accountId, method: 'boleto', recurrence: 'nenhuma', source: 'manual',
            externalId: debtPaymentId(id, monthOf(today), principal),
          });
          set({ transactions: [...s.transactions, t], debts: replace(s.debts, check.debt(settleDebt(target, principal, 1))) });
          return t.id;
        },
        removeDebt(id) { set((s) => ({ debts: without(s.debts, find(s.debts, id, 'Dívida').id) })); },

        addScheduled(x) {
          const next = check.scheduled({ doneDates: [], ...x, id: newId() });
          if (next.accountId) accountOpen(next.accountId);
          set((s) => ({ scheduled: [...s.scheduled, next] }));
          return next.id;
        },
        updateScheduled(id, patch) {
          const next = check.scheduled({ ...find(get().scheduled, id, 'Compromisso'), ...patch, id });
          if (next.accountId) accountExists(next.accountId);
          set((s) => ({ scheduled: replace(s.scheduled, next) }));
        },
        removeScheduled(id) { set((s) => ({ scheduled: without(s.scheduled, find(s.scheduled, id, 'Compromisso').id) })); },
        skipScheduled(id, date) {
          const item = find(get().scheduled, id, 'Compromisso');
          if (item.recurrence === 'nenhuma') { get().removeScheduled(id); return; }
          if (!occurrences(item, date, date).length) check.fail('O compromisso não ocorre nessa data.');
          if (item.doneDates.includes(date)) check.fail('Este já foi concluído. Desmarque antes de excluir.');
          set((s) => ({ scheduled: replace(s.scheduled, { ...item, skipDates: [...item.skipDates ?? [], date].sort() }) }));
        },
        toggleScheduledDone(id, date) {
          const s = get();
          const today = systemToday();
          const item = find(s.scheduled, id, 'Compromisso');
          if (!occurrences(item, date, date).length) check.fail('O compromisso não ocorre nessa data.');
          const externalId = scheduledTransactionId(id, date);
          if (item.doneDates.includes(date)) {
            set({
              scheduled: replace(s.scheduled, { ...item, doneDates: item.doneDates.filter((d) => d !== date) }),
              transactions: s.transactions.filter((t) => t.externalId !== externalId),
            });
            return;
          }
          const type = item.type === 'receber' ? 'receita' : 'despesa';
          const accountId = item.accountId ?? s.accounts.find((a) => !a.archived && a.kind !== 'poupanca')?.id;
          const paidOn = minDate(date, today);
          // Se o extrato já trouxe o lançamento, concluir não pode contá-lo de novo.
          const exists = s.transactions.some((t) => t.type === type && t.amount === item.amount && t.accountId === accountId && Math.abs(diffDays(t.date, date)) <= 5);
          const created = accountId && !exists ? [check.transaction({
            id: newId(), type, amount: item.amount, date: paidOn, description: item.title, accountId, method: 'outro', recurrence: 'nenhuma', source: 'manual', externalId, autoCategorized: true,
            categoryId: scheduledCategory(item, s.rules),
          })] : [];
          set({ scheduled: replace(s.scheduled, { ...item, doneDates: [...item.doneDates, date].sort() }), transactions: [...s.transactions, ...created] });
        },

        addCategory(c) {
          const s = get();
          if (s.categories.length >= MAX_CUSTOM_CATEGORIES) check.fail(`O limite é de ${MAX_CUSTOM_CATEGORIES} categorias suas.`);
          const next = freeName(check.category({ ...c, id: `${CUSTOM_PREFIX}${newId()}` }));
          set({ categories: [...s.categories, next] });
          return next.id;
        },
        updateCategory(id, patch) {
          const before = find(get().categories, id, 'Categoria');
          const next = freeName(check.category({ ...before, ...patch, id, kind: before.kind }));
          set((s) => ({ categories: replace(s.categories, next) }));
        },
        removeCategory(id, to) {
          const s = get();
          const gone = find(s.categories, id, 'Categoria');
          if (to === id || !allCategories(gone.kind).some((c) => c.id === to) || to === INVESTMENT_CATEGORY) check.fail('Escolha para onde vão as movimentações.');
          let moved = 0;
          const transactions = s.transactions.map((t) => (t.categoryId === id ? (moved++, { ...t, categoryId: to }) : t));
          set({
            categories: without(s.categories, id), transactions: moved ? transactions : s.transactions,
            budgets: s.budgets.filter((b) => b.categoryId !== id), rules: s.rules.filter((r) => r.categoryId !== id),
            scheduled: s.scheduled.map((x) => (x.categoryId === id ? { ...x, categoryId: to } : x)), debts: s.debts.map((x) => (x.categoryId === id ? { ...x, categoryId: to } : x)),
          });
          return moved;
        },
        moveToCategories(moves) {
          const s = get();
          const to = new Map(moves.flatMap((m) => m.ids.map((id) => [id, m.categoryId] as const)));
          let moved = 0;
          const transactions = s.transactions.map((t) => {
            const categoryId = to.get(t.id);
            if (!categoryId || categoryId === t.categoryId || t.type === 'transferencia' || hasFixedCategory(t) || categoryById(categoryId).kind !== t.type) return t;
            moved++;
            return check.transaction({ ...t, categoryId });
          });
          if (moved) set({ transactions });
          return moved;
        },
        removeRule(id) { set((s) => ({ rules: without(s.rules, find(s.rules, id, 'Regra').id) })); },

        async connectInstitution(institutionId) {
          if (!INSTITUTIONS.some((i) => i.id === institutionId && i.id !== 'outra')) check.fail('Instituição não disponível.');
          if (get().connections.some((c) => c.institutionId === institutionId && c.status !== 'expirada')) check.fail('Esta instituição já está conectada.');
          const id = newId();
          set((s) => ({
            connections: [...s.connections.filter((c) => c.institutionId !== institutionId), { id, institutionId, status: 'sincronizando', permissions: [], demo: provider.demo }],
          }));
          try {
            const consent = await provider.requestConsent(institutionId, systemToday());
            set((s) => ({ connections: s.connections.map((c) => (c.id === id ? { ...c, permissions: consent.permissions, consentExpires: consent.expires } : c)) }));
            await pull(id, institutionId);
          } catch {
            setStatus(id, 'erro');
            check.fail('Não foi possível conectar agora. Tente novamente.');
          }
        },
        async syncConnection(id) {
          const c = find(get().connections, id, 'Conexão');
          if (c.status === 'sincronizando') return;
          if (c.consentExpires && c.consentExpires < systemToday()) {
            set((s) => ({ connections: s.connections.map((x) => (x.id === id ? { ...x, status: 'expirada' as const } : x)) }));
            check.fail('O consentimento expirou. Conecte a instituição de novo.');
          }
          setStatus(id, 'sincronizando');
          try {
            // As conexões dos dados de exemplo já trazem suas contas; não há o que buscar.
            if (id.startsWith('demo-')) {
              await new Promise((r) => { setTimeout(r, 900); });
              set((s) => ({ connections: s.connections.map((x) => (x.id === id ? { ...x, status: 'ativa' as const, lastSync: new Date().toISOString() } : x)) }));
            } else await pull(id, c.institutionId);
          } catch {
            setStatus(id, 'erro');
            check.fail('Não foi possível sincronizar agora. Tente novamente.');
          }
        },
        disconnect(id) {
          const s = get();
          const c = find(s.connections, id, 'Conexão');
          const own = new Set(s.accounts.filter((a) => a.id.startsWith(`${id}/`)).map((a) => a.id));
          const drop = c.demo ? own : new Set<ID>();
          void provider.revoke(id).catch(() => {});
          set({
            connections: without(s.connections, id),
            accounts: s.accounts.filter((a) => !drop.has(a.id)).map((a) => (own.has(a.id) || (a.source === 'openfinance' && a.institutionId === c.institutionId) ? { ...a, source: 'manual' as const } : a)),
            transactions: s.transactions.filter((t) => !(t.accountId && drop.has(t.accountId)) && !(t.toAccountId && drop.has(t.toAccountId))),
            cards: s.cards.map((x) => (x.paymentAccountId && drop.has(x.paymentAccountId) ? { ...x, paymentAccountId: undefined } : x)),
            scheduled: s.scheduled.map((x) => (x.accountId && drop.has(x.accountId) ? { ...x, accountId: undefined } : x)),
          });
        },

        setProfile(patch) { set((s) => ({ profile: check.profile({ ...s.profile, ...patch }) })); },
        setSettings(patch) { set((s) => ({ settings: check.settings({ ...s.settings, ...patch }) })); },
        savePlan(patch) {
          personalOnly(get(), 'montar o seu plano');
          set((s) => ({ profile: check.profile({ ...s.profile, plan: { status: 'andamento', step: 'casa', answers: emptyAnswers(), refs: {}, ...s.profile.plan, ...patch } }) }));
        },
        applyPlan(style, groups) {
          const s = get();
          personalOnly(s, 'usar o plano');
          const plan = s.profile.plan ?? check.fail('Responda às perguntas antes de usar o plano.');
          const today = systemToday();
          const { patch, refs } = planResult(s, plan.answers, style, new Set(groups), plan.refs, today, newId);
          set({
            accounts: patch.accounts.map(check.account), investments: patch.investments.map(check.investment), debts: patch.debts.map(check.debt), goals: patch.goals.map(check.goal),
            scheduled: patch.scheduled.map(check.scheduled), budgets: patch.budgets.map(check.budget),
            profile: check.profile({ ...s.profile, plan: { ...plan, status: 'pronto', step: 'casa', style, doneAt: today, refs } }),
          });
        },

        importTransactions(preview) {
          const s = get();
          const r = applyImport(s, preview, newId);
          set({ transactions: r.transactions, paidInvoices: r.paidInvoices });
          return r.count;
        },

        startEmpty(name) { personalOnly(get(), 'começar do zero'); set((s) => ({ ...emptyData(systemToday()), link: s.link, rates: s.rates, settings: s.settings, profile: check.profile({ name, onboarded: true, photo: s.profile.photo }) })); },
        loadDemo(name) { set((s) => ({ ...demoData(systemToday(), name?.trim() || undefined), link: null, shelf: [], rates: s.rates, settings: s.settings })); },
        restoreBackup(json) {
          // Em um espaço de várias pessoas, o arquivo de uma apagaria o que as outras registraram.
          personalOnly(get(), 'restaurar um backup');
          const data = parseBackup(json);
          // O bloqueio vale para este aparelho: um backup não pode desligá-lo nem ligá-lo.
          // O tutorial também: restaurar não é motivo para começar de novo.
          set((s) => ({ ...data, link: data.demo ? null : s.link, shelf: data.demo ? [] : s.shelf, rates: s.rates, settings: { ...data.settings, appLock: s.settings.appLock, tutorial: data.settings.tutorial ?? s.settings.tutorial } }));
        },
        eraseAll() {
          set((s) => ({ ...emptyData(systemToday()), link: null, shelf: [], rates: s.rates }));
          void financeStorage.purge(STORAGE_KEY);
        },
      }, get);
    },
    {
      name: STORAGE_KEY,
      version: SCHEMA_VERSION,
      storage: financeStorage,
      partialize: (s) => ({ ...pickData(s), link: s.link, shelf: s.shelf }),
      migrate: (state, from) => migrate(state, from) as FinanceStore,
      merge: (saved, current) => ({ ...current, ...(saved as Partial<FinanceData> | undefined), rates: newestRates((saved as Partial<FinanceData> | undefined)?.rates) }),
      onRehydrateStorage: () => (state) => { if (state) roll(); },
    },
  ),
);

// Antes de qualquer tela saber da mudança: nomes e cores são consultados durante os cálculos.
useFinance.subscribe((s) => setCustomCategories(s.categories));

/** Próximas ocorrências de um lançamento recorrente em conta. No cartão elas já virão na fatura. */
function followUps(t: Transaction, s: FinanceData): ScheduledItem[] {
  if (t.recurrence === 'nenhuma' || t.cardId || !t.accountId || t.type === 'transferencia') return [];
  const same = (title: string) => normalizeText(title) === normalizeText(t.description);
  if (s.scheduled.some((x) => same(x.title))) return [];
  const type = t.type === 'receita' ? 'receber' : t.categoryId === INVESTMENT_CATEGORY ? 'aplicacao' : 'pagar';
  // A categoria só fica gravada quando difere da sugerida: assim as regras aprendidas depois continuam valendo.
  const categoryId = scheduledCategory({ title: t.description, type }, s.rules) === t.categoryId ? undefined : t.categoryId;
  // A série começa na data original, já concluída: dia 31 continua sendo dia 31 e este lançamento não conta de novo.
  return [check.scheduled({
    id: newId(), title: t.description, type, categoryId,
    amount: t.amount, date: t.date, recurrence: t.recurrence, accountId: t.accountId, doneDates: [t.date],
  })];
}

/** Fecha o retrato patrimonial dos meses que viraram. */
export function roll(): void {
  const s = useFinance.getState();
  if (s.link?.space?.access === 'ver') return;
  const investments = stampValues(s.investments, systemToday());
  if (investments !== s.investments) useFinance.setState({ investments });
  const next = rollSnapshots(s, systemToday());
  if (next !== s.netWorthHistory) useFinance.setState({ netWorthHistory: next });
}
if (typeof window !== 'undefined') subscribeToday(roll);

export function useHydrated(): boolean {
  return useSyncExternalStore(
    (l) => useFinance.persist.onFinishHydration(l),
    () => useFinance.persist.hasHydrated(),
    () => false,
  );
}

export const flushStorage = (): Promise<void> => financeStorage.flush();
