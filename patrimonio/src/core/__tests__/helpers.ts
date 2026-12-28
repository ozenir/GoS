import type { CreditCard, FinanceData, Transaction } from '../types';
import { emptyData } from '../domain/empty';

let n = 0;
export const tx = (p: Partial<Transaction>): Transaction => ({
  id: `t${++n}`, type: 'despesa', amount: 1000, date: '2026-01-10', description: 'Compra', categoryId: 'outros', method: 'pix', recurrence: 'nenhuma', source: 'manual',
  ...(p.cardId || p.type === 'transferencia' ? {} : { accountId: 'a' }), ...p,
});
export const card = (p: Partial<CreditCard> = {}): CreditCard => ({
  id: 'c', name: 'Cartão', institutionId: 'nubank', brand: 'visa', last4: '1234', limit: 500_000, closingDay: 3, dueDay: 10, ...p,
});
export const data = (p: Partial<FinanceData> = {}): FinanceData => ({
  ...emptyData('2026-01-15'),
  accounts: [
    { id: 'a', name: 'Conta A', institutionId: 'itau', kind: 'corrente', openingBalance: 100_000, source: 'manual' },
    { id: 'b', name: 'Conta B', institutionId: 'nubank', kind: 'pagamento', openingBalance: 0, source: 'manual' },
  ],
  ...p,
});
