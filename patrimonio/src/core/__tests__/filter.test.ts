import { describe, expect, it } from 'vitest';

import { accountChoices, filterTransactions } from '../domain/filter';
import type { Account } from '../types';
import { tx } from './helpers';

const conta = (id: string, name: string, extra: Partial<Account> = {}): Account => ({ id, name, institutionId: 'itau', kind: 'corrente', openingBalance: 0, source: 'manual', ...extra });
const TODAY = '2026-01-31';

describe('contas no filtro', () => {
  it('conta excluída e criada de novo é uma opção só, com o histórico inteiro', () => {
    const accounts = [conta('velha', 'Ana', { archived: true }), conta('nova', 'ana ', { institutionId: 'nubank' }), conta('b1', 'Bia', { archived: true }), conta('b2', 'Bia')];
    const list = [tx({ accountId: 'velha' }), tx({ accountId: 'nova' }), tx({ accountId: 'b1' }), tx({ type: 'transferencia', accountId: 'b2', toAccountId: 'velha' })];
    const choices = accountChoices(accounts, list);
    expect(choices.map((c) => [c.name.trim(), c.ids, c.removed])).toEqual([['ana', ['nova', 'velha'], false], ['Bia', ['b2', 'b1'], false]]);
    expect(filterTransactions(list, { accountIds: choices[0].ids }, TODAY)).toHaveLength(3);
    expect(filterTransactions(list, { accountIds: choices[1].ids }, TODAY)).toHaveLength(2);
    expect(filterTransactions(list, {}, TODAY)).toHaveLength(4);
  });
  it('excluída sem substituta fica no fim, uma vez, e só com lançamentos', () => {
    const accounts = [conta('x1', 'Antiga', { archived: true }), conta('x2', 'Antiga', { archived: true }), conta('vazia', 'Vazia', { archived: true }), conta('a', 'Ana')];
    expect(accountChoices(accounts, [tx({ accountId: 'x1' }), tx({ accountId: 'x2' })])).toEqual([
      { id: 'a', name: 'Ana', institutionId: 'itau', ids: ['a'], removed: false }, { id: 'x1', name: 'Antiga', institutionId: 'itau', ids: ['x1', 'x2'], removed: true },
    ]);
  });
  it('duas contas ativas com o mesmo nome continuam separadas, e a excluída fica com a do mesmo banco', () => {
    const accounts = [conta('n', 'Ana', { institutionId: 'nubank' }), conta('i', 'Ana'), conta('v', 'Ana', { archived: true })];
    expect(accountChoices(accounts, [tx({ accountId: 'v' })]).map((c) => c.ids)).toEqual([['n'], ['i', 'v']]);
  });
});
