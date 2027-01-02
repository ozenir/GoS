import type {
  CardSummary, Cents, CreditCard, DateISO, FinanceData, ID, InstallmentCommitment, Invoice, InvoiceStatus, MonthISO, Transaction,
} from '../types';
import {
  addMonthsToMonth, dayInMonth, diffMonthsOfMonth, monthOf, monthRange,
} from './dates';
import { monthlyAverages } from './ledger';

type CardData = Pick<FinanceData, 'cards' | 'transactions' | 'paidInvoices'>;

export const invoiceKey = (cardId: ID, month: MonthISO): string => `${cardId}:${month}`;
/** externalId da transferência gerada ao pagar uma fatura. */
export const invoicePaymentId = (cardId: ID, month: MonthISO): string => `fatura:${invoiceKey(cardId, month)}`;

/** Fatura do mês de vencimento `month`. Vencimento antes (ou no dia) do fechamento cai no mês seguinte ao fechamento. */
export function invoiceDates(card: Pick<CreditCard, 'closingDay' | 'dueDay'>, month: MonthISO) {
  const closingMonth = card.closingDay < card.dueDay ? month : addMonthsToMonth(month, -1);
  return { closingDate: dayInMonth(closingMonth, card.closingDay), dueDate: dayInMonth(month, card.dueDay) };
}

/** Mês de vencimento da fatura que recebe uma compra. No dia do fechamento a compra já vai para a próxima. */
export function invoiceMonthFor(card: Pick<CreditCard, 'closingDay' | 'dueDay'>, date: DateISO): MonthISO {
  const m = monthOf(date);
  const closingMonth = date < dayInMonth(m, card.closingDay) ? m : addMonthsToMonth(m, 1);
  return card.closingDay < card.dueDay ? closingMonth : addMonthsToMonth(closingMonth, 1);
}

const chargeOf = (t: Transaction): Cents => (t.type === 'receita' ? -t.amount : t.amount);

export interface Charge { t: Transaction; month: MonthISO; amount: Cents; /** data da compra (1ª parcela) */ committed: DateISO }

/**
 * Lançamentos do cartão com a fatura de cada um. Parcelas seguem a fatura da primeira, mês a mês:
 * calcular pela data de cada uma colocaria duas na mesma fatura em meses curtos (29/jan → 28/fev).
 */
export function cardCharges(card: CreditCard, transactions: readonly Transaction[]): Charge[] {
  const own = transactions.filter((t) => t.cardId === card.id && t.type !== 'transferencia');
  const first = new Map<ID, Transaction>();
  for (const t of own) {
    if (!t.installment) continue;
    const cur = first.get(t.installment.groupId);
    if (!cur || t.installment.number < cur.installment!.number) first.set(t.installment.groupId, t);
  }
  return own.map((t) => {
    const base = t.installment ? first.get(t.installment.groupId)! : t;
    const offset = t.installment ? t.installment.number - base.installment!.number : 0;
    return {
      t, amount: chargeOf(t), committed: base.date,
      month: addMonthsToMonth(invoiceMonthFor(card, base.date), offset),
    };
  });
}

function statusOf(card: CreditCard, month: MonthISO, total: Cents, paid: boolean, today: DateISO): InvoiceStatus {
  if (paid) return 'paga';
  const { closingDate, dueDate } = invoiceDates(card, month);
  if (today < closingDate) return month === invoiceMonthFor(card, today) ? 'aberta' : 'futura';
  if (total <= 0) return 'paga'; // nada a pagar
  return today <= dueDate ? 'fechada' : 'vencida';
}

const byDateDesc = (a: Transaction, b: Transaction) =>
  (a.date === b.date ? (b.time ?? '').localeCompare(a.time ?? '') : a.date < b.date ? 1 : -1);

function buildInvoice(card: CreditCard, month: MonthISO, charges: Charge[], paidInvoices: readonly string[], today: DateISO): Invoice {
  const own = charges.filter((c) => c.month === month);
  const total = own.reduce((s, c) => s + c.amount, 0);
  return {
    cardId: card.id, month, ...invoiceDates(card, month), total,
    status: statusOf(card, month, total, paidInvoices.includes(invoiceKey(card.id, month)), today),
    transactions: own.map((c) => c.t).sort(byDateDesc),
  };
}

/** Faturas em ordem crescente de mês, da primeira com lançamentos até a última com parcelas (no mínimo a próxima). */
export function cardInvoices(data: CardData, cardId: ID, today: DateISO): Invoice[] {
  const card = data.cards.find((c) => c.id === cardId);
  if (!card) return [];
  const charges = cardCharges(card, data.transactions);
  const open = invoiceMonthFor(card, today);
  let from = open;
  let to = addMonthsToMonth(open, 1);
  for (const c of charges) {
    if (c.month < from) from = c.month;
    if (c.month > to) to = c.month;
  }
  return monthRange(from, to).map((m) => buildInvoice(card, m, charges, data.paidInvoices, today));
}

/** Transferência que quitou a fatura, se registrada pelo app. */
const paymentDate = (data: CardData, cardId: ID, month: MonthISO): DateISO | undefined =>
  data.transactions.find((t) => t.externalId === invoicePaymentId(cardId, month))?.date;

/**
 * Dívida do cartão em `at`: tudo que foi comprado até a data e ainda não foi pago,
 * incluindo parcelas futuras já assumidas.
 */
export function cardDebt(data: CardData, card: CreditCard, at: DateISO): Cents {
  const paid = new Map<MonthISO, boolean>();
  const isPaid = (month: MonthISO) => {
    let v = paid.get(month);
    if (v === undefined) {
      v = data.paidInvoices.includes(invoiceKey(card.id, month))
        && (paymentDate(data, card.id, month) ?? invoiceDates(card, month).closingDate) <= at;
      paid.set(month, v);
    }
    return v;
  };
  let total = 0;
  for (const c of cardCharges(card, data.transactions)) {
    if (c.committed <= at && !isPaid(c.month)) total += c.amount;
  }
  return total;
}

export const totalCardDebt = (data: CardData, at: DateISO): Cents =>
  data.cards.reduce((s, c) => s + cardDebt(data, c, at), 0);

export function cardSummary(data: CardData, card: CreditCard, today: DateISO): CardSummary {
  const invoices = cardInvoices(data, card.id, today);
  const open = invoiceMonthFor(card, today);
  // A fatura fechada e ainda não paga tem prioridade sobre a aberta: é a que exige ação.
  const current = invoices.find((i) => i.status === 'vencida' || i.status === 'fechada') ?? invoices.find((i) => i.month === open)!;
  const charges = cardCharges(card, data.transactions);
  const next = invoices.find((i) => i.month === addMonthsToMonth(current.month, 1))
    ?? buildInvoice(card, addMonthsToMonth(current.month, 1), charges, data.paidInvoices, today);
  const used = Math.max(0, cardDebt(data, card, today));
  return {
    card, used, available: card.limit - used,
    usedPct: card.limit > 0 ? used / card.limit : used > 0 ? 1 : 0,
    current, next,
    futureInstallments: charges
      .filter((c) => c.t.installment && c.month > open && c.committed <= today)
      .reduce((s, c) => s + c.amount, 0),
  };
}

/**
 * Compromissos por mês a partir do atual: parcelas de cartão (pelo vencimento da fatura) + parcelas de dívidas.
 * incomePct usa a renda média dos últimos 6 meses completos.
 */
export function commitments(data: FinanceData, count: number, today: DateISO): InstallmentCommitment[] {
  const start = monthOf(today);
  const totals = new Array<number>(Math.max(0, count)).fill(0);
  for (const card of data.cards) {
    for (const c of cardCharges(card, data.transactions)) {
      const i = diffMonthsOfMonth(start, c.month);
      if (c.t.installment && c.committed <= today && i >= 0 && i < totals.length) totals[i] += c.amount;
    }
  }
  const { income } = monthlyAverages(data.transactions, today);
  return totals.map((cards, i) => {
    const total = cards + data.debts.reduce((s, d) => s + (d.balance > 0 && i < d.remainingInstallments ? d.monthlyPayment : 0), 0);
    return { month: addMonthsToMonth(start, i), total, incomePct: income > 0 ? total / income : null };
  });
}
