import type { Cents, DateISO, FinanceData, Goal, PlanAnswers, PlanGoal, PlanStyle } from '../../types';
import { addMonths, fullMonthsBetween } from '../dates';
import { goalProgress } from '../goals';
import { formatMoney, roundCents, sumBy } from '../money';
import { OFFICIAL_RATES } from '../rates-table';
import { activeSpend, debtRate, ESSENTIAL, monthsAhead, planIncome, type RateSource, varies } from './answers';

export const PLAN_STYLES: readonly PlanStyle[] = ['leve', 'equilibrado', 'firme'];
export const STYLE_NAMES: Record<PlanStyle, string> = { leve: 'Leve', equilibrado: 'Equilibrado', firme: 'Acelerado' };

/**
 * `future` é a fatia da renda que o ritmo quer levar para dívidas, reserva e metas; `cap`, quanto da folga de cada categoria aceita cortar;
 * `slack`, quanto do que sobra fica livre no mês. A ordem das prioridades é a mesma nos três: mais dinheiro nunca atrasa um objetivo.
 */
const STYLE: Record<PlanStyle, { future: number; cap: number; slack: number }> = {
  leve: { future: 0.08, cap: 0.35, slack: 0.3 },
  equilibrado: { future: 0.15, cap: 0.7, slack: 0.15 },
  firme: { future: 0.25, cap: 1, slack: 0.05 },
};
/** Quanto de cada gasto dá para reduzir em poucos meses sem mudar de casa, de escola ou de tratamento. */
const FLEX: Record<string, number> = {
  moradia: 0, saude: 0, farmacia: 0, educacao: 0, seguros: 0, filhos: 0.05, contas: 0.1, pet: 0.1, mercado: 0.12, transporte: 0.15, impostos: 0,
  academia: 0.25, beleza: 0.35, presentes: 0.4, outros: 0.4, lazer: 0.45, alimentacao: 0.5, roupas: 0.5, assinaturas: 0.5, compras: 0.6, viagem: 0.7,
};
/** Dívida que cresce mais que isto por mês vem antes de tudo: nenhum investimento seguro rende perto. */
export const EXPENSIVE = 0.025;
/** Meses de despesas essenciais guardados, conforme a firmeza da renda. */
const RESERVE_MONTHS = { clt: 6, publico: 4, aposentado: 4, estudante: 3, autonomo: 9, empresario: 9, sem_renda: 6 } as const;
export const reserveMonths = (a: PlanAnswers): number => RESERVE_MONTHS[a.job ?? 'clt'];

const HORIZON = 600;
const FIVE = 500;
const downTo = (v: number, unit: number): Cents => Math.floor(v / unit) * unit;

export interface PlanLimit { categoryId: string; now: Cents; limit: Cents; essential: boolean; edited: boolean }
export interface PlanDebtLine { id: string; rate: number; from: RateSource; expensive: boolean; payment: Cents; /** Juros deste mês. */ interest: Cents; /** Meses até acabar; null: nesse ritmo não acaba. */ months: number | null }
export interface PlanGoalLine { goal: PlanGoal; monthly: Cents; /** O que seria preciso por mês para cumprir o prazo. */ needed: Cents; /** Mês em que começa a receber dinheiro; 1 é agora. */ starts: number | null; done: number | null; /** O aporte muda quando uma etapa anterior termina. */ later?: Goal['later']; /** A data em que fica pronta, contando rendimento e inflação. */ date: DateISO | null; late: boolean }
export interface PlanProposal {
  style: PlanStyle;
  income: Cents;
  limits: PlanLimit[];
  /** Parcelas de hoje somadas. */
  debtPay: Cents;
  yearly: Cents;
  /** Livre no mês, sem destino. */
  slack: Cents;
  extraDebt: Cents;
  reserve: Cents;
  goals: PlanGoalLine[];
  /** Sobrou depois de tudo: para investir. */
  invest: Cents;
  /** Falta para o mês fechar, mesmo com os cortes possíveis. */
  gap: Cents;
  cuts: Cents;
  essentials: Cents;
  reserveTarget: Cents;
  /** Quantos meses até cada marco; null: não chega nesse ritmo. */
  debtFree: number | null;
  starterReady: number | null;
  reserveReady: number | null;
  reserveLater?: Goal['later'];
}

type Market = Pick<FinanceData, 'investments' | 'rates'>;

export function debtLines(a: PlanAnswers, data?: Pick<Market, 'rates'>): PlanDebtLine[] {
  return a.debts.filter((d) => d.balance > 0).map((d) => {
    const { rate, from } = debtRate(d, data?.rates);
    return { id: d.id, rate, from, expensive: rate >= EXPENSIVE || !!d.late, payment: d.payment, interest: roundCents(d.balance * rate), months: monthsToPay(d.balance, d.payment, rate) };
  });
}
/** Parcela fixa que quita o valor em n meses. */
export const installment = (balance: Cents, rate: number, n: number): Cents => roundCents(rate > 0 ? (balance * rate) / (1 - Math.pow(1 + rate, -n)) : balance / n);
export function monthsToPay(balance: Cents, payment: Cents, rate: number): number | null {
  if (balance <= 0) return 0;
  if (payment <= balance * rate) return null;
  let left = balance;
  for (let m = 1; m <= HORIZON; m++) {
    left = left * (1 + rate) - payment;
    if (left <= 0.5) return m;
  }
  return null;
}

/** Quanto por mês a meta pede, pela mesma conta da tela de metas, em reais inteiros: centavos a menos atrasariam um mês. */
const asGoal = (g: PlanGoal, monthly: Cents, today: DateISO, next?: Goal['later']): Goal => ({
  id: g.id, name: g.name, kind: g.kind, target: g.target, saved: g.saved, deadline: monthsAhead(today, g.months), monthlyContribution: monthly, createdAt: today, ...(next ? { later: next } : {}), ...(g.place ? { plan: { place: g.place } } : {}),
});
export const goalNeed = (g: PlanGoal, today: DateISO, data: Market): Cents => (g.target > g.saved ? Math.ceil(goalProgress(asGoal(g, 0, today), today, data).requiredMonthly / 100) * 100 : 0);

// ───────────── Divisão do que sobra ─────────────

interface Open { debts: number; reserve: number; starter: boolean; goals: { need: number; left: number }[] }
interface Split { debts: number; reserve: number; goals: number[]; invest: number }
/** Dívida cara, primeiro mês de reserva, reserva completa, metas e, por fim, investir. O que não cabe em um passa ao seguinte. */
function divide(pot: number, o: Open): Split {
  const out: Split = { debts: 0, reserve: 0, goals: o.goals.map(() => 0), invest: 0 };
  let left = pot;
  const give = (want: number, room: number) => { const v = Math.max(0, Math.min(want, room, left)); left -= v; return v; };
  if (o.debts > 0) {
    out.debts = give(pot * (o.starter ? 0.9 : 0.7), o.debts);
    if (!o.starter) out.reserve = give(left, o.reserve);
  } else {
    const forGoals = !o.goals.some((g) => g.left > 0) ? 0 : o.starter ? 0.65 : 0.4;
    out.reserve = give(pot * (1 - forGoals), o.reserve);
  }
  const toGoals = (most: (g: Open['goals'][number]) => number) => {
    const want = o.goals.map((g, i) => Math.max(0, Math.min(most(g), g.left) - out.goals[i]));
    const total = want.reduce((x, y) => x + y, 0);
    if (total <= 0 || left <= 0) return;
    const k = Math.min(1, left / total);
    want.forEach((w, i) => { out.goals[i] += w * k; });
    left -= total * k;
  };
  toGoals((g) => g.need);
  if (left > 0 && o.debts > 0) out.debts += give(left, o.debts - out.debts);
  if (left > 0) out.reserve += give(left, o.reserve - out.reserve);
  out.invest = Math.max(0, left);
  return out;
}

/** Centavos inteiros, com o resto do arredondamento no maior destino. */
function settle(s: Split, pot: Cents): Split {
  const out: Split = { debts: downTo(s.debts, 100), reserve: downTo(s.reserve, 100), goals: s.goals.map((g) => downTo(g, 100)), invest: downTo(s.invest, 100) };
  const rest = pot - out.debts - out.reserve - out.invest - out.goals.reduce((x, y) => x + y, 0);
  const top = Math.max(s.debts, s.reserve, s.invest, ...s.goals);
  if (top === s.debts) out.debts += rest;
  else if (top === s.reserve) out.reserve += rest;
  else if (top === s.invest) out.invest += rest;
  else out.goals[s.goals.indexOf(top)] += rest;
  return out;
}

interface Track { debtFree: number | null; starterReady: number | null; reserveReady: number | null; goals: { starts: number | null; done: number | null }[]; /** O que cada um recebeu em cada mês. */ paid: { reserve: number[]; goals: number[][] } }
const nowhere = (n: number): Track => ({ debtFree: null, starterReady: null, reserveReady: null, goals: Array.from({ length: n }, () => ({ starts: null, done: null })), paid: { reserve: [], goals: Array.from({ length: n }, () => []) } });
/** Junta as etapas seguintes em um só aporte médio, a partir do primeiro mês em que o valor muda. */
function nextStep(paid: number[], now: Cents, end: number | null, today: DateISO): Goal['later'] {
  const last = end ?? paid.length;
  const m = paid.findIndex((v) => Math.abs(v - now) > Math.max(1000, now * 0.05));
  // O último mês costuma ser só o resto.
  if (m < 1 || m >= last - 1) return undefined;
  const rest = paid.slice(m, last);
  const monthly = Math.round(rest.reduce((x, y) => x + y, 0) / rest.length);
  return monthly > 0 ? { from: addMonths(today, m), monthly } : undefined;
}
/** Mês a mês, sem contar rendimento: a parcela que acaba passa a empurrar o próximo passo. */
function follow(a: PlanAnswers, lines: PlanDebtLine[], pot: number, starter: number, target: number, needs: number[]): Track {
  const debts = lines.map((l) => ({ ...l, left: a.debts.find((d) => d.id === l.id)!.balance })).sort((x, y) => y.rate - x.rate);
  // O preço sobe e o dinheiro rende: o que a meta ainda pede é o aporte vezes o prazo.
  const goals = a.goals.map((g, i) => ({ need: needs[i], left: needs[i] * Math.max(1, g.months) }));
  let reserve = a.saved;
  const out: Track = {
    debtFree: debts.some((d) => d.expensive) ? null : 0, starterReady: reserve >= starter ? 0 : null, reserveReady: reserve >= target ? 0 : null,
    goals: a.goals.map(() => ({ starts: null, done: null })), paid: { reserve: [], goals: a.goals.map(() => []) },
  };
  let freed = 0;
  for (let m = 1; m <= HORIZON; m++) {
    for (const d of debts) if (d.left > 0) d.left = Math.max(0, d.left * (1 + d.rate) - d.payment);
    const caras = debts.filter((d) => d.expensive && d.left > 0.5);
    const s = divide(pot + freed, { debts: caras.reduce((x, d) => x + d.left, 0), reserve: Math.max(0, target - reserve), starter: reserve >= starter, goals });
    let extra = s.debts;
    for (const d of caras) { const v = Math.min(extra, d.left); d.left -= v; extra -= v; }
    reserve += s.reserve;
    out.paid.reserve.push(s.reserve);
    s.goals.forEach((v, i) => {
      out.paid.goals[i].push(v);
      if (v < 1) return;
      out.goals[i].starts ??= m;
      goals[i].left -= v;
      if (goals[i].left <= 1) { goals[i].left = 0; out.goals[i].done ??= m; }
    });
    if (out.debtFree === null && !debts.some((d) => d.expensive && d.left > 0.5)) out.debtFree = m;
    if (reserve >= starter - 1) out.starterReady ??= m;
    if (reserve >= target - 1) out.reserveReady ??= m;
    freed = debts.reduce((x, d) => x + (d.left <= 0.5 ? d.payment : 0), 0);
    if (out.debtFree !== null && out.reserveReady !== null && goals.every((g) => g.left <= 0)) break;
  }
  return out;
}

// ───────────── Propostas ─────────────

/** A pessoa conta que falta dinheiro, mas os números dizem que sobra: há gasto que ela não lembrou. */
export function hiddenSpending(a: PlanAnswers): Cents {
  const left = planIncome(a) - spentNow(a);
  return (a.monthEnd === 'falta' || a.monthEnd === 'zero') && left > planIncome(a) * 0.05 ? left : 0;
}
/** Quanto dos gastos veio de estimativa. */
export function guessedShare(a: PlanAnswers): number {
  const spend = activeSpend(a);
  const all = sumBy(Object.values(spend), (v) => v);
  return all ? sumBy(a.guessed, (c) => spend[c] ?? 0) / all : 0;
}
export const yearlyShare = (a: PlanAnswers): Cents => Math.ceil(a.yearly / 12);
export const spentNow = (a: PlanAnswers): Cents => sumBy(Object.values(activeSpend(a)), (v) => v) + sumBy(a.debts, (d) => d.payment) + yearlyShare(a);

export function proposal(a: PlanAnswers, style: PlanStyle, today: DateISO, data: Market): PlanProposal {
  const S = STYLE[style];
  const income = planIncome(a);
  const spend = activeSpend(a);
  const lines = debtLines(a, data);
  const debtPay = sumBy(a.debts, (d) => d.payment);
  const yearly = yearlyShare(a);
  const surplus = income - spentNow(a);

  const room = (c: string) => spend[c] * Math.min(0.75, (FLEX[c] ?? 0.3) * (a.leaks.includes(c) ? 1.25 : 1) * (a.keep.includes(c) ? 0.25 : 1));
  const most = sumBy(Object.keys(spend), room);
  // Para o mês fechar vale todo o corte possível; para ir mais rápido, só até onde o ritmo escolhido vai.
  const cut = Math.min(most, Math.max(-surplus, Math.min(income * S.future - surplus, most * S.cap), 0));
  const limits: PlanLimit[] = Object.entries(spend).map(([categoryId, now]) => {
    const less = most > 0 ? room(categoryId) * (cut / most) : 0;
    const own = a.edits[categoryId];
    return { categoryId, now, limit: own ?? (less >= 100 ? Math.max(FIVE, downTo(now - less, FIVE)) : now), essential: ESSENTIAL.includes(categoryId), edited: own !== undefined };
  }).sort((x, y) => Number(y.essential) - Number(x.essential) || y.limit - x.limit);

  const total = sumBy(limits, (l) => l.limit) + debtPay + yearly;
  const after = income - total;
  const gap = Math.max(0, -after);
  const pool = Math.max(0, after);
  const share = Math.min(0.6, S.slack + (hiddenSpending(a) ? 0.2 : 0));
  const slack = pool >= 2000 ? downTo(pool * share, FIVE) : 0;
  const pot = pool - slack;

  const essentials = sumBy(limits.filter((l) => l.essential), (l) => l.limit) + debtPay + yearly;
  const starter = essentials;
  const reserveTarget = Math.ceil((essentials * reserveMonths(a)) / 10_000) * 10_000;
  const needs = a.goals.map((g) => goalNeed(g, today, data));
  const s = settle(divide(pot, {
    debts: sumBy(lines.filter((l) => l.expensive), (l) => a.debts.find((d) => d.id === l.id)!.balance), reserve: Math.max(0, reserveTarget - a.saved), starter: a.saved >= starter,
    goals: a.goals.map((g, i) => ({ need: needs[i], left: needs[i] * g.months })),
  }), pot);
  // Enquanto o mês não fecha, qualquer data seria promessa vazia.
  const track: Track = gap ? nowhere(a.goals.length) : follow(a, lines, pot, starter, reserveTarget, needs);
  const goals = a.goals.map((goal, i): PlanGoalLine => {
    const monthly = s.goals[i];
    const { starts, done } = track.goals[i];
    const next = nextStep(track.paid.goals[i], monthly, done, today);
    // A data é a mesma que a tela da meta vai mostrar.
    const date = monthly > 0 || next ? goalProgress(asGoal(goal, monthly, today, next), today, data).projectedDate : null;
    return { goal, monthly, needed: needs[i], starts, done, ...(next ? { later: next } : {}), date, late: date === null || date > monthsAhead(today, goal.months) };
  });
  const reserveLater = nextStep(track.paid.reserve, s.reserve, track.reserveReady, today);
  const full = !track.reserveReady ? null : goalProgress(asGoal({ id: 'reserva', kind: 'reserva', name: '', target: reserveTarget, saved: a.saved, months: 24 }, s.reserve, today, reserveLater), today, data).projectedDate;
  return {
    style, income, limits, debtPay, yearly, slack, extraDebt: s.debts, reserve: s.reserve, goals, invest: s.invest, gap,
    cuts: sumBy(limits, (l) => Math.max(0, l.now - l.limit)), essentials, reserveTarget, debtFree: track.debtFree, starterReady: track.starterReady, reserveReady: !track.reserveReady ? track.reserveReady : full ? fullMonthsBetween(today, full) : null, ...(reserveLater ? { reserveLater } : {}),
  };
}
export const proposals = (a: PlanAnswers, today: DateISO, data: Market): PlanProposal[] => PLAN_STYLES.map((s) => proposal(a, s, today, data));

/** Tudo que vai para o futuro em um mês. */
export const toFuture = (p: PlanProposal): Cents => p.extraDebt + p.reserve + p.invest + sumBy(p.goals, (g) => g.monthly);

/** O ritmo que combina com a resposta da pessoa, corrigido pelo que os números pedem. */
export function recommended(a: PlanAnswers, data: Market): { style: PlanStyle; why: string } {
  const pace = a.pace ?? 'equilibrado';
  const left = planIncome(a) - spentNow(a);
  const costly = debtLines(a, data).some((l) => l.expensive);
  if (left < 0) return { style: 'firme', why: 'Hoje sai mais do que entra. Este é o ritmo que fecha o mês mais depressa e com mais folga.' };
  if (costly && pace === 'leve') return { style: 'equilibrado', why: 'Você pediu um ritmo leve, mas há dívida crescendo rápido. Um passo a mais agora economiza muitos juros.' };
  if (pace === 'firme' && left >= 0 && hiddenSpending(a)) return { style: 'equilibrado', why: 'Seus números mostram sobra, mas você sente que falta. Vale descobrir para onde esse dinheiro vai antes de acelerar.' };
  return { style: pace, why: { leve: 'É o ritmo que você escolheu: muda pouco a rotina e já cria o hábito.', equilibrado: 'É o ritmo que você escolheu: corta o que faz menos falta e avança todo mês.', firme: 'É o ritmo que você escolheu: aperta agora para chegar antes.' }[pace] };
}

// ───────────── Diagnóstico ─────────────

export interface PlanNote { id: string; tone: 'bom' | 'atencao' | 'urgente' | 'ideia'; title: string; text: string }
export interface Diagnosis { income: Cents; spent: Cents; left: Cents; essentials: Cents; wants: Cents; debts: Cents; notes: PlanNote[] }
const pct = (v: number) => `${Math.round(v * 100)}%`;

export function diagnose(a: PlanAnswers, data: Pick<Market, 'rates'>): Diagnosis {
  const income = planIncome(a);
  const spend = activeSpend(a);
  const lines = debtLines(a, data);
  const debts = sumBy(a.debts, (d) => d.payment);
  const yearly = yearlyShare(a);
  const essentials = sumBy(Object.keys(spend).filter((c) => ESSENTIAL.includes(c)), (c) => spend[c]) + yearly;
  const wants = sumBy(Object.keys(spend).filter((c) => !ESSENTIAL.includes(c)), (c) => spend[c]);
  const spent = essentials + wants + debts;
  const left = income - spent;
  const notes: PlanNote[] = [];
  const add = (id: string, tone: PlanNote['tone'], title: string, text: string) => { notes.push({ id, tone, title, text }); };

  if (!income) {
    const n = spent > 0 ? (a.balance + a.saved) / spent : 0;
    add('sem-renda', 'urgente', 'Seu dinheiro tem prazo', spent > 0 && n >= 1
      ? `Sem renda agora, o que você tem hoje cobre cerca de **${Math.floor(n)} ${Math.floor(n) === 1 ? 'mês' : 'meses'}** dos gastos informados. Cada corte aumenta esse prazo.`
      : 'Sem renda agora, o primeiro passo é ficar só com o essencial e renegociar parcelas antes que atrasem.');
  } else if (left < 0) add('falta', 'urgente', 'Sai mais do que entra', `Faltam **${formatMoney(-left)}** por mês. Enquanto for assim, a diferença vira dívida ou consome o que está guardado.`);
  else if (hiddenSpending(a) && guessedShare(a) > 0.5) add('escondido', 'atencao', 'As estimativas parecem baixas', `Por elas sobrariam **${formatMoney(left)}** por mês, mas você contou que não sobra. É provável que você gaste mais do que elas dizem. Registre tudo por 30 dias e refaça o plano com os seus números.`);
  else if (hiddenSpending(a)) add('escondido', 'atencao', 'Há dinheiro sem dono', `Pelas suas respostas deveriam sobrar **${formatMoney(left)}** por mês, mas você contou que não sobra. Esse valor sai em gastos pequenos que ninguém lembra. Registrar tudo por 30 dias costuma revelar onde.`);
  else if (left >= income * 0.15) add('sobra', 'bom', 'Você já vive abaixo da renda', `Sobram **${formatMoney(left)}** por mês, ${pct(left / income)} do que entra. Agora é dar destino a esse dinheiro antes que ele suma.`);
  else add('justo', 'atencao', 'O mês fecha, mas no limite', `Sobram **${formatMoney(left)}**, ${pct(left / income)} da renda. Um imprevisto comum já levaria isso.`);

  const late = a.debts.filter((d) => d.late);
  if (late.length) add('atraso', 'urgente', late.length === 1 ? 'Uma dívida em atraso' : `${late.length} dívidas em atraso`, 'Ligue para o credor antes de qualquer outra coisa. Quem está em atraso costuma conseguir desconto ou prazo maior, e o acordo para de gerar multa. Só aceite uma parcela que caiba no plano.');
  const caras = lines.filter((l) => l.expensive && l.rate >= EXPENSIVE);
  if (caras.length) {
    const interest = sumBy(caras, (l) => l.interest);
    add('juros', 'urgente', 'Juros levando seu dinheiro', `${caras.length === 1 ? 'Sua dívida mais cara custa' : 'Suas dívidas mais caras custam'} perto de **${formatMoney(interest)} por mês** só em juros. Nenhum investimento seguro rende tanto: quitar vem antes de investir.`);
    const never = lines.some((l) => l.months === null);
    if (never) add('rola', 'urgente', 'Essa dívida não está diminuindo', 'O que você paga hoje não cobre os juros do mês, então o total cresce mesmo pagando. O plano aumenta esse pagamento assim que houver espaço.');
    const credit = (data.rates.credit ?? OFFICIAL_RATES.credit!).monthly;
    const target = a.job === 'clt' || a.job === 'publico' || a.job === 'aposentado' ? { name: 'consignado', rate: credit.consignado } : { name: 'empréstimo pessoal', rate: credit.pessoal };
    const worst = [...caras].sort((x, y) => y.rate - x.rate)[0];
    const owed = a.debts.find((d) => d.id === worst.id)!.balance;
    if (worst.rate - target.rate >= 0.02) add('troca', 'ideia', 'Troque a dívida cara por uma barata', `A média dos bancos para ${target.name} é ${(target.rate * 100).toFixed(1).replace('.', ',')}% ao mês. Trocar a sua dívida mais cara por essa cortaria cerca de **${formatMoney(roundCents(owed * (worst.rate - target.rate)))}** de juros já no primeiro mês: em 24 vezes, a parcela ficaria perto de **${formatMoney(installment(owed, target.rate, 24))}**. Compare o custo total antes de assinar.`);
  }
  if (income && debts / income > 0.3) add('parcelas', 'atencao', 'Parcelas pesadas', `**${pct(debts / income)}** da renda já sai comprometida com parcelas. Acima de 30%, evite qualquer nova compra parcelada até isso baixar.`);
  const housing = (spend.moradia ?? 0) + sumBy(a.debts.filter((d) => d.kind === 'imovel'), (d) => d.payment);
  if (income && housing / income > 0.35) add('moradia', 'atencao', 'A casa pesa no orçamento', `Morar consome **${pct(housing / income)}** da renda. Uma referência comum é ficar perto de 30%. Vale negociar o aluguel no reajuste ou dividir o custo.`);
  const covered = essentials + debts > 0 ? a.saved / (essentials + debts) : 0;
  if (a.saved <= 0) add('reserva', 'atencao', 'Sem reserva para imprevistos', 'Sem dinheiro guardado, qualquer conserto ou remédio vira cartão. Por isso todas as propostas começam uma reserva, mesmo pequena.');
  else if (covered >= reserveMonths(a)) add('reserva', 'bom', 'Reserva em dia', `O que você guardou paga cerca de **${Math.floor(covered)} meses** do essencial. Pode mirar nas metas com tranquilidade.`);
  else add('reserva', 'ideia', 'Sua reserva já começou', `O que você guardou paga cerca de **${covered.toFixed(1).replace('.0', '').replace('.', ',')} ${covered >= 1.95 ? 'meses' : 'mês'}** do essencial. Para a sua renda, a referência é ${reserveMonths(a)} meses.`);
  if (varies(a.job)) add('varia', 'ideia', 'Orçamento pelo mês fraco', 'Como sua renda varia, o plano usa o valor de um mês fraco. Nos meses bons, a diferença vai primeiro para a reserva: é ela que paga você no mês ruim.');
  if (a.extraKind === 'incerta') add('extra', 'ideia', 'Renda extra com destino', `O plano não conta com os **${formatMoney(a.extra)}** que entram de vez em quando. Quando vierem, metade pode adiantar ${lines.some((l) => l.expensive) ? 'a dívida mais cara' : 'a reserva ou uma meta'}, e o resto é seu.`);
  if (yearly) add('ano', 'ideia', 'Contas do ano sem susto', `IPVA, IPTU e material escolar deixam de ser surpresa: guardando **${formatMoney(yearly)}** por mês, o dinheiro já está lá quando o boleto chega.`);
  if (a.job === 'clt' || a.job === 'publico' || a.job === 'aposentado') add('decimo', 'ideia', 'O 13º fica fora da conta', 'O orçamento usa só a renda dos meses comuns. Assim o 13º entra livre para quitar dívida, completar a reserva ou pagar as contas de janeiro.');
  const guessed = a.guessed.filter((c) => spend[c]);
  if (guessed.length) add('estimativas', 'atencao', 'Há estimativas na conta', `${guessed.length === 1 ? 'Um gasto usa' : `${guessed.length} gastos usam`} um valor de referência, não o seu. Depois de um mês registrando, refaça o plano e ele ficará bem mais certeiro.`);
  return { income, spent, left, essentials, wants, debts, notes };
}
