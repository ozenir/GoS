import { describe, expect, it } from 'vitest';
import type { Transaction } from '../types';
import { budgetSummary, projectCategory } from '../domain/budget';
import { calendarMonth, occurrences, projectBalance } from '../domain/calendar';
import { applyRecategorize, suggestCategoryWith } from '../domain/categorize';
import { findDuplicates, findRecurring, findSubscriptions, findUnusual, transactionFlags } from '../domain/insights';
import { healthCriteria, healthScore, weightedScore } from '../domain/health';
import { smartAlerts } from '../domain/alerts';
import { monthlyReport } from '../domain/report';
import { safeToSpend } from '../domain/assistant';
import { normalizeMerchant } from '../domain/text';
import { card, data, tx } from './helpers';

const T = '2026-01-15';
const cat = (d: string, type: 'receita' | 'despesa' = 'despesa') => suggestCategoryWith(d, type).categoryId;

describe('categorização', () => {
  it('reconhece estabelecimentos brasileiros sem depender de acento ou caixa', () => {
    const cases: [string, string][] = [
      ['PAG*PAO DE ACUCAR 0123', 'mercado'], ['Pão de Açúcar', 'mercado'], ['IFD*RESTAURANTE DO ZE', 'alimentacao'], ['UBER *TRIP', 'transporte'], ['UBER EATS', 'alimentacao'],
      ['POSTO SHELL BR 101', 'transporte'], ['DROGASIL 1234', 'farmacia'], ['Netflix.com', 'assinaturas'], ['ALUGUEL JANEIRO', 'moradia'], ['UDEMY', 'educacao'], ['CINEMARK', 'lazer'],
      ['APLICACAO RDB', 'investimentos'], ['XYZ COMERCIO', 'outros'], ['BARBEARIA DO JOAO', 'beleza'],
      ['Parcela do financiamento', 'financiamentos'], ['Financiamento do carro', 'financiamentos'], ['Empréstimo Caixa', 'emprestimos'], ['Petz', 'pet'], ['SMART FIT', 'academia'],
      ['Mercado Livre', 'compras'], ['Amazon Prime', 'assinaturas'], ['Amazon', 'compras'], ['Apple.com/bill', 'assinaturas'], ['ENEL SP', 'contas'], ['IPTU 2026', 'impostos'],
      ['Seguro do carro', 'seguros'], ['Lojas Renner', 'roupas'], ['Airbnb', 'viagem'], ['Parcela da casa', 'financiamentos'], ['Plano de saúde', 'saude'],
    ];
    for (const [d, c] of cases) expect([d, cat(d)]).toEqual([d, c]);
    expect(cat('SALARIO EMPRESA X', 'receita')).toBe('salario');
    expect(cat('ALUGUEL RECEBIDO', 'receita')).toBe('alugueis');
    expect(cat('RESGATE RDB', 'receita')).toBe('investimentos');
    expect(cat('PIX RECEBIDO MARIA', 'receita')).toBe('outras_receitas');
  });
  it('regra aprendida vence a embutida', () => {
    const rules = [{ id: 'r', pattern: 'uber', categoryId: 'lazer', learned: true }];
    expect(suggestCategoryWith('Uber Eats', 'despesa', rules).categoryId).toBe('lazer');
    expect(suggestCategoryWith('Uber', 'receita', rules).categoryId).toBe('outras_receitas');
  });
  it('normaliza variações do mesmo estabelecimento', () => {
    expect(normalizeMerchant('COMPRA CARTAO - PADARIA REAL 0123 SP')).toBe('padaria real');
    expect(normalizeMerchant('Padaria Réal')).toBe('padaria real');
    expect(normalizeMerchant('99 12345')).toBe('');
  });
  it('aprende, aplica aos parecidos e respeita escolhas manuais', () => {
    const list = [
      tx({ id: '1', description: 'MERCEARIA LUA 01', autoCategorized: true }), tx({ id: '2', description: 'Mercearia Lua 77', autoCategorized: true }),
      tx({ id: '3', description: 'Mercearia Lua', categoryId: 'lazer' }), tx({ id: '4', description: 'Mercearia Sol', autoCategorized: true }),
    ];
    const r = applyRecategorize(list, [], '1', 'alimentacao', true, () => 'r1');
    expect(r.changed).toBe(2);
    expect(r.transactions.map((t) => t.categoryId)).toEqual(['alimentacao', 'alimentacao', 'lazer', 'outros']);
    expect(r.rules).toEqual([{ id: 'r1', pattern: 'mercearia lua', categoryId: 'alimentacao', learned: true }]);
    // Mudar de ideia substitui a regra em vez de acumular duas em conflito.
    expect(applyRecategorize(r.transactions, r.rules, '1', 'outros', true, () => 'r2').rules).toHaveLength(1);
    expect(applyRecategorize(list, [], '1', 'alimentacao', false, () => 'r').changed).toBe(1);
  });
});

describe('detecções', () => {
  it('marca só a cobrança repetida', () => {
    const a = tx({ id: 'x1', description: 'Farmácia', amount: 5_000, date: '2026-01-10' });
    const b = { ...a, id: 'x2', date: '2026-01-11' };
    expect(findDuplicates([a, b], T).map((t) => t.id)).toEqual(['x2']);
    expect(findDuplicates([a, { ...b, date: '2026-01-13' }], T)).toEqual([]);
    expect(findDuplicates([a, { ...b, amount: 5_001 }], T)).toEqual([]);
    expect(findDuplicates([a, { ...b, accountId: 'b' }], T)).toEqual([]);
  });
  it('não chama hábito nem parcela de duplicidade', () => {
    const bus = Array.from({ length: 10 }, (_, i) => tx({ description: 'Metrô', amount: 520, date: `2026-01-${String(i + 1).padStart(2, '0')}` }));
    expect(findDuplicates(bus, T)).toEqual([]);
    const parts = [1, 2].map((n) => tx({ description: 'Loja', date: '2026-01-10', installment: { groupId: 'g', number: n, total: 2 } }));
    expect(findDuplicates(parts, T)).toEqual([]);
  });
  it('só acusa gasto incomum com histórico suficiente', () => {
    const base = (n: number) => Array.from({ length: n }, (_, i) => tx({ description: `Mercado ${'abcdefghijkl'[i]}x`, categoryId: 'alimentacao', amount: 5_000 + i * 100 }));
    const big = tx({ id: 'big', description: 'Churrascaria', categoryId: 'alimentacao', amount: 60_000 });
    expect(findUnusual([...base(4), big], T)).toEqual([]);
    expect(findUnusual([...base(10), big], T).map((t) => t.id)).toEqual(['big']);
    expect(findUnusual(base(10), T)).toEqual([]);
  });
  it('detecta recorrência mensal e ignora mercado frequente', () => {
    const net = ['2025-10-05', '2025-11-05', '2025-12-05', '2026-01-05'].map((date, i) => tx({ description: 'Netflix', date, cardId: 'c', categoryId: 'assinaturas', amount: i === 3 ? 5_990 : 4_490 }));
    const market = ['2025-12-01', '2025-12-08', '2025-12-15', '2025-12-22'].map((date) => tx({ description: 'Mercado', date, categoryId: 'alimentacao', amount: 20_000 }));
    expect(findRecurring(market, T)).toEqual([]);
    expect(findSubscriptions([...net, ...market], T)).toMatchObject([{ merchant: 'Netflix', monthly: 5_990, lastDate: '2026-01-05' }]);
    expect(findSubscriptions(net, '2026-04-01')).toEqual([]); // cancelada
    expect(transactionFlags(market, T)).toEqual({});
  });
  it('assinatura anual entra pelo valor mensal', () => {
    expect(findSubscriptions([tx({ description: 'Domínio', categoryId: 'assinaturas', recurrence: 'anual', amount: 12_000, date: '2025-06-10' })], T)[0].monthly).toBe(1_000);
  });
});

describe('orçamento', () => {
  it('não extrapola aluguel pago no começo do mês', () => {
    const list = [tx({ description: 'Aluguel', categoryId: 'moradia', amount: 200_000, date: '2026-01-05' })];
    expect(projectCategory(list, 'moradia', '2026-01', '2026-01-10')).toEqual({ spent: 200_000, projected: 200_000 });
  });
  it('projeta gasto variável pelo ritmo', () => {
    // 10 dias, R$ 100 por dia, sem histórico: 1.000 + 21 × 100 = 3.100.
    const list = Array.from({ length: 10 }, (_, i) => tx({ description: `Mercado ${'abcdefghij'[i]}z`, categoryId: 'alimentacao', amount: 10_000, date: `2026-01-${String(i + 1).padStart(2, '0')}` }));
    expect(projectCategory(list, 'alimentacao', '2026-01', '2026-01-10')).toEqual({ spent: 100_000, projected: 310_000 });
    expect(projectCategory(list, 'alimentacao', '2026-01', '2026-02-10')).toEqual({ spent: 100_000, projected: 100_000 });
  });
  it('inclui parcela futura e assinatura que ainda não veio, uma vez cada', () => {
    const subs = ['2025-11-20', '2025-12-20'].map((date) => tx({ description: 'Spotify', categoryId: 'lazer', amount: 2_000, date, recurrence: 'mensal' }));
    const part = tx({ description: 'Passagem', categoryId: 'lazer', amount: 30_000, date: '2026-01-25', cardId: 'c', installment: { groupId: 'g', number: 2, total: 3 } });
    expect(projectCategory([...subs, part], 'lazer', '2026-01', T)).toEqual({ spent: 0, projected: 32_000 });
  });
  it('define a situação de cada linha', () => {
    const d = data({ budgets: [{ categoryId: 'lazer', amount: 30_000 }, { categoryId: 'saude', amount: 10_000 }, { categoryId: 'educacao', amount: 20_000 }],
      transactions: [tx({ categoryId: 'lazer', amount: 42_000 }), tx({ categoryId: 'saude', amount: 8_000 }), tx({ categoryId: 'educacao', amount: 15_000 })] });
    const b = budgetSummary(d, '2026-01', T);
    expect(b.lines.map((l) => [l.category.id, l.status, l.remaining, l.usedPct])).toEqual([['saude', 'atencao', 2_000, 0.8], ['educacao', 'ok', 5_000, 0.75], ['lazer', 'estourado', -12_000, 1.4]]);
    expect(b).toMatchObject({ budget: 60_000, spent: 65_000 });
  });
});

describe('calendário', () => {
  it('repete sem escorregar do dia 31', () => {
    const item = { date: '2026-01-31', recurrence: 'mensal' as const };
    expect(occurrences(item, '2026-01-01', '2026-04-30')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(occurrences({ ...item, recurrence: 'semanal' }, '2026-02-10', '2026-02-22')).toEqual(['2026-02-14', '2026-02-21']);
    expect(occurrences({ date: '2024-02-29', recurrence: 'anual' }, '2026-01-01', '2028-12-31')).toEqual(['2026-02-28', '2027-02-28', '2028-02-29']);
    expect(occurrences({ ...item, recurrence: 'nenhuma' }, '2026-02-01', '2026-03-01')).toEqual([]);
  });
  it('projeta saldo com fatura inteira, sem contar as parcelas de novo', () => {
    const d = data({
      cards: [card({ closingDay: 12, dueDay: 20 })],
      transactions: [
        tx({ cardId: 'c', date: '2026-01-05', amount: 10_000, installment: { groupId: 'g', number: 1, total: 2 } }), tx({ cardId: 'c', date: '2026-02-05', amount: 10_000, installment: { groupId: 'g', number: 2, total: 2 } }),
        tx({ cardId: 'c', date: '2026-01-06', amount: 5_000 }),
      ],
      scheduled: [
        { id: 's', title: 'Salário', type: 'receber', amount: 50_000, date: '2026-01-25', recurrence: 'mensal', accountId: 'a', doneDates: [] },
        { id: 'p', title: 'Luz', type: 'pagar', amount: 3_000, date: '2026-01-10', recurrence: 'nenhuma', accountId: 'a', doneDates: ['2026-01-10'] },
      ],
      debts: [{ id: 'd', name: 'Carro', kind: 'financiamento', balance: 90_000, monthlyPayment: 7_000, monthlyRate: 0.01, remainingInstallments: 1, dueDay: 28 }],
    });
    const at = Object.fromEntries(projectBalance(d, T, '2026-02-28').map((p) => [p.date, p.balance]));
    expect(at[T]).toBe(100_000);
    expect(at['2026-01-20']).toBe(85_000);
    expect(at['2026-01-25']).toBe(135_000);
    expect(at['2026-01-28']).toBe(128_000);
    expect(at['2026-02-20']).toBe(118_000);
    expect(at['2026-02-28']).toBe(168_000); // sem segunda parcela da dívida
    const jan = calendarMonth(d, '2026-01', T);
    expect(jan).toHaveLength(31);
    expect(jan.flatMap((x) => x.events).map((e) => [e.date, e.type, e.done])).toEqual([['2026-01-10', 'pagar', true], ['2026-01-20', 'fatura', false], ['2026-01-25', 'receber', false], ['2026-01-28', 'parcela', false]]);
    expect(calendarMonth(d, '2026-02', T).at(-1)!.projectedBalance).toBe(168_000);
  });
  it('conta vencida pesa hoje; recebimento atrasado, não', () => {
    const s = (id: string, type: 'pagar' | 'receber') => ({ id, title: id, type, amount: 10_000, date: '2026-01-12', recurrence: 'nenhuma' as const, doneDates: [] });
    expect(projectBalance(data({ scheduled: [s('x', 'pagar'), s('y', 'receber')] }), T, T)).toEqual([{ date: T, balance: 90_000 }]);
  });
  it('dias passados mostram o saldo real', () => {
    const days = calendarMonth(data({ transactions: [tx({ amount: 40_000, date: '2026-01-10' })] }), '2026-01', T);
    expect([days[8].projectedBalance, days[9].projectedBalance]).toEqual([100_000, 60_000]);
  });
});

describe('índice de saúde financeira', () => {
  it('sem dados, não inventa nota', () => {
    const h = healthScore(data({ accounts: [] }), T);
    expect(h).toMatchObject({ score: 0, label: 'Sem dados suficientes', history: [] });
    expect(h.criteria.every((c) => c.noData)).toBe(true);
    expect(h.criteria.reduce((s, c) => s + c.weight, 0)).toBeCloseTo(1, 12);
  });
  const months = ['2025-10', '2025-11', '2025-12'];
  const flow = months.flatMap((m): Transaction[] => [tx({ type: 'receita', categoryId: 'salario', amount: 100_000, date: `${m}-05` }), tx({ categoryId: 'moradia', amount: 90_000, date: `${m}-10` })]);
  it('calcula cada critério a partir dos lançamentos', () => {
    const d = data({ transactions: flow, debts: [{ id: 'd', name: 'x', kind: 'outro', balance: 1, monthlyPayment: 32_500, monthlyRate: 0, remainingInstallments: 9, dueDay: 1 }] });
    const c = Object.fromEntries(healthCriteria(d, '2026-01', T).map((x) => [x.key, x]));
    expect(c.poupanca.score).toBe(50); // guarda 10%, metade da referência
    expect(c.reserva.score).toBe(24); // 130.000 / 90.000 = 1,44 mês de 6
    expect(c.comprometimento.score).toBe(50); // 32,5% da renda, meio do caminho entre 15% e 50%
    expect(c.regularidade.score).toBe(100);
    expect(c.evolucao.noData).toBe(true);
    expect(c.diversificacao.score).toBe(0);
    // (50×.2 + 24×.2 + 50×.15 + 100×.15 + 0×.15) / .85
    expect(weightedScore(Object.values(c))).toBe(44);
  });
  it('só dá nota ao passado que tem registros', () => {
    expect(healthScore(data({ transactions: flow }), T).history.map((h) => h.month)).toEqual(['2025-12', '2026-01']);
  });
});

describe('alertas e relatório', () => {
  it('avisa saldo negativo, fatura vencida, limite e meta', () => {
    const d = data({
      cards: [card({ limit: 100_000 })], transactions: [tx({ cardId: 'c', date: '2025-12-20', amount: 96_000 })],
      scheduled: [{ id: 's', title: 'IPVA', type: 'pagar', amount: 50_000, date: '2026-01-20', recurrence: 'nenhuma', doneDates: [] }],
      goals: [{ id: 'g', name: 'Casa', kind: 'imovel', target: 100, saved: 0, deadline: '2026-06-01', monthlyContribution: 0, createdAt: T }],
    });
    const ids = smartAlerts(d, T).map((a) => `${a.severity} ${a.id}`);
    expect(ids).toEqual(['critico saldo:2026-01', 'critico fatura:c:2026-01', 'critico limite:c:2026-01', 'atencao meta:g:2026-01']);
  });
  it('conta nova não gera alerta nenhum', () => { expect(smartAlerts(data(), T)).toEqual([]); });
  it('relatório compara mesmo período e não inventa o que falta', () => {
    const d = data({ transactions: [
      tx({ type: 'receita', categoryId: 'salario', amount: 100_000, date: '2025-12-05' }), tx({ type: 'receita', categoryId: 'salario', amount: 110_000, date: '2026-01-05' }),
      tx({ categoryId: 'lazer', amount: 10_000, date: '2025-12-04' }), tx({ categoryId: 'lazer', amount: 15_000, date: '2026-01-04' }), tx({ categoryId: 'lazer', amount: 99_000, date: '2025-12-30' }),
    ] });
    const r = monthlyReport(d, '2026-01', T);
    expect(r).toMatchObject({ income: 110_000, expense: 15_000, saved: 95_000, netWorthChange: null, vsPrevious: { income: 0.1, expense: 0.5 } });
    expect(r.risingCategories).toMatchObject([{ change: 5_000, pct: 0.5 }]);
  });
  it('folga do mês desconta contas a vencer e metas', () => {
    const d = data({
      transactions: [tx({ type: 'receita', categoryId: 'salario', amount: 500_000, date: '2026-01-05' }), tx({ amount: 150_000, categoryId: 'moradia', date: '2026-01-08' })],
      scheduled: [{ id: 'l', title: 'Escola', type: 'pagar', amount: 50_000, date: '2026-01-20', recurrence: 'mensal', doneDates: [] }],
      goals: [{ id: 'g', name: 'Casa', kind: 'imovel', target: 1_000_000, saved: 0, deadline: '2030-06-01', monthlyContribution: 130_000, createdAt: T }],
    });
    expect(safeToSpend(d, T)).toMatchObject({ income: 500_000, spent: 150_000, pending: 50_000, reserved: 130_000, free: 170_000, days: 17, perDay: 10_000 });
  });
});
