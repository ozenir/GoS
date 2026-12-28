import type { Transaction } from '@/core';

/** Lançamentos que também movem uma fatura, dívida ou investimento: valor e categoria são fixos. */
export function linkedTo(t: Transaction): 'fatura' | 'dívida' | 'investimento' | null {
  if (t.source !== 'manual') return null;
  if (t.externalId?.startsWith('fatura:')) return 'fatura';
  if (t.externalId?.startsWith('divida:')) return 'dívida';
  if (t.externalId?.startsWith('aporte:')) return 'investimento';
  return null;
}
