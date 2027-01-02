import type { Cents, DateISO, FinanceData, ID, MarketRates, PlanAnswers, PlanDebt, PlanDebtKind, PlanGoal, PlanJob, PlanState } from '../../types';
import { categoryById, INVESTMENT_CATEGORY } from '../categories';
import { debtCategory } from '../categorize';
import { addMonths, fullMonthsBetween, monthEnd, monthStart } from '../dates';
import { liveGoal, monthlySalary } from '../goals';
import { categoryTotals, fullMonthsWithData } from '../ledger';
import { roundCents, sum, sumBy } from '../money';
import { OFFICIAL_RATES } from '../rates-table';

export const emptyAnswers = (): PlanAnswers => ({
  adults: 1, kids: 0, pets: 0, moves: [], income: 0, incomeHigh: 0, payDay: 5, extra: 0, balance: 0, saved: 0,
  spend: {}, guessed: [], yearly: 0, debts: [], goals: [], leaks: [], keep: [], edits: {},
});

/** Trabalhos em que o valor muda de um mês para o outro. */
export const varies = (job?: PlanJob): boolean => job === 'autonomo' || job === 'empresario';

// ───────────── Roteiro ─────────────

export const PLAN_STEPS = [
  'casa', 'moradia', 'locomocao', 'trabalho', 'renda', 'extra', 'conta', 'guardado', 'gastos_casa', 'gastos_cuidado', 'gastos_vida', 'ano', 'dividas', 'metas',
  'fim_do_mes', 'escapa', 'fica', 'ritmo', 'diagnostico', 'propostas', 'confirmar',
] as const;
export type PlanStep = (typeof PLAN_STEPS)[number];
/** As três últimas são o resultado, não perguntas. */
export const RESULT_STEPS: readonly PlanStep[] = ['diagnostico', 'propostas', 'confirmar'];

/** Só o que faz sentido para quem respondeu até aqui. Quem já tem conta no app não a cadastra de novo. */
export const planSteps = (a: PlanAnswers, hasAccounts = false): PlanStep[] => PLAN_STEPS.filter((s) => {
  if (s === 'conta') return !hasAccounts;
  if (s === 'renda') return a.job !== 'sem_renda';
  // Sem gasto nessas categorias não há o que perguntar sobre hábitos.
  if (s === 'escapa' || s === 'fica') return HABITS.some((c) => (a.spend[c] ?? 0) > 0);
  return true;
});

/** O que falta responder no passo, na língua da pessoa. null: pode seguir. */
export function missing(step: PlanStep, a: PlanAnswers): string | null {
  switch (step) {
    case 'moradia': return a.home ? null : 'Escolha onde você mora.';
    case 'locomocao': return a.moves.length ? null : 'Escolha pelo menos um jeito de se locomover.';
    case 'trabalho': return a.job ? null : 'Escolha de onde vem sua renda.';
    case 'renda':
      if (a.income <= 0) return 'Informe quanto entra por mês.';
      return varies(a.job) && a.incomeHigh > 0 && a.incomeHigh < a.income ? 'O mês bom precisa ser maior que o mês fraco.' : null;
    case 'extra':
      if (!a.extraKind) return 'Escolha uma das opções.';
      return a.extraKind !== 'nao' && a.extra <= 0 ? 'Informe o valor da renda extra.' : null;
    case 'conta': return a.balance > 0 && !a.bank ? 'Escolha o banco dessa conta.' : null;
    case 'guardado': return a.saved > 0 && !a.savedAt ? 'Escolha onde esse dinheiro está.' : null;
    case 'gastos_casa': return a.spend.mercado || a.spend.contas || a.spend.moradia ? null : 'Informe ao menos um gasto da casa ou use as estimativas.';
    case 'dividas':
      if (a.debts.some((d) => d.balance <= 0)) return 'Informe quanto falta pagar em cada dívida.';
      return a.debts.some((d) => !isOpenEnded(d.kind) && (d.payment <= 0 || !d.left)) ? 'Informe a parcela e quantas faltam.' : null;
    case 'metas': return a.goals.some((g) => g.target <= 0) ? 'Informe quanto custa cada objetivo.' : a.goals.some((g) => g.saved >= g.target) ? 'O valor já guardado cobre o objetivo inteiro.' : null;
    case 'fim_do_mes': return a.monthEnd ? null : 'Escolha a opção mais parecida com o seu mês.';
    case 'ritmo': return a.pace ? null : 'Escolha um ritmo. Dá para comparar os três no final.';
    default: return null;
  }
}

// ───────────── Gastos ─────────────

/** O que a casa precisa para funcionar. O resto é escolha. */
export const ESSENTIAL: readonly string[] = ['moradia', 'contas', 'mercado', 'transporte', 'saude', 'farmacia', 'filhos', 'educacao', 'seguros', 'pet', 'impostos'];
export const HABITS: readonly string[] = ['alimentacao', 'compras', 'roupas', 'lazer', 'assinaturas', 'beleza', 'academia', 'presentes', 'viagem', 'mercado', 'transporte', 'outros'];

export function spendCategories(step: PlanStep, a: PlanAnswers): string[] {
  const kids = a.kids > 0;
  if (step === 'gastos_casa') return ['moradia', 'contas', 'mercado', ...(kids ? ['filhos', 'educacao'] : []), ...(a.pets > 0 ? ['pet'] : [])];
  if (step === 'gastos_cuidado') return ['transporte', 'saude', 'farmacia', 'seguros', ...(kids ? [] : ['educacao']), 'academia', 'beleza'];
  if (step === 'gastos_vida') return [...LIFE, ...Object.keys(a.spend).filter((c) => a.spend[c] > 0 && !ASKED.has(c))];
  return [];
}
const LIFE = ['alimentacao', 'lazer', 'compras', 'roupas', 'assinaturas', 'viagem', 'presentes', 'outros'];
/** As demais, como as criadas pela pessoa, só aparecem quando já houve gasto nelas. */
const ASKED: ReadonlySet<string> = new Set([...LIFE, 'moradia', 'contas', 'mercado', 'filhos', 'educacao', 'pet', 'transporte', 'saude', 'farmacia', 'seguros', 'academia', 'beleza']);
const DEBT_CATEGORIES: readonly string[] = ['financiamentos', 'emprestimos'];

/** O que entra todo mês com certeza: é sobre isto que o orçamento é montado. */
export const planIncome = (a: PlanAnswers): Cents => (a.job === 'sem_renda' ? 0 : a.income) + (a.extraKind === 'certa' ? a.extra : 0);

const TEN = 1000;
const tens = (v: number): Cents => Math.max(0, Math.round(v / TEN) * TEN);
/**
 * Ponto de partida para quem não sabe quanto gasta: uma fatia da renda, ajustada pela casa. São proporções de consultório,
 * não o gasto da pessoa, e a tela diz isso. Acima de R$ 10 mil a fatia cresce mais devagar, porque comida e luz não acompanham o salário.
 */
export function estimate(categoryId: string, a: PlanAnswers): Cents {
  const base = planIncome(a) || 200_000;
  const pay = Math.min(base, 1_000_000) + 0.35 * Math.max(0, base - 1_000_000);
  const others = Math.max(0, a.adults - 1) + a.kids;
  const of = (share: number) => tens(pay * share);
  const move = { carro: 0.09, moto: 0.055, app: 0.04, publico: 0.05, bike: 0.005 };
  switch (categoryId) {
    case 'moradia': return of({ aluguel: 0.25, financiada: 0.04, propria: 0.03, cedida: 0.04 }[a.home ?? 'aluguel']);
    case 'contas': return Math.max(tens(12_000 + 3000 * others), of(0.055 + 0.006 * others));
    case 'mercado': return Math.max(tens(35_000 + 18_000 * others), of(Math.min(0.24, 0.11 + 0.03 * others)));
    case 'transporte': {
      const parts = a.moves.map((m) => move[m]).sort((x, y) => y - x);
      return of((parts[0] ?? 0.05) + 0.4 * sum(parts.slice(1)));
    }
    case 'filhos': return a.kids ? of(Math.min(0.1, 0.035 * a.kids)) : 0;
    case 'educacao': return of(a.kids ? Math.min(0.12, 0.05 * a.kids) : a.job === 'estudante' ? 0.08 : 0.02);
    case 'pet': return a.pets ? of(Math.min(0.05, 0.015 + 0.01 * a.pets)) : 0;
    case 'saude': return of(Math.min(0.08, 0.03 + 0.01 * others));
    case 'farmacia': return of(0.015);
    case 'seguros': return a.moves.includes('carro') ? of(0.02) : 0;
    case 'academia': return of(0.015);
    case 'beleza': return of(0.015);
    case 'alimentacao': return of(0.05);
    case 'lazer': return of(0.035);
    case 'compras': return of(0.035);
    case 'roupas': return of(0.02);
    case 'assinaturas': return of(0.012);
    case 'viagem': return of(0.015);
    case 'presentes': return of(0.01);
    case 'outros': return of(0.02);
    default: return 0;
  }
}

/** Completa só o que está em branco. */
export function fillEstimates(step: PlanStep, a: PlanAnswers): Pick<PlanAnswers, 'spend' | 'guessed'> {
  const spend = { ...a.spend };
  const guessed = new Set(a.guessed);
  // O que a pessoa informou manda. As estimativas se apertam para caber no que resta, sem inventar um mês no vermelho.
  const open = PLAN_STEPS.flatMap((s) => spendCategories(s, a)).filter((c) => !spend[c] || guessed.has(c));
  const told = sum(Object.entries(activeSpend(a)).filter(([c]) => !guessed.has(c)).map(([, v]) => v));
  const usual = sum(open.map((c) => estimate(c, a)));
  const k = usual > 0 && planIncome(a) > 0 ? Math.min(1, Math.max(0.5, (planIncome(a) * 0.9 - told) / usual)) : 1;
  for (const c of spendCategories(step, a)) {
    if (spend[c]) continue;
    const v = tens(estimate(c, a) * k);
    if (v > 0) { spend[c] = v; guessed.add(c); }
  }
  return { spend, guessed: [...guessed] };
}

/** Quem mudou de resposta lá atrás não carrega gasto de uma pergunta que deixou de existir. */
export function activeSpend(a: PlanAnswers): Record<string, Cents> {
  return Object.fromEntries(Object.entries(a.spend).filter(([c, v]) => v > 0 && !(c === 'filhos' && !a.kids) && !(c === 'pet' && !a.pets)));
}

// ───────────── Dívidas ─────────────

/** Sem parcelas contadas: a pessoa paga quanto pode e o resto rola com juros. */
export const isOpenEnded = (k: PlanDebtKind): boolean => k === 'cartao' || k === 'cheque';
export const DEBT_NAMES: Record<PlanDebtKind, string> = {
  cartao: 'Cartão de crédito em atraso', parcelado: 'Fatura parcelada', cheque: 'Cheque especial', pessoal: 'Empréstimo pessoal', consignado: 'Empréstimo consignado',
  veiculo: 'Financiamento do veículo', imovel: 'Financiamento do imóvel', outro: 'Outra dívida',
};

/** Juros ao mês embutidos em n parcelas iguais. 0 quando as parcelas só devolvem o que falta. */
export function impliedRate(balance: Cents, payment: Cents, n: number): number | null {
  if (balance <= 0 || payment <= 0 || n < 1) return null;
  if (payment * n <= balance) return 0;
  const present = (r: number) => (payment * (1 - Math.pow(1 + r, -n))) / r;
  let lo = 1e-9;
  let hi = 1;
  if (present(hi) > balance) return null;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (present(mid) > balance) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export type RateSource = 'informada' | 'parcelas' | 'media';
export function debtRate(d: PlanDebt, rates?: Pick<MarketRates, 'credit'>): { rate: number; from: RateSource } {
  if (d.rate !== undefined) return { rate: d.rate, from: 'informada' };
  const own = isOpenEnded(d.kind) ? null : impliedRate(d.balance, d.payment, d.left ?? 0);
  if (own !== null) return { rate: own, from: 'parcelas' };
  const credit = (rates?.credit ?? OFFICIAL_RATES.credit!).monthly;
  return { rate: credit[d.kind === 'outro' ? 'pessoal' : d.kind], from: 'media' };
}

// ───────────── Quem já usa o app ─────────────

type Known = Pick<FinanceData, 'transactions' | 'debts' | 'goals' | 'accounts' | 'rules'>;
function fromHistory(data: Known, today: DateISO, before: PlanAnswers): PlanAnswers {
  const a = { ...before };
  const salary = monthlySalary(data.transactions, today);
  if (salary) a.income = salary;
  const months = fullMonthsWithData(data.transactions, today, 3);
  // Um mês só pode ter sido atípico.
  if (months.length >= 2) {
    const all = categoryTotals(data.transactions, monthStart(months[0]), monthEnd(months[months.length - 1]), 'despesa');
    const spend: Record<string, Cents> = { ...a.spend };
    for (const t of all) if (t.category.id !== INVESTMENT_CATEGORY && !DEBT_CATEGORIES.includes(t.category.id) && categoryById(t.category.id).kind === 'despesa') spend[t.category.id] = roundCents(t.total / months.length);
    // Parcela de dívida é perguntada à parte.
    for (const d of data.debts) delete spend[debtCategory(d, data.rules)];
    a.spend = spend;
    a.guessed = a.guessed.filter((c) => !spend[c]);
  }
  return a;
}

/** Dívidas e metas já registradas, no formato das respostas. */
function knownDebts(data: Pick<FinanceData, 'debts'>): PlanDebt[] {
  const kind = { financiamento: 'veiculo', emprestimo: 'pessoal', consignado: 'consignado', outro: 'outro' } as const;
  return data.debts.filter((d) => d.balance > 0).map((d) => ({
    id: d.id, kind: d.kind === 'financiamento' && /casa|im[oó]vel|apart|apê/i.test(d.name) ? 'imovel' : kind[d.kind],
    balance: d.balance, payment: d.monthlyPayment, left: Math.max(1, d.remainingInstallments), rate: d.monthlyRate, dueDay: d.dueDay,
  }));
}
const knownGoals = (data: Pick<FinanceData, 'goals'>, today: DateISO, own: readonly ID[]): PlanGoal[] =>
  data.goals.filter((g) => g.kind !== 'reserva' && g.saved < g.target && !own.includes(g.id)).map((g) => ({
    id: g.id, kind: g.kind, name: g.name, target: g.target, saved: g.saved, months: Math.max(1, Math.min(600, fullMonthsBetween(today, g.deadline))),
  }));

/**
 * As respostas de onde a conversa parte. O que o app já sabe vem preenchido para a pessoa conferir; no plano refeito,
 * dívidas e metas são as que existem agora, e não as que ela contou da outra vez.
 */
export function startAnswers(data: Known & Pick<FinanceData, 'investments' | 'rates'>, plan: PlanState | undefined, today: DateISO): PlanAnswers {
  if (plan?.status === 'andamento' && plan.step !== PLAN_STEPS[0]) return plan.answers;
  const refs = plan?.refs ?? {};
  const a = fromHistory(data, today, plan?.answers ?? emptyAnswers());
  const reserve = data.goals.find((g) => g.kind === 'reserva');
  const saved = reserve ? liveGoal(reserve, today, data).goal.saved : a.saved;
  return {
    ...a, edits: {}, saved, savedAt: saved > 0 ? a.savedAt ?? 'conta' : a.savedAt,
    debts: [...knownDebts(data), ...a.debts.filter((d) => !refs[`divida:${d.id}`] && !data.debts.some((x) => x.id === d.id))].slice(0, 12),
    goals: [...knownGoals(data, today, [refs['contas-ano'], refs.investir]), ...a.goals.filter((g) => !refs[`meta:${g.id}`] && !data.goals.some((x) => x.id === g.id))].slice(0, 10),
  };
}

export const totalDebt = (a: PlanAnswers): Cents => sumBy(a.debts, (d) => d.balance);
export const monthsAhead = (today: DateISO, n: number): DateISO => addMonths(today, Math.max(1, Math.min(600, Math.round(n))));
