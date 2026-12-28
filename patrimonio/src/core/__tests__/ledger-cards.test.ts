import { describe, expect, it } from 'vitest';
import { cardDebt, cardInvoices, cardSummary, commitments, invoiceDates, invoiceKey, invoiceMonthFor, invoicePaymentId } from '../domain/cards';
import { accountBalances, availableBalance, categoryTotals, dailySpending, makePeriod, monthlyFlow, previousPeriod, savingsRate, totals } from '../domain/ledger';
import { dashboard, netWorthAt, rollSnapshots } from '../domain/networth';
import { card, data, tx } from './helpers';

const T = '2026-01-15';

describe('sem contagem dupla', () => {
  const buy = tx({ amount: 30_000, date: '2025-12-20', cardId: 'c', categoryId: 'lazer', method: 'credito' });
  const pay = tx({ type: 'transferencia', amount: 30_000, date: '2026-01-10', accountId: 'a', cardId: 'c', categoryId: 'transferencia', externalId: invoicePaymentId('c', '2026-01') });

  it('compra no cartão é despesa, mas não debita a conta', () => {
    const d = data({ cards: [card()], transactions: [buy] });
    expect(totals(d.transactions, '2025-12-01', '2025-12-31')).toEqual({ income: 0, expense: 30_000 });
    expect(accountBalances(d, T)).toEqual({ a: 100_000, b: 0 });
    expect(netWorthAt(d, T)).toMatchObject({ assets: 100_000, liabilities: 30_000, net: 70_000 });
  });
  it('pagar a fatura debita a conta, não é despesa e não muda o patrimônio', () => {
    const d = data({ cards: [card()], transactions: [buy, pay], paidInvoices: ['c:2026-01'] });
    expect(totals(d.transactions, '2026-01-01', '2026-01-31')).toEqual({ income: 0, expense: 0 });
    expect(availableBalance(d, T)).toBe(70_000);
    expect(netWorthAt(d, T)).toMatchObject({ assets: 70_000, liabilities: 0, net: 70_000 });
    // Na véspera do pagamento, a dívida ainda existia.
    expect(cardDebt(d, card(), '2026-01-09')).toBe(30_000);
  });
  it('transferência entre contas próprias não é receita nem despesa', () => {
    const d = data({ transactions: [tx({ type: 'transferencia', amount: 25_000, accountId: 'a', toAccountId: 'b', categoryId: 'transferencia' })] });
    expect(totals(d.transactions, '2026-01-01', '2026-01-31')).toEqual({ income: 0, expense: 0 });
    expect(accountBalances(d, T)).toEqual({ a: 75_000, b: 25_000 });
    expect(availableBalance(d, T)).toBe(100_000);
  });
  it('aporte e resgate não são consumo nem renda', () => {
    const list = [
      tx({ type: 'receita', amount: 500_000, categoryId: 'salario' }), tx({ amount: 300_000, categoryId: 'moradia' }),
      tx({ amount: 100_000, categoryId: 'investimentos' }), tx({ type: 'receita', amount: 40_000, categoryId: 'investimentos' }),
    ];
    const t = totals(list, '2026-01-01', '2026-01-31');
    expect(t).toEqual({ income: 500_000, expense: 300_000 });
    expect(savingsRate(t.income, t.expense)).toBe(0.4);
    expect(savingsRate(0, 100)).toBeNull();
    expect(categoryTotals(list, '2026-01-01', '2026-01-31').map((c) => c.category.id)).toEqual(['moradia']);
    expect(accountBalances(data({ transactions: list }), T).a).toBe(100_000 + 500_000 - 300_000 - 100_000 + 40_000);
  });
  it('estorno abate a despesa e a fatura', () => {
    const list = [tx({ amount: 20_000, cardId: 'c', categoryId: 'lazer' }), tx({ type: 'receita', amount: 5_000, cardId: 'c', categoryId: 'lazer' })];
    expect(totals(list, '2026-01-01', '2026-01-31')).toEqual({ income: 0, expense: 15_000 });
    expect(cardDebt(data({ cards: [card()], transactions: list }), card(), T)).toBe(15_000);
  });
  it('lançamento futuro não altera o saldo de hoje', () => {
    expect(availableBalance(data({ transactions: [tx({ date: '2026-01-16', amount: 9_999 })] }), T)).toBe(100_000);
  });
  it('conta arquivada sai do disponível', () => {
    const d = data();
    d.accounts[0].archived = true;
    expect(availableBalance(d, T)).toBe(0);
    expect(netWorthAt(d, T).net).toBe(0);
  });
  it('saldo negativo vira dívida no patrimônio', () => {
    const d = data({ transactions: [tx({ amount: 130_000 })] });
    expect(netWorthAt(d, T)).toMatchObject({ assets: 0, liabilities: 30_000, net: -30_000 });
  });
});

describe('ciclo da fatura', () => {
  it('põe a compra na fatura certa, com o dia do fechamento já na próxima', () => {
    const c = card({ closingDay: 3, dueDay: 10 });
    expect(invoiceMonthFor(c, '2026-01-02')).toBe('2026-01');
    expect(invoiceMonthFor(c, '2026-01-03')).toBe('2026-02');
    expect(invoiceMonthFor(c, '2026-12-20')).toBe('2027-01');
  });
  it('vencimento no mês seguinte ao fechamento', () => {
    const c = card({ closingDay: 25, dueDay: 5 });
    expect(invoiceDates(c, '2026-01')).toEqual({ closingDate: '2025-12-25', dueDate: '2026-01-05' });
    expect(invoiceMonthFor(c, '2025-12-24')).toBe('2026-01');
    expect(invoiceMonthFor(c, '2025-12-25')).toBe('2026-02');
  });
  it('fecha e vence no último dia quando o mês é curto', () => {
    expect(invoiceDates(card({ closingDay: 29, dueDay: 31 }), '2026-02')).toEqual({ closingDate: '2026-02-28', dueDate: '2026-02-28' });
    expect(invoiceDates(card({ closingDay: 31, dueDay: 10 }), '2026-03')).toEqual({ closingDate: '2026-02-28', dueDate: '2026-03-10' });
    expect(invoiceMonthFor(card({ closingDay: 31, dueDay: 10 }), '2026-02-27')).toBe('2026-03');
    expect(invoiceMonthFor(card({ closingDay: 31, dueDay: 10 }), '2026-02-28')).toBe('2026-04');
  });
  it('coloca uma parcela por fatura mesmo quando fevereiro encurta a data', () => {
    // 29/jan antes do fechamento dia 30; a 2ª parcela cai em 28/fev, dia do fechamento ajustado.
    const c = card({ closingDay: 30, dueDay: 8 });
    const parts = ['2026-01-29', '2026-02-28', '2026-03-29'].map((date, i) =>
      tx({ cardId: 'c', date, amount: 1000, installment: { groupId: 'g', number: i + 1, total: 3 } }));
    const inv = cardInvoices(data({ cards: [c], transactions: parts }), 'c', '2026-01-29').filter((i) => i.total > 0);
    expect(inv.map((i) => [i.month, i.total])).toEqual([['2026-02', 1000], ['2026-03', 1000], ['2026-04', 1000]]);
  });
  it('classifica cada fatura', () => {
    const c = card({ closingDay: 3, dueDay: 10 });
    const list = ['2025-10-15', '2025-11-15', '2025-12-15', '2026-01-15', '2026-02-15'].map((date) => tx({ cardId: 'c', date }));
    const d = data({ cards: [c], transactions: list, paidInvoices: [invoiceKey('c', '2025-11')] });
    const status = (today: string) => Object.fromEntries(cardInvoices(d, 'c', today).map((i) => [i.month, i.status]));
    expect(status('2026-01-05')).toEqual({ '2025-11': 'paga', '2025-12': 'vencida', '2026-01': 'fechada', '2026-02': 'aberta', '2026-03': 'futura' });
    expect(status('2026-01-10')['2026-01']).toBe('fechada'); // vence hoje, ainda em dia
    expect(status('2026-01-11')['2026-01']).toBe('vencida');
    expect(status('2026-01-02')['2026-01']).toBe('aberta');
  });
  it('resume limite, fatura a pagar e parcelas futuras', () => {
    const c = card({ limit: 100_000 });
    const parts = [0, 1, 2, 3].map((i) => tx({ cardId: 'c', date: `2026-0${i + 1}-20`, amount: 10_000, installment: { groupId: 'g', number: i + 1, total: 4 } }));
    const d = data({ cards: [c], transactions: [tx({ cardId: 'c', date: '2025-12-28', amount: 5_000 }), ...parts] });
    const s = cardSummary(d, c, '2026-01-20');
    expect(s.used).toBe(45_000); // as quatro parcelas já consomem limite
    expect(s.available).toBe(55_000);
    expect(s.usedPct).toBe(0.45);
    expect(s.current).toMatchObject({ month: '2026-01', status: 'vencida', total: 5_000 });
    expect(s.next).toMatchObject({ month: '2026-02', total: 10_000 });
    expect(s.futureInstallments).toBe(30_000);
    expect(netWorthAt(d, '2026-01-20').liabilities).toBe(45_000);
    expect(netWorthAt(d, '2026-01-19').liabilities).toBe(5_000); // antes da compra, nenhuma parcela existe
  });
  it('compromissos somam parcelas de cartão e de dívidas sobre a renda média', () => {
    const c = card();
    const d = data({
      cards: [c],
      transactions: [
        tx({ type: 'receita', categoryId: 'salario', amount: 400_000, date: '2025-11-05' }), tx({ type: 'receita', categoryId: 'salario', amount: 600_000, date: '2025-12-05' }),
        ...[0, 1].map((i) => tx({ cardId: 'c', date: ['2026-01-10', '2026-02-10'][i], amount: 20_000, installment: { groupId: 'g', number: i + 1, total: 2 } })),
        tx({ cardId: 'c', date: '2026-01-10', amount: 99_000 }), // à vista não é compromisso
      ],
      debts: [{ id: 'd', name: 'Carro', kind: 'financiamento', balance: 150_000, monthlyPayment: 80_000, monthlyRate: 0.01, remainingInstallments: 2, dueDay: 5 }],
    });
    expect(commitments(d, 4, T)).toEqual([
      { month: '2026-01', total: 80_000, incomePct: 0.16 }, { month: '2026-02', total: 100_000, incomePct: 0.2 },
      { month: '2026-03', total: 20_000, incomePct: 0.04 }, { month: '2026-04', total: 0, incomePct: 0 },
    ]);
  });
});

describe('períodos', () => {
  it('calcula o intervalo e o anterior equivalente', () => {
    expect(makePeriod('mes', T)).toEqual({ key: 'mes', from: '2026-01-01', to: T });
    expect(previousPeriod(makePeriod('mes', T))).toEqual({ from: '2025-12-01', to: '2025-12-15' });
    expect(makePeriod('3m', T).from).toBe('2025-11-01');
    expect(previousPeriod(makePeriod('3m', T))).toEqual({ from: '2025-08-01', to: '2025-10-15' });
    expect(makePeriod('7d', T).from).toBe('2026-01-09');
    expect(previousPeriod(makePeriod('7d', T))).toEqual({ from: '2026-01-02', to: '2026-01-08' });
    expect(previousPeriod({ key: 'mes', from: '2026-03-01', to: '2026-03-31' })).toEqual({ from: '2026-02-01', to: '2026-02-28' });
    expect(makePeriod('custom', T, { from: '2026-02-01', to: '2026-01-01' })).toMatchObject({ from: '2026-01-01', to: '2026-02-01' });
  });
  it('não inventa comparação sem histórico', () => {
    const one = data({ transactions: [tx({ amount: 1000 })] });
    expect(dashboard(one, makePeriod('mes', T), T)).toMatchObject({ expense: 1000, savingsRate: null, expenseChange: null, incomeChange: null, netWorthChange: null });
    const two = data({ transactions: [tx({ amount: 1500 }), tx({ amount: 1000, date: '2025-12-03' }), tx({ amount: 7000, date: '2025-12-28' })] });
    expect(dashboard(two, makePeriod('mes', T), T).expenseChange).toBe(0.5); // 28/dez fica fora: compara até o dia 15
  });
  it('agrupa por mês e por dia', () => {
    const list = [tx({ type: 'receita', categoryId: 'salario', amount: 1000 }), tx({ amount: 400 }), tx({ amount: 100, date: '2026-01-12' })];
    expect(monthlyFlow(list, ['2025-12', '2026-01'], T)).toEqual([
      { month: '2025-12', income: 0, expense: 0, net: 0, savingsRate: null }, { month: '2026-01', income: 1000, expense: 500, net: 500, savingsRate: 0.5 },
    ]);
    expect(dailySpending(list, '2026-01-10', '2026-01-12').map((p) => p.value)).toEqual([400, 0, 100]);
  });
  it('fecha os meses que viraram e mantém o corrente provisório', () => {
    const d = data({ transactions: [tx({ amount: 10_000, date: '2026-02-05' })], netWorthHistory: [{ month: '2026-01', assets: 1, liabilities: 0, net: 1, invested: 0 }] });
    const s = rollSnapshots(d, '2026-03-02');
    expect(s.map((x) => [x.month, x.net])).toEqual([['2026-01', 100_000], ['2026-02', 90_000], ['2026-03', 90_000]]);
    expect(rollSnapshots({ ...d, netWorthHistory: s }, '2026-03-20')).toBe(s);
  });
});
