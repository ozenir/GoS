import type { DateISO, ID, Period, Transaction, TransactionType } from '../types';
import { categoryById } from './categories';
import type { TransactionFlag } from './insights';
import { normalizeText } from './text';

export interface TransactionFilter {
  query?: string;
  accountId?: ID;
  cardId?: ID;
  categoryId?: string;
  type?: TransactionType;
  period?: Pick<Period, 'from' | 'to'> | null;
  flags?: TransactionFlag;
}

/** Mais recentes primeiro. Sem período, lançamentos futuros (parcelas a vencer) ficam de fora. */
export function filterTransactions(
  transactions: readonly Transaction[], f: TransactionFilter, today: DateISO, flags: Record<ID, TransactionFlag[]> = {},
): Transaction[] {
  const words = normalizeText(f.query ?? '').split(' ').filter(Boolean);
  // Permite buscar por valor: "45,90" encontra a compra de R$ 45,90.
  const value = (f.query ?? '').replace(/[^\d]/g, '');
  return transactions
    .filter((t) => {
      if (f.accountId && t.accountId !== f.accountId && t.toAccountId !== f.accountId) return false;
      if (f.cardId && t.cardId !== f.cardId) return false;
      if (f.categoryId && t.categoryId !== f.categoryId) return false;
      if (f.type && t.type !== f.type) return false;
      if (f.period ? t.date < f.period.from || t.date > f.period.to : t.date > today) return false;
      if (f.flags && !flags[t.id]?.includes(f.flags)) return false;
      if (words.length) {
        const text = normalizeText(`${t.description} ${t.merchant ?? ''} ${t.notes ?? ''} ${categoryById(t.categoryId).name}`);
        const byText = words.every((w) => text.includes(w));
        const byValue = value.length >= 2 && /^[\sR$\d.,]+$/i.test(f.query ?? '') && String(t.amount).startsWith(value);
        if (!byText && !byValue) return false;
      }
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time ?? '').localeCompare(a.time ?? '')));
}
