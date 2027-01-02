import type { Transaction } from '@/core';

/** Lançamentos que também movem uma fatura, dívida ou investimento: o valor é fixo e, fora a dívida, a categoria também. */
export function linkedTo(t: Transaction): 'fatura' | 'dívida' | 'investimento' | null {
  if (t.source !== 'manual') return null;
  if (t.externalId?.startsWith('fatura:')) return 'fatura';
  if (t.externalId?.startsWith('divida:')) return 'dívida';
  if (/^(aporte|resgate):/.test(t.externalId ?? '')) return 'investimento';
  return null;
}
export const fixedCategory = (t: Transaction): boolean => t.type === 'transferencia' || !['dívida', null].includes(linkedTo(t));
