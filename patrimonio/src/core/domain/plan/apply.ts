import type { Cents, DateISO, Debt, FinanceData, Goal, ID, PlanAnswers, PlanDebt, PlanStyle, ScheduledItem } from '../../types';
import { institutionById } from '../categories';
import { debtCategory } from '../categorize';
import { addMonths, dayInMonth, monthOf } from '../dates';
import { formatMonth } from '../format';
import { goalProgress } from '../goals';
import { openInvestment } from '../investments';
import { DEBT_NAMES, debtRate, isOpenEnded, monthsAhead } from './answers';
import { monthsToPay, type PlanProposal, proposal } from './engine';

export const PLAN_GROUPS = ['limites', 'metas', 'dividas', 'contas', 'agenda'] as const;
export type PlanGroup = (typeof PLAN_GROUPS)[number];
export interface PlanChange { key: string; group: PlanGroup; label: string; detail?: string; amount: Cents; status: 'novo' | 'muda' | 'igual'; categoryId?: string }
export interface PlanResult {
  patch: Pick<FinanceData, 'accounts' | 'investments' | 'debts' | 'goals' | 'scheduled' | 'budgets'>;
  changes: PlanChange[];
  refs: Record<string, ID>;
}

const later = (a: DateISO, b: DateISO | null) => (b && b > a ? b : a);
const DEBT_KINDS = { cartao: 'outro', parcelado: 'outro', cheque: 'outro', outro: 'outro', pessoal: 'emprestimo', consignado: 'consignado', veiculo: 'financiamento', imovel: 'financiamento' } as const;

/**
 * O que o plano escolhido cria ou muda. A tela mostra esta mesma lista antes de a pessoa confirmar.
 * Nada é apagado, e o que já estava no app não é criado de novo: `refs` guarda o que veio de um plano anterior.
 */
export function planResult(data: FinanceData, a: PlanAnswers, style: PlanStyle, groups: ReadonlySet<PlanGroup>, before: Record<string, ID>, today: DateISO, newId: () => ID): PlanResult {
  const p = proposal(a, style, today, data);
  const refs = { ...before };
  const changes: PlanChange[] = [];
  const on = (g: PlanGroup) => groups.has(g);
  const patch: PlanResult['patch'] = { accounts: data.accounts, investments: data.investments, debts: data.debts, goals: data.goals, scheduled: data.scheduled, budgets: data.budgets };
  const note = (c: PlanChange) => { changes.push(c); return on(c.group); };

  // Contas: só para quem ainda não tem nenhuma. O saldo de quem já usa o app vem das movimentações.
  const fresh = !data.accounts.some((x) => !x.archived) && !data.investments.length;
  if (fresh && a.bank) {
    if (note({ key: 'conta', group: 'contas', label: institutionById(a.bank).name, detail: 'Conta-corrente', amount: a.balance, status: 'novo' })) {
      refs.conta = newId();
      patch.accounts = [...patch.accounts, { id: refs.conta, name: institutionById(a.bank).name, institutionId: a.bank, kind: 'corrente', openingBalance: a.balance, source: 'manual' }];
    }
  }
  if (fresh && a.saved > 0 && a.savedAt && a.savedAt !== 'conta') {
    const cash = a.savedAt === 'poupanca' || a.savedAt === 'especie';
    const label = { poupanca: 'Poupança', especie: 'Dinheiro em espécie', cdb: 'CDB ou caixinha', tesouro: 'Tesouro Direto' }[a.savedAt];
    if (note({ key: 'guardado', group: 'contas', label, detail: cash ? 'Conta' : 'Investimento', amount: a.saved, status: 'novo' })) {
      refs.guardado = newId();
      const institutionId = a.savedAt === 'especie' ? 'outra' : a.bank ?? 'outra';
      if (cash) patch.accounts = [...patch.accounts, { id: refs.guardado, name: label, institutionId, kind: a.savedAt === 'especie' ? 'dinheiro' : 'poupanca', openingBalance: a.saved, source: 'manual' }];
      else patch.investments = [...patch.investments, openInvestment({ id: refs.guardado, name: label, assetClass: a.savedAt as 'cdb' | 'tesouro', institutionId, invested: a.saved, currentValue: a.saved, startDate: today, liquidity: 'diaria', taxes: 0 }, today)];
    }
  }

  // Dívidas
  const worst = [...a.debts].sort((x, y) => debtRate(y, data.rates).rate - debtRate(x, data.rates).rate)[0];
  const known = (d: PlanDebt): Debt | undefined => data.debts.find((x) => x.id === (before[`divida:${d.id}`] ?? d.id));
  const asDebt = (d: PlanDebt, id: ID): Debt => {
    const { rate } = debtRate(d, data.rates);
    const monthlyPayment = d.payment + (d === worst && isOpenEnded(d.kind) ? p.extraDebt : 0);
    const kind = DEBT_KINDS[d.kind];
    return {
      id, name: DEBT_NAMES[d.kind], kind, balance: d.balance, monthlyPayment, monthlyRate: Math.min(1, rate), remainingInstallments: d.left ?? Math.min(600, monthsToPay(d.balance, monthlyPayment, rate) ?? 600),
      dueDay: d.dueDay ?? 10, ...(kind === 'outro' ? { categoryId: 'emprestimos' } : {}),
    };
  };
  for (const d of a.debts) {
    const old = known(d);
    const status = old ? 'igual' : 'novo';
    const go = note({ key: `divida:${d.id}`, group: 'dividas', label: old?.name ?? DEBT_NAMES[d.kind], detail: d.left ? `${d.left} ${d.left === 1 ? 'parcela restante' : 'parcelas restantes'}` : undefined, amount: d.balance, status });
    if (old) { refs[`divida:${d.id}`] = old.id; continue; }
    if (!go) continue;
    const id = newId();
    refs[`divida:${d.id}`] = id;
    patch.debts = [...patch.debts, asDebt(d, id)];
  }

  // Metas
  const setGoal = (key: string, g: Omit<Goal, 'id' | 'createdAt'>, found?: Goal) => {
    const status = found ? 'muda' : 'novo';
    // O prazo muda as hipóteses de juros e inflação, que mudam a previsão: poucas voltas bastam para os dois concordarem.
    let { deadline } = g;
    for (let i = 0; i < 5; i++) {
      const next = later(deadline, goalProgress({ ...g, deadline, id: 'x', createdAt: today }, today, { investments: patch.investments, rates: data.rates }).projectedDate);
      if (next === deadline) break;
      deadline = next;
    }
    const go = note({ key, group: 'metas', label: g.name, detail: `${g.monthlyContribution > 0 ? 'Até' : g.later ? `Começa em ${formatMonth(monthOf(g.later.from))}, até` : 'Começa quando o mês fechar. Prazo:'} ${formatMonth(monthOf(deadline))}`, amount: g.monthlyContribution, status });
    if (!go) return;
    const id = found?.id ?? newId();
    refs[key] = id;
    // De uma meta que já existe, o que foi guardado e onde fica continuam como estão.
    const next: Goal = found ? { ...found, target: g.target, monthlyContribution: g.monthlyContribution, later: g.later, deadline, ...(g.plan ? { plan: { ...found.plan, ...g.plan } } : {}) } : { ...g, id, deadline, createdAt: today };
    patch.goals = found ? patch.goals.map((x) => (x.id === id ? next : x)) : [...patch.goals, next];
  };
  const byRef = (key: string) => data.goals.find((g) => g.id === before[key]);
  const oldReserve = byRef('reserva') ?? data.goals.find((g) => g.kind === 'reserva');
  if (p.reserveTarget > 0 && (p.reserve > 0 || a.saved > 0 || oldReserve)) {
    const invested = refs.guardado && patch.investments.some((i) => i.id === refs.guardado) ? refs.guardado : undefined;
    setGoal('reserva', {
      name: 'Reserva de emergência', kind: 'reserva', target: Math.max(p.reserveTarget, oldReserve?.saved ?? 0), saved: a.saved, deadline: monthsAhead(today, p.reserveReady ?? 24), monthlyContribution: p.reserve, ...(p.reserveLater ? { later: p.reserveLater } : {}), ...(invested ? { investmentId: invested } : {}),
    }, oldReserve);
  }
  if (p.yearly > 0) setGoal('contas-ano', { name: 'Contas do ano', kind: 'outro', target: a.yearly, saved: 0, deadline: addMonths(today, 12), monthlyContribution: p.yearly, plan: { price: 'fixo' } }, byRef('contas-ano'));
  for (const g of p.goals) {
    const key = `meta:${g.goal.id}`;
    setGoal(key, {
      name: g.goal.name, kind: g.goal.kind, target: g.goal.target, saved: g.goal.saved, deadline: later(monthsAhead(today, g.goal.months), g.date), monthlyContribution: g.monthly, ...(g.later ? { later: g.later } : {}), ...(g.goal.place ? { plan: { place: g.goal.place } } : {}),
    }, byRef(key) ?? data.goals.find((x) => x.id === g.goal.id));
  }
  if (p.invest > 0) setGoal('investir', { name: 'Investir para o futuro', kind: 'patrimonio', target: p.invest * 60, saved: 0, deadline: addMonths(today, 60), monthlyContribution: p.invest, plan: { price: 'fixo' } }, byRef('investir'));

  // Agenda: a próxima entrada de cada renda certa.
  const income = (key: string, title: string, amount: Cents, categoryId: string) => {
    const old = data.scheduled.find((x) => x.id === before[key]) ?? data.scheduled.find((x) => x.type === 'receber' && x.categoryId === categoryId && x.recurrence === 'mensal');
    const status = !old ? 'novo' : old.amount === amount ? 'igual' : 'muda';
    const here = dayInMonth(monthOf(today), a.payDay);
    const date = here >= today ? here : dayInMonth(monthOf(addMonths(`${monthOf(today)}-01`, 1)), a.payDay);
    if (!note({ key, group: 'agenda', label: title, detail: `Todo dia ${a.payDay}`, amount, status })) return;
    if (old) {
      refs[key] = old.id;
      patch.scheduled = patch.scheduled.map((x) => (x.id === old.id ? { ...x, amount } : x));
      return;
    }
    refs[key] = newId();
    const item: ScheduledItem = { id: refs[key], title, type: 'receber', amount, date, recurrence: 'mensal', doneDates: [], categoryId, ...(on('contas') && refs.conta && patch.accounts.some((x) => x.id === refs.conta) ? { accountId: refs.conta } : {}) };
    patch.scheduled = [...patch.scheduled, item];
  };
  if (a.income > 0 && a.job && a.job !== 'sem_renda') {
    const [title, category] = a.job === 'aposentado' ? ['Aposentadoria', 'aposentadoria'] : a.job === 'autonomo' || a.job === 'empresario' ? ['Renda do trabalho', 'servicos'] : a.job === 'estudante' ? ['Bolsa ou ajuda', 'outras_receitas'] : ['Salário', 'salario'];
    income('salario', title, a.income, category);
  }
  if (a.extraKind === 'certa' && a.extra > 0) income('extra', 'Renda extra', a.extra, 'extras');

  // Limites: um por categoria, com as parcelas na categoria em que o app lança cada dívida.
  for (const b of planBudgets(p, a, data)) {
    const old = data.budgets.find((x) => x.categoryId === b.categoryId);
    if (note({ key: `limite:${b.categoryId}`, group: 'limites', label: '', amount: b.amount, categoryId: b.categoryId, status: !old ? 'novo' : old.amount === b.amount ? 'igual' : 'muda' })) {
      patch.budgets = [...patch.budgets.filter((x) => x.categoryId !== b.categoryId), b];
    }
  }
  return { patch, changes, refs };
}

export function planBudgets(p: PlanProposal, a: PlanAnswers, data: Pick<FinanceData, 'rules' | 'rates'>): { categoryId: string; amount: Cents }[] {
  const out = new Map(p.limits.filter((l) => l.limit > 0).map((l) => [l.categoryId, l.limit]));
  const add = (c: string, v: Cents) => { if (v > 0) out.set(c, (out.get(c) ?? 0) + v); };
  const place = (d: PlanDebt) => { const kind = DEBT_KINDS[d.kind]; return debtCategory({ name: DEBT_NAMES[d.kind], kind, ...(kind === 'outro' ? { categoryId: 'emprestimos' } : {}) }, data.rules); };
  for (const d of a.debts) add(place(d), d.payment);
  const worst = [...a.debts].sort((x, y) => debtRate(y, data.rates).rate - debtRate(x, data.rates).rate)[0];
  if (worst) add(place(worst), p.extraDebt);
  return [...out].map(([categoryId, amount]) => ({ categoryId, amount }));
}
