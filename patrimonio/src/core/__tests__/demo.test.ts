import { describe, expect, it } from 'vitest';
import { cardInvoices } from '../domain/cards';
import { addDays, monthEnd, monthOf } from '../domain/dates';
import { demoData } from '../domain/demo';
import { accountBalances, monthlyAverages } from '../domain/ledger';
import { netWorthAt } from '../domain/networth';
import { portfolioSummary } from '../domain/portfolio';
import { healthScore } from '../domain/health';
import { budgetSummary } from '../domain/budget';
import { smartAlerts } from '../domain/alerts';
import { financeData } from '../domain/validate';

const DAYS = ['2026-01-01', '2026-02-28', '2026-05-05', '2026-07-20', '2026-10-31', '2026-12-28', '2028-02-29'];

describe.each(DAYS)('dados de demonstração em %s', (today) => {
  const d = demoData(today);
  it('são determinísticos, válidos e identificados', () => {
    expect(demoData(today)).toEqual(d);
    expect(financeData(JSON.parse(JSON.stringify(d)))).toEqual(d);
    expect(d.demo && d.rates.illustrative && d.connections.every((c) => c.demo)).toBe(true);
  });
  it('nenhuma conta fica negativa em dia algum', () => {
    for (let x = addDays(today, -450); x <= today; x = addDays(x, 3)) for (const v of Object.values(accountBalances(d, x))) expect(v).toBeGreaterThanOrEqual(0);
  });
  it('faturas vencidas estão pagas pelo valor exato', () => {
    for (const c of d.cards) for (const inv of cardInvoices(d, c.id, today)) {
      expect(inv.status).not.toBe('vencida');
      const pay = d.transactions.find((t) => t.externalId === `fatura:${c.id}:${inv.month}`);
      if (pay) expect([pay.amount, pay.date]).toEqual([inv.total, inv.dueDate]);
    }
  });
  it('aportes nas transações batem com o histórico dos investimentos', () => {
    const month = d.netWorthHistory[d.netWorthHistory.length - 1].month;
    const sent = d.transactions.filter((t) => t.categoryId === 'investimentos' && monthOf(t.date) === month).reduce((s, t) => s + t.amount, 0);
    const paid = d.transactions.filter((t) => t.description === 'Dividendos e proventos' && monthOf(t.date) === month).reduce((s, t) => s + t.amount, 0);
    const net = d.investments.reduce((s, i) => s + i.history.find((h) => h.month === month)!.contribution, 0);
    expect(sent - paid).toBe(net);
  });
  it('patrimônio cresce e o histórico usa a mesma conta de hoje', () => {
    // O último retrato é o provisório do mês corrente.
    expect(d.netWorthHistory.at(-1)).toEqual(netWorthAt(d, today));
    const h = d.netWorthHistory.slice(0, -1);
    expect(h).toHaveLength(14);
    expect(netWorthAt(d, today).net).toBeGreaterThan(h[0].net * 1.1);
    const last = h[h.length - 1];
    const recomputed = netWorthAt(d, monthEnd(last.month), today);
    expect(last.invested).toBe(recomputed.invested);
    const p = portfolioSummary(d.investments, d.rates, today);
    const base = d.investments.reduce((s, i) => s + (i.history.at(-13)?.value ?? 0), 0);
    expect(p.growth.contributions + p.growth.income + p.growth.priceChange).toBe(p.current - base);
  });
  it('é uma família plausível', () => {
    const a = monthlyAverages(d.transactions, today, 12);
    const rate = (a.income - a.expense) / a.income;
    expect(rate).toBeGreaterThan(0.05);
    expect(rate).toBeLessThan(0.3);
    const h = healthScore(d, today);
    expect(h.score).toBeGreaterThan(55);
    expect(h.history.length).toBe(12);
    expect(new Set(h.history.map((x) => x.score)).size).toBeGreaterThan(4);
    expect(smartAlerts(d, today).length).toBeGreaterThanOrEqual(4);
    if (Number(today.slice(8)) >= 2) expect(budgetSummary(d, monthOf(today), today).lines.find((l) => l.category.id === 'lazer')!.status).toBe('estourado');
  });
});
