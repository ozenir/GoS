import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {}, getAllKeys: async () => [], multiRemove: async () => {} } }));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));

import type { Category, Debt } from '../types';
import { migrate, parseBackup, serializeBackup } from '../domain/backup';
import { SCHEMA_VERSION } from '../domain/empty';
import { allCategories, CATEGORIES, categoryById, chartSlots, setCustomCategories } from '../domain/categories';
import { categoryMoves, debtCategory, suggestCategoryWith } from '../domain/categorize';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';
import { type Entry, join, merge, remember, split } from '../sync/records';
import { data, tx } from './helpers';

const s = () => useFinance.getState();
const NEW = { name: 'Jardim', kind: 'despesa', icon: 'sprout', colorSlot: 7 } as const;
const own: Category = { id: 'cat-1', ...NEW };
const start = () => { s().startEmpty('Ana'); return s().addAccount({ name: 'Conta', institutionId: 'itau', kind: 'corrente', openingBalance: 100_000 }); };
const spend = (accountId: string, categoryId: string, description = 'Compra') =>
  s().addTransaction({ type: 'despesa', amount: 1_000, date: systemToday(), description, categoryId, accountId, method: 'pix', recurrence: 'nenhuma' });
const debt = (p: Partial<Debt>): Debt => ({ id: 'd', name: 'Apartamento', kind: 'financiamento', balance: 100_000, monthlyPayment: 1_000, monthlyRate: 0, remainingInstallments: 100, dueDay: 5, ...p });
afterEach(() => { s().eraseAll(); setCustomCategories([]); });

describe('catálogo', () => {
  it('ids e nomes são únicos em cada tipo, e "Outros" fecha a lista', () => {
    expect(new Set(CATEGORIES.map((c) => c.id)).size).toBe(CATEGORIES.length);
    expect(allCategories('despesa').at(-1)!.id).toBe('outros');
    expect(allCategories('receita').at(-1)!.id).toBe('outras_receitas');
  });
  it('em um gráfico, categorias da mesma cor não se confundem, e a cor não depende de quem gastou mais', () => {
    const pick = ['moradia', 'compras', 'mercado', 'farmacia', 'financiamentos', 'saude'].map(categoryById);
    const slots = chartSlots(pick);
    expect(new Set(slots.values()).size).toBe(pick.length);
    expect(chartSlots([...pick].reverse())).toEqual(slots);
  });
  it('a parcela segue o tipo da dívida, e uma regra da pessoa vence', () => {
    expect(debtCategory(debt({}))).toBe('financiamentos');
    expect(debtCategory(debt({ kind: 'consignado' }))).toBe('emprestimos');
    expect(debtCategory(debt({ kind: 'outro', name: 'IPVA atrasado' }))).toBe('impostos');
    expect(debtCategory(debt({}), [{ id: 'r', pattern: 'apartamento', categoryId: 'moradia', learned: true }])).toBe('moradia');
  });
});

describe('categorias da pessoa', () => {
  it('cria, renomeia e usa em tudo; o nome vira sugestão', () => {
    const a = start();
    const id = s().addCategory(NEW);
    expect(allCategories('despesa').at(-2)!.id).toBe(id);
    expect(suggestCategoryWith('Material para o jardim', 'despesa').categoryId).toBe(id);
    spend(a, id);
    s().setBudget(id, 5_000);
    s().updateCategory(id, { name: 'Horta' });
    expect(categoryById(id).name).toBe('Horta');
    expect(() => s().addCategory({ ...NEW, name: ' horta ' })).toThrow('Já existe');
    expect(() => s().addCategory({ ...NEW, name: 'Farmacia' })).toThrow('Já existe a categoria Farmácia');
    expect(() => s().addCategory({ ...NEW, name: '  ' })).toThrow('nome');
  });
  it('ao excluir, as movimentações vão para onde a pessoa disser, e limite e regras saem', () => {
    const a = start();
    const id = s().addCategory(NEW);
    const t = spend(a, id, 'Viveiro');
    s().recategorize(t, id, { learn: true });
    s().setBudget(id, 5_000);
    expect(() => s().removeCategory(id, 'salario')).toThrow('Escolha');
    expect(s().removeCategory(id, 'pet')).toBe(1);
    expect(s()).toMatchObject({ categories: [], budgets: [], rules: [] });
    expect(s().transactions[0].categoryId).toBe('pet');
  });
  it('entra no backup, e um backup antigo, sem categorias, continua abrindo', () => {
    const d = data({ categories: [own], transactions: [tx({ categoryId: own.id })] });
    expect(parseBackup(serializeBackup(d, 'x')).categories).toEqual([own]);
    const { categories: _c, ...old } = data({ transactions: [tx({ categoryId: 'alimentacao' })] });
    expect(parseBackup(JSON.stringify({ app: 'patrimonio', schemaVersion: 1, data: { ...old, schemaVersion: 1 } }))).toMatchObject({ schemaVersion: SCHEMA_VERSION, categories: [] });
    // O backup sai com a versão que está nos dados: sem isto, um aparelho atualizado geraria backups marcados como antigos.
    expect(migrate({ ...old, schemaVersion: 1 }, 1)).toMatchObject({ schemaVersion: SCHEMA_VERSION, categories: [] });
  });
  it('excluída, leva os compromissos e as dívidas para a categoria escolhida', () => {
    start();
    const id = s().addCategory(NEW);
    s().addScheduled({ title: 'Jardineiro', type: 'pagar', amount: 5_000, date: systemToday(), recurrence: 'mensal', categoryId: id });
    s().removeCategory(id, 'moradia');
    expect(s().scheduled[0].categoryId).toBe('moradia');
  });
  it('datas excluídas de um compromisso em dois aparelhos se somam', () => {
    const item = { id: 'c', title: 'Aluguel', type: 'pagar' as const, amount: 100, date: '2026-01-10', recurrence: 'mensal' as const, doneDates: [] };
    const base = split(data({ scheduled: [item] }));
    const here = split(data({ scheduled: [{ ...item, skipDates: ['2026-02-10'] }] }));
    const out = merge(here, remember({}, [...base] as Entry[]), [['scheduled/c', { ...item, skipDates: ['2026-03-10'], categoryId: own.id }]], { 'scheduled/c': item });
    expect(join(out, data())).toMatchObject({ scheduled: [{ skipDates: ['2026-02-10', '2026-03-10'], categoryId: own.id }], categories: [{ id: own.id }] });
  });
  it('apagada em um aparelho e usada em outro: volta com o nome que tinha', () => {
    const base = split(data({ categories: [own] }));
    const seen = remember({}, [...base] as Entry[]);
    const mine = split(data({ categories: [own], transactions: [tx({ id: 'x', categoryId: own.id })] }));
    const there = merge(mine, seen, [[`categories/${own.id}`, null]], {});
    expect(join(there, data()).categories).toEqual([own]);
    // E no sentido contrário: apaguei aqui o que lá acabou de ser usado.
    const back = merge(split(data()), seen, [['transactions/x', mine.get('transactions/x')]], { [`categories/${own.id}`]: own });
    expect(join(back, data()).categories).toEqual([own]);
  });
});

describe('organizar o que já existia', () => {
  it('propõe só o que ficou mais preciso, e não toca no que já está em uma categoria nova', () => {
    const list = [
      tx({ id: '1', description: 'Parcela do financiamento' }), tx({ id: '2', description: 'Drogasil', categoryId: 'saude' }), tx({ id: '3', description: 'Restaurante Lua', categoryId: 'alimentacao' }),
      tx({ id: '4', description: 'Drogasil', categoryId: 'pet' }), tx({ id: '5', description: 'Parcela Apartamento', externalId: 'divida:d:2026-01:1000' }),
    ];
    expect(categoryMoves(data({ transactions: list, debts: [debt({})] }))).toEqual([
      { categoryId: 'financiamentos', ids: ['1', '5'], examples: ['Parcela do financiamento', 'Parcela Apartamento'] },
      { categoryId: 'farmacia', ids: ['2'], examples: ['Drogasil'] },
    ]);
  });
  it('muda só o que foi aceito, inclusive a parcela de uma dívida, sem mexer em valores', () => {
    const a = start();
    const d = s().addDebt({ name: 'Apartamento', kind: 'financiamento', balance: 100_000, monthlyPayment: 1_000, monthlyRate: 0, remainingInstallments: 100, dueDay: 5 });
    const paid = s().payDebtInstallment(d, a);
    expect(s().transactions[0].categoryId).toBe('financiamentos');
    s().recategorize(paid, 'outros', { learn: false });
    const drug = spend(a, 'saude', 'Drogasil');
    const moves = categoryMoves(s());
    expect(moves.map((m) => m.categoryId).sort()).toEqual(['farmacia', 'financiamentos']);
    expect(s().moveToCategories(moves.filter((m) => m.categoryId === 'financiamentos'))).toBe(1);
    expect(s().transactions.find((t) => t.id === paid)).toMatchObject({ categoryId: 'financiamentos', amount: 1_000 });
    expect(s().transactions.find((t) => t.id === drug)!.categoryId).toBe('saude');
    expect(s().debts[0].balance).toBe(99_000);
  });
});
