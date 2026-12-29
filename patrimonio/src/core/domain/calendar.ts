import type { CalendarDay, CalendarEvent, Cents, DateISO, FinanceData, MonthISO, ScheduledItem } from '../types';
import { cardInvoices } from './cards';
import { INVESTMENT_CATEGORY } from './categories';
import { debtCategory, scheduledCategory } from './categorize';
import {
  addDays, addMonths, addMonthsToMonth, dayInMonth, diffDays, diffMonthsOfMonth, monthEnd, monthOf, monthRange, monthStart,
} from './dates';
import { debtPaidIn } from './links';
import { accountEffects, availableBalance } from './ledger';

/** Ocorrências em [from, to], sempre contadas a partir da data original (31/jan → 28/fev → 31/mar). */
export function occurrences(item: Pick<ScheduledItem, 'date' | 'recurrence' | 'skipDates'>, from: DateISO, to: DateISO): DateISO[] {
  const all = everyDate(item, from, to);
  return item.skipDates?.length ? all.filter((d) => !item.skipDates!.includes(d)) : all;
}
function everyDate(item: Pick<ScheduledItem, 'date' | 'recurrence'>, from: DateISO, to: DateISO): DateISO[] {
  if (to < from || item.date > to) return [];
  if (item.recurrence === 'nenhuma') return item.date >= from ? [item.date] : [];
  const out: DateISO[] = [];
  if (item.recurrence === 'semanal') {
    const skip = Math.max(0, Math.ceil(diffDays(item.date, from) / 7));
    for (let d = addDays(item.date, skip * 7); d <= to; d = addDays(d, 7)) out.push(d);
    return out;
  }
  const step = item.recurrence === 'anual' ? 12 : 1;
  const start = Math.max(0, Math.floor(diffMonthsOfMonth(monthOf(item.date), monthOf(from)) / step));
  for (let k = start; ; k++) {
    const d = addMonths(item.date, k * step);
    if (d > to) break;
    if (d >= from) out.push(d);
  }
  return out;
}

export const scheduledTransactionId = (id: string, date: DateISO): string => `agenda:${id}:${date}`;

const signed = (e: Pick<CalendarEvent, 'type' | 'amount'>): Cents => (e.type === 'receber' ? e.amount : -e.amount);

/**
 * Tudo que mexe no caixa em [from, to]. Parcelas de cartão não viram evento: já estão dentro da fatura.
 * Parcelas de dívidas entram como 'parcela' e somem se houver compromisso com o mesmo valor no mesmo dia.
 */
export function cashEvents(data: FinanceData, from: DateISO, to: DateISO, today: DateISO): CalendarEvent[] {
  const events: CalendarEvent[] = [];
  for (const s of data.scheduled) {
    for (const date of occurrences(s, from, to)) {
      events.push({ id: `${s.id}:${date}`, date, title: s.title, type: s.type, amount: s.amount, done: s.doneDates.includes(date), scheduledId: s.id });
    }
  }
  for (const card of data.cards) {
    for (const inv of cardInvoices(data, card.id, today)) {
      if (inv.total <= 0 || inv.dueDate < from || inv.dueDate > to) continue;
      events.push({ id: `fatura:${card.id}:${inv.month}`, date: inv.dueDate, title: `Fatura ${card.name}`, type: 'fatura', amount: inv.total, done: inv.status === 'paga', cardId: card.id });
    }
  }
  const now = monthOf(today);
  for (const debt of data.debts) {
    if (debt.balance <= 0) continue;
    for (const month of monthRange(maxMonth(monthOf(from), now), monthOf(to))) {
      const date = dayInMonth(month, debt.dueDay);
      // Parcelas restantes contam a partir da próxima a vencer.
      const settled = debtPaidIn(data.transactions, debt.id, month);
      const firstDue = dayInMonth(now, debt.dueDay) >= today && !debtPaidIn(data.transactions, debt.id, now) ? now : addMonthsToMonth(now, 1);
      const k = diffMonthsOfMonth(firstDue, month);
      const paid = settled || date <= today && data.transactions.some((t) => t.type === 'despesa' && t.amount === debt.monthlyPayment && t.date === date);
      if (date < from || date > to || (k < 0 && !paid) || k >= debt.remainingInstallments) continue;
      if (events.some((e) => e.scheduledId && e.date === date && e.amount === debt.monthlyPayment)) continue;
      events.push({ id: `divida:${debt.id}:${month}`, date, title: debt.name, type: 'parcela', amount: debt.monthlyPayment, done: paid, debtId: debt.id });
    }
  }
  return events.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.title.localeCompare(b.title)));
}

const maxMonth = (a: MonthISO, b: MonthISO) => (a > b ? a : b);

/** Variações de saldo previstas por dia, de hoje até `to`. */
function projectedDeltas(data: FinanceData, today: DateISO, to: DateISO): Map<DateISO, Cents> {
  const deltas = new Map<DateISO, Cents>();
  const add = (date: DateISO, v: Cents) => deltas.set(date, (deltas.get(date) ?? 0) + v);
  // Contas a pagar vencidas nos últimos 30 dias pesam hoje; recebimentos atrasados não são dados como certos.
  for (const e of cashEvents(data, addDays(today, -30), to, today)) {
    if (e.done) continue;
    if (e.date >= today) add(e.date, signed(e));
    else if (e.type === 'pagar' || e.type === 'fatura') add(today, signed(e));
  }
  const active = new Set(data.accounts.filter((a) => !a.archived).map((a) => a.id));
  for (const t of data.transactions) {
    if (t.date <= today || t.date > to) continue;
    for (const [id, v] of accountEffects(t)) if (active.has(id)) add(t.date, v);
  }
  return deltas;
}

/** Saldo previsto ao fim de cada dia, de hoje a `to`. */
export function projectBalance(data: FinanceData, today: DateISO, to: DateISO): { date: DateISO; balance: Cents }[] {
  const deltas = projectedDeltas(data, today, to);
  let balance = availableBalance(data, today);
  const out: { date: DateISO; balance: Cents }[] = [];
  for (let d = today; d <= to; d = addDays(d, 1)) {
    balance += deltas.get(d) ?? 0;
    out.push({ date: d, balance });
  }
  return out;
}

/** Um item por dia do mês. Dias passados mostram o saldo real; hoje e os seguintes, o previsto. */
export function calendarMonth(data: FinanceData, month: MonthISO, today: DateISO): CalendarDay[] {
  const from = monthStart(month);
  const to = monthEnd(month);
  const events = cashEvents(data, from, to, today);
  // Lançamentos já registrados com data futura também aparecem no dia.
  for (const t of data.transactions) {
    if (t.date <= today || t.date < from || t.date > to || t.type === 'transferencia' || t.cardId) continue;
    events.push({ id: `lancamento:${t.id}`, date: t.date, title: t.description, type: t.type === 'receita' ? 'receber' : t.categoryId === INVESTMENT_CATEGORY ? 'aplicacao' : 'pagar', amount: t.amount, done: false, transactionId: t.id, categoryId: t.categoryId });
  }
  // Calculadas uma vez por origem: a sugestão percorre todos os termos.
  const categories = new Map([
    ...data.scheduled.map((s) => [s.id, scheduledCategory(s, data.rules)] as const), ...data.debts.map((d) => [d.id, debtCategory(d, data.rules)] as const),
  ]);
  for (const e of events) e.categoryId ??= categories.get(e.scheduledId ?? e.debtId ?? '');
  const future = to >= today ? new Map(projectBalance(data, today, to).map((p) => [p.date, p.balance])) : new Map<DateISO, Cents>();

  const active = new Set(data.accounts.filter((a) => !a.archived).map((a) => a.id));
  let balance = from < today ? availableBalance(data, addDays(from, -1)) : 0;
  const moves = new Map<DateISO, Cents>();
  for (const t of data.transactions) {
    if (t.date < from || t.date > to) continue;
    for (const [id, v] of accountEffects(t)) if (active.has(id)) moves.set(t.date, (moves.get(t.date) ?? 0) + v);
  }
  const days: CalendarDay[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    if (d < today) balance += moves.get(d) ?? 0;
    days.push({ date: d, events: events.filter((e) => e.date === d), projectedBalance: d < today ? balance : future.get(d) ?? 0 });
  }
  return days;
}

/** Menor saldo previsto na janela. */
export function lowestBalance(data: FinanceData, today: DateISO, days: number): { date: DateISO; balance: Cents } {
  return projectBalance(data, today, addDays(today, days)).reduce((min, p) => (p.balance < min.balance ? p : min));
}
