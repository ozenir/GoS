import type {
  Account, AppSettings, AssetClass, Budget, Category, CategoryRule, Connection, CreditCard, Debt, FinanceData, Goal, GoalPlace, GoalPlan, Investment, NetWorthSnapshot, PhysicalAsset,
  ScheduledItem, Transaction, UserProfile,
} from '../types';
import { categoryById, COLOR_SLOTS, isCategoryId, isCustomId, TRANSFER_CATEGORY_ID } from './categories';
import { isDateISO, isMonthISO } from './dates';
import { MAX_CENTS } from './money';
import { planState } from './plan/check';
import { OFFICIAL_RATES } from './rates-table';

/**
 * Validadores usados tanto pelas ações do store quanto pela restauração de backup.
 * Cada um devolve um objeto novo só com os campos conhecidos.
 */
export const fail = (message: string): never => { throw new Error(message); };

type Raw = Record<string, unknown>;
const obj = (v: unknown, label: string): Raw =>
  (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Raw) : fail(`${label}: formato inválido.`));

export function text(v: unknown, label: string, max = 200): string {
  if (typeof v !== 'string' || !v.trim()) return fail(`Informe ${label}.`);
  return v.trim().slice(0, max);
}
export function cents(v: unknown, label: string, opts: { min?: number } = {}): number {
  const min = opts.min ?? 0;
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || Math.abs(v) > MAX_CENTS) return fail(`Informe um valor válido para ${label}.`);
  if (v < min) return fail(min === 1 ? `${cap(label)} precisa ser maior que zero.` : `${cap(label)} não pode ser negativo.`);
  return v;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export function date(v: unknown, label: string): string {
  return isDateISO(v) && v >= '1950-01-01' && v <= '2150-12-31' ? v : fail(`Informe uma data válida para ${label}.`);
}
const oneOf = <T extends string>(v: unknown, options: readonly T[], label: string): T =>
  (options.includes(v as T) ? (v as T) : fail(`${cap(label)}: opção inválida.`));
const int = (v: unknown, min: number, max: number, label: string): number =>
  (typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max ? v : fail(`${cap(label)} deve ficar entre ${min} e ${max}.`));
const finite = (v: unknown, min: number, max: number, label: string): number =>
  (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : fail(`Informe um valor válido para ${label}.`));
const bool = (v: unknown, label: string): boolean => (typeof v === 'boolean' ? v : fail(`${cap(label)}: valor inválido.`));
const id = (v: unknown): string => (typeof v === 'string' && v.length > 0 && v.length <= 200 ? v : fail('Identificador inválido.'));
const list = <T>(v: unknown, label: string, item: (x: unknown) => T): T[] =>
  (Array.isArray(v) ? v.map(item) : fail(`${cap(label)}: lista inválida.`));
const clean = <T extends object>(o: T): T => {
  for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k];
  return o;
};
const opt = <T>(v: unknown, f: (x: unknown) => T): T | undefined => (v === undefined || v === null || v === '' ? undefined : f(v));

const RECURRENCES = ['nenhuma', 'semanal', 'mensal', 'anual'] as const;
const SOURCES = ['manual', 'arquivo', 'openfinance'] as const;

export function account(v: unknown): Account {
  const o = obj(v, 'Conta');
  return clean({
    id: id(o.id), name: text(o.name, 'o nome da conta', 60), institutionId: text(o.institutionId, 'a instituição', 60),
    kind: oneOf(o.kind, ['corrente', 'poupanca', 'pagamento', 'dinheiro'], 'tipo de conta'),
    openingBalance: cents(o.openingBalance, 'o saldo inicial', { min: -MAX_CENTS }),
    source: oneOf(o.source, SOURCES, 'origem'), archived: opt(o.archived, (x) => bool(x, 'arquivada')),
  });
}

export function card(v: unknown): CreditCard {
  const o = obj(v, 'Cartão');
  const last4 = typeof o.last4 === 'string' ? o.last4.trim() : '';
  if (!/^\d{4}$/.test(last4)) fail('Informe os 4 últimos dígitos do cartão.');
  return clean({
    id: id(o.id), name: text(o.name, 'o nome do cartão', 60), institutionId: text(o.institutionId, 'a instituição', 60),
    brand: oneOf(o.brand, ['visa', 'mastercard', 'elo', 'amex'], 'bandeira'), last4,
    limit: cents(o.limit, 'o limite', { min: 1 }), closingDay: int(o.closingDay, 1, 31, 'o dia de fechamento'),
    dueDay: int(o.dueDay, 1, 31, 'o dia de vencimento'), paymentAccountId: opt(o.paymentAccountId, id),
  });
}

export function transaction(v: unknown): Transaction {
  const o = obj(v, 'Transação');
  const type = oneOf(o.type, ['receita', 'despesa', 'transferencia'], 'tipo');
  const rawCategory = type === 'transferencia' ? TRANSFER_CATEGORY_ID : o.categoryId;
  if (typeof rawCategory !== 'string' || !isCategoryId(rawCategory)) return fail('Escolha uma categoria.');
  if (type !== 'transferencia' && rawCategory === TRANSFER_CATEGORY_ID) return fail('Escolha uma categoria.');
  if (type === 'despesa' && categoryById(rawCategory).kind !== 'despesa') return fail('Escolha uma categoria de despesa.');

  const cardId = opt(o.cardId, id);
  // Compra no cartão nunca carrega conta: é isso que impede debitar duas vezes.
  const accountId = cardId && type !== 'transferencia' ? undefined : opt(o.accountId, id);
  const toAccountId = type === 'transferencia' && !cardId ? opt(o.toAccountId, id) : undefined;
  if (type === 'transferencia') {
    if (!accountId && !toAccountId && !cardId) return fail('Escolha as contas da transferência.');
    if (accountId && accountId === toAccountId) return fail('Escolha contas diferentes para a transferência.');
  } else if (!cardId && !accountId) return fail('Escolha a conta ou o cartão.');

  const installment = opt(o.installment, (x) => {
    const i = obj(x, 'Parcela');
    const total = int(i.total, 1, 480, 'o total de parcelas');
    return { groupId: id(i.groupId), number: int(i.number, 1, total, 'a parcela'), total };
  });
  return clean({
    id: id(o.id), type, amount: cents(o.amount, 'o valor', { min: 1 }), date: date(o.date, 'a transação'),
    time: opt(o.time, (x) => (typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x) ? x : fail('Informe um horário válido.'))),
    description: typeof o.description === 'string' && o.description.trim() ? o.description.trim().slice(0, 200) : categoryById(rawCategory).name,
    merchant: opt(o.merchant, (x) => text(x, 'o estabelecimento', 120)),
    categoryId: rawCategory, accountId, toAccountId, cardId,
    method: oneOf(o.method, ['pix', 'debito', 'credito', 'boleto', 'ted', 'dinheiro', 'outro'], 'forma de pagamento'),
    recurrence: oneOf(o.recurrence, RECURRENCES, 'recorrência'), installment,
    attachmentUri: opt(o.attachmentUri, (x) => text(x, 'o anexo', 2000)), notes: opt(o.notes, (x) => text(x, 'a observação', 2000)),
    source: oneOf(o.source, SOURCES, 'origem'), externalId: opt(o.externalId, (x) => text(x, 'o identificador', 200)),
    autoCategorized: opt(o.autoCategorized, (x) => bool(x, 'categorização')),
  });
}

const ASSET_CLASSES: AssetClass[] = ['cdb', 'tesouro', 'lci_lca', 'fundos', 'acoes', 'etf', 'fii', 'cripto', 'poupanca'];
function goalPlace(v: unknown): GoalPlace {
  const o = obj(v, 'Onde guardar');
  return clean({ assetClass: oneOf(o.assetClass, ASSET_CLASSES, 'tipo de aplicação'), rateLabel: opt(o.rateLabel, (x) => text(x, 'a taxa', 60)), institutionId: opt(o.institutionId, id) });
}

function goalPlan(v: unknown): Partial<GoalPlan> {
  const o = obj(v, 'Projeção da meta');
  return clean({
    inflation: opt(o.inflation, (x) => finite(x, 0, 1, 'a inflação')), yieldRate: opt(o.yieldRate, (x) => finite(x, 0, 1, 'o rendimento')), raise: opt(o.raise, (x) => finite(x, 0, 1, 'o reajuste')),
    price: opt(o.price, (x) => oneOf(x, ['inflacao', 'desvaloriza', 'fixo'], 'variação do preço')), depreciation: opt(o.depreciation, (x) => finite(x, 0, 0.9, 'a desvalorização')),
    place: opt(o.place, goalPlace), cdiLong: opt(o.cdiLong, (x) => finite(x, 0, 1, 'o CDI')),
  });
}

export function goal(v: unknown): Goal {
  const o = obj(v, 'Meta');
  return clean({
    id: id(o.id), name: text(o.name, 'o nome da meta', 80),
    kind: oneOf(o.kind, ['reserva', 'imovel', 'veiculo', 'viagem', 'independencia', 'patrimonio', 'outro'], 'tipo de meta'),
    target: cents(o.target, 'o valor desejado', { min: 1 }), saved: cents(o.saved, 'o valor acumulado'), deadline: date(o.deadline, 'o prazo'),
    monthlyContribution: cents(o.monthlyContribution, 'o aporte mensal'), createdAt: date(o.createdAt, 'a criação'),
    later: opt(o.later, (x) => { const l = obj(x, 'Próximo aporte'); return { from: date(l.from, 'o início do próximo aporte'), monthly: cents(l.monthly, 'o próximo aporte') }; }),
    plan: opt(o.plan, goalPlan), investmentId: opt(o.investmentId, id),
  });
}

export function investment(v: unknown): Investment {
  const o = obj(v, 'Investimento');
  const history = list(o.history, 'histórico', (x) => {
    const h = obj(x, 'Histórico');
    return {
      month: isMonthISO(h.month) ? h.month : fail('Histórico: mês inválido.'), value: cents(h.value, 'o histórico'),
      contribution: cents(h.contribution, 'o aporte', { min: -MAX_CENTS }), income: cents(h.income, 'o rendimento', { min: -MAX_CENTS }),
    };
  }).sort((a, b) => (a.month < b.month ? -1 : 1));
  if (history.some((h, i) => i > 0 && h.month === history[i - 1].month)) return fail('Histórico: há meses repetidos.');
  return clean({
    id: id(o.id), name: text(o.name, 'o nome do investimento', 80),
    assetClass: oneOf(o.assetClass, ASSET_CLASSES, 'tipo de ativo'),
    institutionId: text(o.institutionId, 'a instituição', 60), invested: cents(o.invested, 'o valor aplicado'), startDate: date(o.startDate, 'a aplicação'),
    rateLabel: opt(o.rateLabel, (x) => text(x, 'a taxa', 80)), maturity: opt(o.maturity, (x) => date(x, 'o vencimento')),
    liquidity: oneOf(o.liquidity, ['diaria', 'vencimento', 'd1', 'd2', 'd30'], 'liquidez'), taxes: cents(o.taxes, 'os impostos'),
    currentValue: cents(o.currentValue, 'o valor atualizado'), history, valuedAt: opt(o.valuedAt, (x) => date(x, 'a atualização')),
    flows: opt(o.flows, (v) => list(v, 'aportes', (x) => {
      const f = obj(x, 'Aporte');
      return clean({ id: id(f.id), date: date(f.date, 'o aporte'), amount: cents(f.amount, 'o aporte', { min: -MAX_CENTS }), cost: opt(f.cost, (c) => cents(c, 'o resgate')) });
    })),
  });
}

export function asset(v: unknown): PhysicalAsset {
  const o = obj(v, 'Bem');
  return { id: id(o.id), name: text(o.name, 'o nome do bem', 80), kind: oneOf(o.kind, ['imovel', 'veiculo', 'outro'], 'tipo de bem'), value: cents(o.value, 'o valor') };
}

const ownCategory = (v: unknown): string => (typeof v === 'string' && isCategoryId(v) && v !== TRANSFER_CATEGORY_ID ? v : fail('Escolha uma categoria.'));

export function debt(v: unknown): Debt {
  const o = obj(v, 'Dívida');
  return clean({
    id: id(o.id), name: text(o.name, 'o nome da dívida', 80), kind: oneOf(o.kind, ['financiamento', 'emprestimo', 'consignado', 'outro'], 'tipo de dívida'),
    balance: cents(o.balance, 'o saldo devedor'), monthlyPayment: cents(o.monthlyPayment, 'a parcela'),
    monthlyRate: finite(o.monthlyRate, 0, 1, 'a taxa de juros'), remainingInstallments: int(o.remainingInstallments, 0, 600, 'as parcelas restantes'),
    dueDay: int(o.dueDay, 1, 31, 'o dia de vencimento'), categoryId: opt(o.categoryId, ownCategory),
  });
}

export function scheduled(v: unknown): ScheduledItem {
  const o = obj(v, 'Compromisso');
  return clean({
    id: id(o.id), title: text(o.title, 'o título', 80), type: oneOf(o.type, ['pagar', 'receber', 'aplicacao'], 'tipo de compromisso'),
    amount: cents(o.amount, 'o valor', { min: 1 }), date: date(o.date, 'o compromisso'), recurrence: oneOf(o.recurrence, RECURRENCES, 'recorrência'),
    accountId: opt(o.accountId, id), doneDates: list(o.doneDates ?? [], 'datas concluídas', (x) => date(x, 'a conclusão')),
    skipDates: opt(o.skipDates, (v) => list(v, 'datas excluídas', (x) => date(x, 'a exclusão'))), categoryId: opt(o.categoryId, ownCategory),
  });
}

export function budget(v: unknown): Budget {
  const o = obj(v, 'Orçamento');
  const categoryId = typeof o.categoryId === 'string' ? o.categoryId : '';
  if (!isCategoryId(categoryId) || categoryById(categoryId).kind !== 'despesa' || categoryId === TRANSFER_CATEGORY_ID) return fail('Escolha uma categoria de despesa.');
  if (categoryId === 'investimentos') return fail('Aportes não são despesa. Para planejá-los, crie uma meta.');
  return { categoryId, amount: cents(o.amount, 'o orçamento') };
}

export function category(v: unknown): Category {
  const o = obj(v, 'Categoria');
  return {
    id: typeof o.id === 'string' && isCustomId(o.id) ? id(o.id) : fail('Categoria: identificador inválido.'), name: text(o.name, 'o nome da categoria', 30),
    kind: oneOf(o.kind, ['despesa', 'receita'], 'tipo de categoria'),
    icon: typeof o.icon === 'string' && /^[a-z0-9-]{1,40}$/.test(o.icon) ? o.icon : 'tag', colorSlot: int(o.colorSlot, 0, COLOR_SLOTS - 1, 'a cor'),
  };
}

export function rule(v: unknown): CategoryRule {
  const o = obj(v, 'Regra');
  const categoryId = typeof o.categoryId === 'string' && isCategoryId(o.categoryId) ? o.categoryId : fail('Regra: categoria inválida.');
  return { id: id(o.id), pattern: text(o.pattern, 'o padrão', 200), categoryId, learned: bool(o.learned, 'regra') };
}

export function connection(v: unknown): Connection {
  const o = obj(v, 'Conexão');
  return clean({
    id: id(o.id), institutionId: text(o.institutionId, 'a instituição', 60), status: oneOf(o.status, ['ativa', 'sincronizando', 'expirada', 'erro'], 'situação'),
    lastSync: opt(o.lastSync, (x) => (typeof x === 'string' && !Number.isNaN(Date.parse(x)) ? x : fail('Conexão: data inválida.'))),
    consentExpires: opt(o.consentExpires, (x) => date(x, 'o consentimento')), permissions: list(o.permissions, 'permissões', (x) => text(x, 'a permissão')), demo: bool(o.demo, 'demonstração'),
  });
}

export function snapshot(v: unknown): NetWorthSnapshot {
  const o = obj(v, 'Patrimônio');
  const s = {
    month: isMonthISO(o.month) ? o.month : fail('Patrimônio: mês inválido.'), assets: cents(o.assets, 'os ativos', { min: -MAX_CENTS }),
    liabilities: cents(o.liabilities, 'as dívidas', { min: -MAX_CENTS }), net: cents(o.net, 'o patrimônio', { min: -MAX_CENTS }), invested: cents(o.invested, 'os investimentos', { min: -MAX_CENTS }),
  };
  return s.assets - s.liabilities === s.net ? s : fail('Patrimônio: valores inconsistentes.');
}

export function settings(v: unknown): AppSettings {
  const o = obj(v, 'Ajustes');
  const base = { hideValues: bool(o.hideValues, 'ocultar valores'), theme: oneOf(o.theme, ['system', 'light', 'dark'], 'tema'), appLock: bool(o.appLock, 'bloqueio') };
  // Progresso do tutorial não é dado financeiro: se vier estragado, só é ignorado.
  if (!Array.isArray(o.tutorial)) return base;
  return { ...base, tutorial: [...new Set(o.tutorial.filter((x): x is string => typeof x === 'string' && x.length <= 24))].slice(0, 20) };
}
export function profile(v: unknown): UserProfile {
  const o = obj(v, 'Perfil');
  const plan = planState(o.plan);
  const base = { name: typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '', onboarded: bool(o.onboarded, 'perfil'), ...(plan ? { plan } : {}) };
  if (o.photo === undefined || o.photo === null) return base;
  // Só imagem embutida: um backup alterado não pode fazer o app buscar um endereço externo.
  if (typeof o.photo !== 'string' || o.photo.length > 400_000 || !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(o.photo)) return fail('A foto do perfil é inválida.');
  return { ...base, photo: o.photo };
}

/** Toda referência precisa existir. Cartão removido é exceção: suas compras ficam no histórico de gastos. */
export function references(t: Transaction, data: Pick<FinanceData, 'accounts' | 'cards'>, strictCard = true): Transaction {
  const has = (x?: string) => x === undefined || data.accounts.some((a) => a.id === x);
  if (!has(t.accountId) || !has(t.toAccountId)) return fail('A conta escolhida não existe mais.');
  if (strictCard && t.cardId && !data.cards.some((c) => c.id === t.cardId)) return fail('O cartão escolhido não existe mais.');
  return t;
}

function uniqueIds<T extends { id: string }>(items: T[], label: string): T[] {
  if (new Set(items.map((i) => i.id)).size !== items.length) fail(`${label}: há itens repetidos.`);
  return items;
}

export function financeData(v: unknown): FinanceData {
  const o = obj(v, 'Backup');
  const data: FinanceData = {
    schemaVersion: int(o.schemaVersion, 1, 1000, 'a versão'), demo: bool(o.demo, 'demonstração'), profile: profile(o.profile), settings: settings(o.settings),
    accounts: uniqueIds(list(o.accounts, 'contas', account), 'Contas'), cards: uniqueIds(list(o.cards, 'cartões', card), 'Cartões'),
    paidInvoices: list(o.paidInvoices, 'faturas pagas', (x) => (typeof x === 'string' && /^.+:\d{4}-\d{2}$/.test(x) ? x : fail('Faturas pagas: valor inválido.'))),
    transactions: uniqueIds(list(o.transactions, 'transações', transaction), 'Transações'), categories: uniqueIds(list(o.categories ?? [], 'categorias', category), 'Categorias'), rules: uniqueIds(list(o.rules, 'regras', rule), 'Regras'),
    budgets: list(o.budgets, 'orçamentos', budget), goals: uniqueIds(list(o.goals, 'metas', goal), 'Metas'),
    investments: uniqueIds(list(o.investments, 'investimentos', investment), 'Investimentos'), assets: uniqueIds(list(o.assets, 'bens', asset), 'Bens'),
    debts: uniqueIds(list(o.debts, 'dívidas', debt), 'Dívidas'), scheduled: uniqueIds(list(o.scheduled, 'compromissos', scheduled), 'Compromissos'),
    connections: uniqueIds(list(o.connections, 'conexões', connection), 'Conexões'), netWorthHistory: list(o.netWorthHistory, 'histórico patrimonial', snapshot),
    // Taxas são públicas, não dados da pessoa: o app usa as que tem, e não as do dia do backup.
    rates: OFFICIAL_RATES,
  };
  if (new Set(data.budgets.map((b) => b.categoryId)).size !== data.budgets.length) fail('Orçamentos: há categorias repetidas.');
  for (const t of data.transactions) references(t, data, false);
  return data;
}
