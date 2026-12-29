import type { Cents, DateISO, FinanceData, HealthCriterion, HealthScore, MonthISO } from '../types';
import { ACCRUAL_CLASSES } from './categories';
import { cardCharges, cardInvoices } from './cards';
import { addMonthsToMonth, lastMonths, monthEnd, monthOf } from './dates';
import { availableBalance, monthlyFlow } from './ledger';
import { formatDecimal, formatMoney, formatPct } from './money';
import { netWorthAt } from './networth';
import { investmentValueAt } from './portfolio';
import { liveInvestments } from './yield';

export const HEALTH_WEIGHTS = {
  poupanca: 0.2, reserva: 0.2, comprometimento: 0.15, regularidade: 0.15, evolucao: 0.15, diversificacao: 0.15,
} as const;

const RESERVE_MONTHS = 6;
const clamp = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 100);
/** Primeiro mês com transações. */
const firstMonth = (data: FinanceData): MonthISO | null =>
  data.transactions.reduce<MonthISO | null>((m, t) => (!m || monthOf(t.date) < m ? monthOf(t.date) : m), null);

/** Dinheiro sacável em até 1 dia sem risco relevante de preço. */
export function liquidReserve(data: FinanceData, at: DateISO, today: DateISO): Cents {
  return Math.max(0, availableBalance(data, at)) + liveInvestments(data.investments, data.rates, today)
    .filter((i) => (i.liquidity === 'diaria' || i.liquidity === 'd1') && ACCRUAL_CLASSES.includes(i.assetClass))
    .reduce((s, i) => s + investmentValueAt(i, monthOf(at), today), 0);
}

/**
 * Critérios no fim de `month` (ou hoje, no mês corrente). O mês corrente usa os fluxos dos meses já
 * completos, para um salário que ainda não caiu não derrubar a nota. As dívidas não têm histórico próprio:
 * supõe-se que as parcelas atuais já existiam.
 */
export function healthCriteria(data: FinanceData, month: MonthISO, today: DateISO): HealthCriterion[] {
  const isCurrent = month >= monthOf(today);
  const at = isCurrent ? today : monthEnd(month);
  const flowEnd = isCurrent ? addMonthsToMonth(month, -1) : month;
  const start = firstMonth(data);
  const known = (count: number) => lastMonths(flowEnd, count).filter((m) => start !== null && m >= start);
  const flows = monthlyFlow(data.transactions, known(6), today);
  const recent = flows.slice(-3);
  const avg = (list: typeof flows, k: 'income' | 'expense') => (list.length ? list.reduce((s, f) => s + f[k], 0) / list.length : 0);
  const income = avg(recent, 'income');
  const expense = avg(flows, 'expense');

  const make = (key: keyof typeof HEALTH_WEIGHTS, label: string, value: { score: number; hint: string } | null, missing: string): HealthCriterion =>
    value ? { key, label, weight: HEALTH_WEIGHTS[key], ...value } : { key, label, weight: HEALTH_WEIGHTS[key], score: 0, hint: missing, noData: true };

  const saving = income > 0 ? (income - avg(recent, 'expense')) / income : null;
  const reserve = liquidReserve(data, at, today);
  const cover = expense > 0 ? reserve / expense : null;

  let commitment: number | null = null;
  if (income > 0) {
    const window = new Set(recent.map((f) => f.month));
    const cards = data.cards.reduce((s, card) => s + cardCharges(card, data.transactions)
      .filter((c) => c.t.installment && window.has(c.month)).reduce((x, c) => x + c.amount, 0), 0) / window.size;
    commitment = (cards + data.debts.reduce((s, d) => s + (d.balance > 0 ? d.monthlyPayment : 0), 0)) / income;
  }

  const positive = flows.filter((f) => f.net >= 0).length;
  const overdue = isCurrent && data.cards.some((c) => cardInvoices(data, c.id, today).some((i) => i.status === 'vencida'));

  const snaps = data.netWorthHistory.filter((s) => s.month < month || (!isCurrent && s.month === month)).sort((a, b) => (a.month < b.month ? -1 : 1));
  const track = [...snaps, ...(isCurrent ? [netWorthAt(data, today)] : [])].slice(-7);
  let evolution: { score: number; hint: string } | null = null;
  if (track.length >= 2) {
    const delta = track[track.length - 1].net - track[0].net;
    const n = track.length - 1;
    const rises = track.slice(1).filter((s, i) => s.net > track[i].net).length / n;
    // Metade pela constância, metade pelo ritmo (15% da renda ao mês é nota cheia).
    const pace = income > 0 ? delta / n / (income * 0.15) : delta > 0 ? 1 : 0;
    evolution = {
      score: clamp(rises * 0.5 + Math.min(1, Math.max(0, pace)) * 0.5),
      hint: `Patrimônio ${delta >= 0 ? 'cresceu' : 'caiu'} ${formatMoney(Math.abs(delta))} em ${n} ${n === 1 ? 'mês' : 'meses'}.`,
    };
  }

  // Nota cheia equivale a seis classes com pesos iguais.
  const classes = new Map<string, number>();
  for (const i of liveInvestments(data.investments, data.rates, today)) classes.set(i.assetClass, (classes.get(i.assetClass) ?? 0) + investmentValueAt(i, monthOf(at), today));
  const invested = [...classes.values()].reduce((a, b) => a + b, 0);
  const effective = invested > 0 ? 1 / [...classes.values()].reduce((s, v) => s + (v / invested) ** 2, 0) : 0;
  const used = [...classes.values()].filter((v) => v > 0).length;

  return [
    make('poupanca', 'Capacidade de poupança', saving === null ? null : {
      score: clamp(saving / 0.2), hint: `Você guarda ${formatPct(saving, 0)} da renda; a referência é 20%.`,
    }, 'Registre suas receitas para calcular.'),
    make('reserva', 'Reserva de emergência', cover === null ? null : {
      score: clamp(cover / RESERVE_MONTHS), hint: `Cobre ${formatDecimal(cover, 1)} meses de despesas; o ideal é ${RESERVE_MONTHS}.`,
    }, 'Registre suas despesas para calcular.'),
    make('comprometimento', 'Comprometimento da renda', commitment === null ? null : {
      score: clamp((0.5 - commitment) / 0.35), hint: `Parcelas e dívidas ocupam ${formatPct(commitment, 0)} da renda; até 15% é confortável.`,
    }, 'Registre suas receitas para calcular.'),
    make('regularidade', 'Regularidade financeira', flows.length < 2 ? null : {
      score: clamp(positive / flows.length - (overdue ? 0.3 : 0)),
      hint: overdue ? 'Há fatura vencida em aberto.' : `${positive} de ${flows.length} meses fecharam no azul.`,
    }, 'São necessários dois meses completos de registros.'),
    make('evolucao', 'Evolução patrimonial', evolution, 'São necessários dois meses de histórico patrimonial.'),
    make('diversificacao', 'Diversificação dos ativos', start === null && !data.investments.length ? null : {
      score: invested > 0 ? clamp((effective - 1) / 5) : 0,
      hint: invested > 0 ? `Seus investimentos estão em ${used} ${used === 1 ? 'classe' : 'classes'} de ativos.` : 'Você ainda não registrou investimentos.',
    }, 'Registre investimentos para calcular.'),
  ];
}

/** Média ponderada só dos critérios com dados. */
export function weightedScore(criteria: readonly HealthCriterion[]): number | null {
  const valid = criteria.filter((c) => !c.noData);
  const weight = valid.reduce((s, c) => s + c.weight, 0);
  // Com menos de metade do peso apurado, uma nota passaria uma precisão que não existe.
  return weight >= 0.5 - 1e-9 ? Math.round(valid.reduce((s, c) => s + c.score * c.weight, 0) / weight) : null;
}

const labelOf = (score: number) =>
  (score >= 80 ? 'Excelente' : score >= 65 ? 'Boa' : score >= 50 ? 'Em evolução' : 'Pede atenção');

export function healthScore(data: FinanceData, today: DateISO, historyMonths = 12): HealthScore {
  const now = monthOf(today);
  const criteria = healthCriteria(data, now, today);
  const score = weightedScore(criteria);
  const start = firstMonth(data);
  const history: HealthScore['history'] = [];
  if (start) {
    for (const month of lastMonths(addMonthsToMonth(now, -1), historyMonths - 1)) {
      if (month < addMonthsToMonth(start, 2)) continue;
      const s = weightedScore(healthCriteria(data, month, today));
      if (s !== null) history.push({ month, score: s });
    }
  }
  if (score !== null) history.push({ month: now, score });
  return { score: score ?? 0, label: score === null ? 'Sem dados suficientes' : labelOf(score), criteria, history };
}
