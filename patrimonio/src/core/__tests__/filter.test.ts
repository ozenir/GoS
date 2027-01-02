import { describe, expect, it } from 'vitest';

import { accountChoices, accountName, filterTransactions } from '../domain/filter';
import type { Account } from '../types';
import { tx } from './helpers';

const conta = (id: string, name: string, extra: Partial<Account> = {}): Account => ({ id, name, institutionId: 'itau', kind: 'corrente', openingBalance: 0, source: 'manual', ...extra });
const TODAY = '2026-01-31';

describe('contas no filtro', () => {
  it('conta removida e criada de novo é uma opção só, com o histórico inteiro', () => {
    const accounts = [conta('velha', 'Ana', { archived: true }), conta('nova', 'ana', { institutionId: 'nubank' }), conta('b1', 'Bia', { archived: true }), conta('b2', 'Bia')];
    const list = [tx({ accountId: 'velha' }), tx({ accountId: 'nova' }), tx({ accountId: 'b1' }), tx({ type: 'transferencia', accountId: 'b2', toAccountId: 'velha' })];
    const choices = accountChoices(accounts);
    expect(choices.map((c) => [c.name, c.ids])).toEqual([['ana', ['nova', 'velha']], ['Bia', ['b2', 'b1']]]);
    expect(filterTransactions(list, { accountIds: choices[0].ids }, TODAY)).toHaveLength(3);
    expect(filterTransactions(list, { accountIds: choices[1].ids }, TODAY)).toHaveLength(2);
    expect(accountName(accounts, 'velha')).toBe('ana');
  });
  it('conta removida some do filtro e dos lançamentos, que continuam no extrato', () => {
    const accounts = [conta('x', 'Antiga', { archived: true }), conta('a', 'Ana')];
    const list = [tx({ accountId: 'x' }), tx({ accountId: 'a' })];
    expect(accountChoices(accounts).map((c) => c.name)).toEqual(['Ana']);
    expect(accountName(accounts, 'x')).toBeUndefined();
    expect(accountName(accounts, 'a')).toBe('Ana');
    expect(filterTransactions(list, {}, TODAY)).toHaveLength(2);
  });
  it('duas contas ativas com o mesmo nome continuam separadas, e a removida fica com a do mesmo banco', () => {
    const accounts = [conta('n', 'Ana', { institutionId: 'nubank' }), conta('i', 'Ana'), conta('v', 'Ana', { archived: true })];
    expect(accountChoices(accounts).map((c) => c.ids)).toEqual([['n'], ['i', 'v']]);
  });
});
