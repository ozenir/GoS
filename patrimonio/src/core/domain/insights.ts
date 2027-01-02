import type { Cents, DateISO, ID, Transaction } from '../types';
import { addDays, diffDays, monthOf } from './dates';
import { merchantKey } from './categorize';
import { expenseOf } from './ledger';

export type TransactionFlag = 'duplicada' | 'incomum' | 'recorrente';
export interface Subscription { merchant: string; monthly: Cents; lastDate: DateISO; transactionIds: ID[] }

export function median(values: readonly number[]): number {
  if (!values.length) return 0;
  const s = [...values].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

const isCharge = (t: Transaction) => t.type === 'despesa' && expenseOf(t) > 0;

function byMerchant(transactions: readonly Transaction[], today: DateISO): Map<string, Transaction[]> {
  const map = new Map<string, Transaction[]>();
  for (const t of transactions) {
    if (!isCharge(t) || t.date > today) continue;
    const key = merchantKey(t);
    if (!key) continue;
    const list = map.get(key);
    if (list) list.push(t); else map.set(key, [t]);
  }
  for (const list of map.values()) list.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  return map;
}

/**
 * Mesma cobrança (valor, estabelecimento e origem) com até 1 dia de diferença. Marca só a repetida.
 * Quem repete isso com frequência (passagem, café) é hábito, não erro.
 */
export function findDuplicates(transactions: readonly Transaction[], today: DateISO): Transaction[] {
  const out: Transaction[] = [];
  for (const list of byMerchant(transactions, today).values()) {
    const pairs: Transaction[] = [];
    for (let i = 1; i < list.length; i++) {
      for (let j = i - 1; j >= 0 && diffDays(list[j].date, list[i].date) <= 1; j--) {
        const a = list[j];
        const b = list[i];
        if (a.amount !== b.amount || a.accountId !== b.accountId || a.cardId !== b.cardId) continue;
        if (a.installment && a.installment.groupId === b.installment?.groupId) continue;
        pairs.push(b);
        break;
      }
    }
    if (pairs.length <= 2) out.push(...pairs);
  }
  return out;
}

export interface Recurring { key: string; list: Transaction[]; amount: Cents; yearly: boolean; declared: boolean; stable: boolean }

/** Cobranças mensais: declaradas pelo usuário ou detectadas por 3+ intervalos de ~1 mês com valor parecido. */
export function findRecurring(transactions: readonly Transaction[], today: DateISO): Recurring[] {
  const out: Recurring[] = [];
  for (const [key, all] of byMerchant(transactions, today)) {
    const list = all.filter((t) => !t.installment);
    if (!list.length) continue;
    const last = list[list.length - 1];
    const declared = last.recurrence === 'mensal' || last.recurrence === 'anual';
    const amounts = list.map((t) => t.amount);
    const mid = median(amounts.slice(-6));
    const recent = list.slice(-6);
    const gaps = recent.slice(1).map((t, i) => diffDays(recent[i].date, t.date));
    const detected = list.length >= 3 && gaps.every((g) => g >= 25 && g <= 36)
      && recent.every((t) => Math.abs(t.amount - mid) <= mid * 0.25);
    if (!declared && !detected) continue;
    out.push({
      key, list, amount: last.amount, yearly: last.recurrence === 'anual', declared,
      stable: recent.every((t) => Math.abs(t.amount - mid) <= mid * 0.15),
    });
  }
  return out;
}

const NOT_SUBSCRIPTION = new Set([
  'moradia', 'contas', 'alimentacao', 'mercado', 'transporte', 'financiamentos', 'emprestimos', 'seguros', 'impostos', 'farmacia', 'investimentos',
]);

/** Assinaturas ativas: cobradas há no máximo 45 dias (ou 13 meses, se anuais). */
export function findSubscriptions(transactions: readonly Transaction[], today: DateISO): Subscription[] {
  const recurring = new Map(findRecurring(transactions, today).map((r) => [r.key, r]));
  const out: Subscription[] = [];
  for (const [key, all] of byMerchant(transactions, today)) {
    const list = all.filter((t) => !t.installment);
    const last = list[list.length - 1];
    if (!last) continue;
    const r = recurring.get(key);
    const isSub = last.categoryId === 'assinaturas'
      || (r !== undefined && r.stable && last.cardId !== undefined && !NOT_SUBSCRIPTION.has(last.categoryId));
    const yearly = last.recurrence === 'anual';
    if (!isSub || last.date < addDays(today, yearly ? -395 : -45)) continue;
    const month = monthOf(last.date);
    const lastCharge = yearly
      ? Math.round(last.amount / 12)
      : list.filter((t) => monthOf(t.date) === month && t.categoryId === last.categoryId).slice(-1)[0].amount;
    out.push({ merchant: last.merchant || last.description, monthly: lastCharge, lastDate: last.date, transactionIds: list.map((t) => t.id) });
  }
  return out.sort((a, b) => b.monthly - a.monthly);
}

export const MIN_HISTORY_UNUSUAL = 8;

/** Gasto muito acima do padrão da categoria (mediana + 5 desvios robustos e 3× a mediana). */
export function findUnusual(transactions: readonly Transaction[], today: DateISO): Transaction[] {
  const recurring = new Set(findRecurring(transactions, today).map((r) => r.key));
  const groups = new Map<string, Transaction[]>();
  for (const t of transactions) {
    if (!isCharge(t) || t.date > today || t.installment || t.recurrence !== 'nenhuma' || recurring.has(merchantKey(t))) continue;
    const list = groups.get(t.categoryId);
    if (list) list.push(t); else groups.set(t.categoryId, [t]);
  }
  // Abastecer sempre por R$ 200 é normal, mesmo que o resto do transporte custe R$ 20.
  const usual = new Map<string, number>();
  for (const [key, list] of byMerchant(transactions, today)) if (list.length >= 4) usual.set(key, median(list.map((t) => t.amount)));
  const out: Transaction[] = [];
  for (const list of groups.values()) {
    if (list.length < MIN_HISTORY_UNUSUAL + 1) continue;
    const amounts = list.map((t) => t.amount);
    const mid = median(amounts);
    const mad = Math.max(median(amounts.map((a) => Math.abs(a - mid))) * 1.4826, mid * 0.1);
    out.push(...list.filter((t) => t.amount > mid + 5 * mad && t.amount > 3 * mid && t.amount >= 10_000
      && t.amount > 2 * (usual.get(merchantKey(t)) ?? 0)));
  }
  return out;
}

export function transactionFlags(transactions: readonly Transaction[], today: DateISO): Record<ID, TransactionFlag[]> {
  const flags: Record<ID, TransactionFlag[]> = {};
  const add = (id: ID, f: TransactionFlag) => { (flags[id] ??= []).push(f); };
  for (const t of findDuplicates(transactions, today)) add(t.id, 'duplicada');
  for (const t of findUnusual(transactions, today)) add(t.id, 'incomum');
  const recurring = new Set<ID>();
  for (const r of findRecurring(transactions, today)) for (const t of r.list) recurring.add(t.id);
  for (const t of transactions) if (recurring.has(t.id) || (t.recurrence !== 'nenhuma' && t.type !== 'transferencia')) add(t.id, 'recorrente');
  return flags;
}
