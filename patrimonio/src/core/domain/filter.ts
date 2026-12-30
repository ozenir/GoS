import type { Account, DateISO, ID, Period, Transaction, TransactionType } from '../types';
import { categoryOf } from './categories';
import type { TransactionFlag } from './insights';
import { normalizeText } from './text';

export interface TransactionFilter {
  query?: string;
  /** Mais de um id quando uma conta excluída continua em outra com o mesmo nome. */
  accountIds?: readonly ID[];
  cardId?: ID;
  categoryId?: string;
  type?: TransactionType;
  period?: Pick<Period, 'from' | 'to'> | null;
  flags?: TransactionFlag;
}

export interface AccountChoice { id: ID; name: string; institutionId: string; ids: ID[]; removed: boolean }

/**
 * As contas para escolher em um filtro. Excluir uma conta com lançamentos só a arquiva: se há outra com o mesmo nome, as duas são uma opção só,
 * com o histórico inteiro. Sem outra, a excluída aparece no fim, e só se tiver lançamentos.
 */
export function accountChoices(accounts: readonly Account[], transactions: readonly Transaction[]): AccountChoice[] {
  const out: AccountChoice[] = accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name, institutionId: a.institutionId, ids: [a.id], removed: false }));
  const used = new Set(transactions.flatMap((t) => [t.accountId, t.toAccountId]));
  for (const a of accounts) {
    if (!a.archived || !used.has(a.id)) continue;
    const same = out.filter((x) => normalizeText(x.name) === normalizeText(a.name));
    // Com duas contas ativas de mesmo nome, vale a do mesmo banco.
    const home = same.find((x) => x.institutionId === a.institutionId) ?? same[0];
    if (home) home.ids.push(a.id);
    else out.push({ id: a.id, name: a.name, institutionId: a.institutionId, ids: [a.id], removed: true });
  }
  return out;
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
      if (f.accountIds && !f.accountIds.some((id) => t.accountId === id || t.toAccountId === id)) return false;
      if (f.cardId && t.cardId !== f.cardId) return false;
      if (f.categoryId && t.categoryId !== f.categoryId) return false;
      if (f.type && t.type !== f.type) return false;
      if (f.period ? t.date < f.period.from || t.date > f.period.to : t.date > today) return false;
      if (f.flags && !flags[t.id]?.includes(f.flags)) return false;
      if (words.length) {
        const text = normalizeText(`${t.description} ${t.merchant ?? ''} ${t.notes ?? ''} ${categoryOf(t).name}`);
        const byText = words.every((w) => text.includes(w));
        const byValue = value.length >= 2 && /^[\sR$\d.,]+$/i.test(f.query ?? '') && String(t.amount).startsWith(value);
        if (!byText && !byValue) return false;
      }
      return true;
    })
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time ?? '').localeCompare(a.time ?? '')));
}
