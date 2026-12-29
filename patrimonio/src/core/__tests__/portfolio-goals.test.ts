import { describe, expect, it } from 'vitest';
import type { Investment, MarketRates } from '../types';
import { goalProgress, monthlySalary } from '../domain/goals';
import { openInvestment, reviseInvestment } from '../domain/investments';
import { monthReturn, portfolioSummary, rateFor, realReturn } from '../domain/portfolio';

const inv = (p: Partial<Investment>): Investment => ({
  id: 'i', name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 0, startDate: '2025-01-10', liquidity: 'diaria', taxes: 0, currentValue: 0, history: [], ...p,
});
const rates: MarketRates = { asOf: '2025-11-28', ipcaUntil: '2026-03', cdiYear: 0.1268, selic: 0.1275, savings: { '2026-03': 0.0067 }, target: 0.03, focus: { asOf: '2026-01-02', selic: { 2026: 0.1275 }, ipca: { 2026: 0.04 } }, monthly: ['2025-12', '2026-01', '2026-02', '2026-03'].map((month) => ({ month, cdi: 0.01, ipca: 0.005 })) };

describe('carteira', () => {
  // Abertura 100.000 em jan (posição antiga). Fev: +10.000 aporte, +1.050 juros. Mar: +2.000 juros, −600 de preço.
  const a = inv({
    currentValue: 112_450, invested: 105_000, history: [
      { month: '2026-01', value: 100_000, contribution: 0, income: 0 }, { month: '2026-02', value: 111_050, contribution: 10_000, income: 1_050 },
      { month: '2026-03', value: 112_450, contribution: 0, income: 2_000 },
    ],
  });
  it('não confunde aporte com rentabilidade', () => {
    expect(monthReturn([a], '2026-01', rates, '2026-04-01')).toBe(0);
    expect(monthReturn([a], '2026-02', rates, '2026-04-01')).toBeCloseTo(1_050 / 105_000, 12); // capital = 100.000 + metade do aporte
    expect(monthReturn([a], '2026-03', rates, '2026-04-01')).toBeCloseTo(1_400 / 111_050, 12);
  });
  it('decompõe o crescimento e fecha com a variação do valor', () => {
    const p = portfolioSummary([a], rates, '2026-03-31');
    expect(p.growth).toEqual({ contributions: 10_000, income: 3_050, priceChange: -600 });
    expect(p.growth.contributions + p.growth.income + p.growth.priceChange).toBe(112_450 - 100_000);
    expect(p.returnYear).toBeCloseTo(1.01 * (1 + 1_400 / 111_050) - 1, 12);
    expect(p.returnMonth).toBeCloseTo(1_400 / 111_050, 12);
    expect(p.gain).toBe(7_450);
    // O rendimento só é conhecido depois da abertura: os índices contam os mesmos dois meses (março até ontem, 21 de 22 dias úteis).
    expect(p.cdiYear).toBeCloseTo(1.01 * 1.01 ** (21 / 22) - 1, 12);
    expect(p).toMatchObject({ since: '2026-02-01', span: 'em 2 meses' });
    expect(p.benchmark).toHaveLength(3);
    expect(p.benchmark[0]).toMatchObject({ month: '2026-01', portfolio: 100, cdi: 100, ipca: 100 });
  });
  it('proventos pagos em conta entram como rendimento, não como prejuízo', () => {
    const fii = inv({
      assetClass: 'fii', currentValue: 100_000, history: [
        { month: '2026-02', value: 100_000, contribution: 0, income: 0 }, { month: '2026-03', value: 100_000, contribution: -800, income: 800 },
      ],
    });
    expect(portfolioSummary([fii], rates, '2026-03-31').growth).toEqual({ contributions: -800, income: 800, priceChange: 0 });
    expect(monthReturn([fii], '2026-03', rates, '2026-04-01')).toBeCloseTo(800 / 99_600, 12);
  });
  it('aplicação nova no meio da janela é aporte', () => {
    const b = inv({ startDate: '2026-03-02', currentValue: 50_250, history: [{ month: '2026-03', value: 50_250, contribution: 50_000, income: 250 }] });
    expect(portfolioSummary([a, b], rates, '2026-03-31').growth.contributions).toBe(60_000);
    expect(monthReturn([b], '2026-03', rates, '2026-04-01')).toBeCloseTo(0.01, 12);
  });
  it('usa CDI proporcional no mês corrente', () => {
    expect(rateFor(rates, '2026-04', '2026-04-15').cdi).toBeCloseTo(1.01 ** (10 / 22) - 1, 12);
  });
  it('desconta a inflação corretamente', () => {
    expect(realReturn(0.1, 0.05)).toBeCloseTo(0.047619, 6); // e não 5%
    expect(realReturn(0.02, 0.05)).toBeLessThan(0);
  });
  it('carteira vazia não divide por zero', () => {
    const p = portfolioSummary([], rates, '2026-03-31');
    expect(p).toMatchObject({ current: 0, returnTotal: 0, returnYear: 0, cdiYear: 0, benchmark: [], byClass: [] });
  });
  it('mês sem lançamento repete o último valor', () => {
    const p = portfolioSummary([inv({ currentValue: 1000, history: [{ month: '2026-01', value: 1000, contribution: 0, income: 0 }] })], rates, '2026-03-31');
    expect(p.returnYear).toBe(0);
  });
});

describe('cadastro de investimento', () => {
  const base = inv({ startDate: '2024-05-10', invested: 100_000, currentValue: 120_000 });
  it('posição antiga não vira rentabilidade do mês', () => {
    const i = openInvestment({ ...base, history: [] }, '2026-03-10');
    expect(monthReturn([i], '2026-03', rates, '2026-04-01')).toBe(0);
    const p = portfolioSummary([i], rates, '2026-03-10');
    expect(p.returnTotal).toBeCloseTo(0.2, 12);
    expect(p.growth).toEqual({ contributions: 0, income: 0, priceChange: 0 });
  });
  it('separa aporte, juro e preço ao atualizar', () => {
    const i = openInvestment({ ...base, history: [] }, '2026-02-10');
    const cdb = reviseInvestment(i, { ...i, invested: 110_000, currentValue: 131_000 }, '2026-03-10');
    expect(cdb.history.at(-1)).toEqual({ month: '2026-03', value: 131_000, contribution: 10_000, income: 1_000 });
    const stock = reviseInvestment({ ...i, assetClass: 'acoes' }, { ...i, assetClass: 'acoes', currentValue: 118_000 }, '2026-03-10');
    expect(portfolioSummary([stock], rates, '2026-03-10').growth).toEqual({ contributions: 0, income: 0, priceChange: -2_000 });
  });
});

describe('metas', () => {
  const g = { id: 'g', name: 'Viagem', kind: 'viagem' as const, target: 120_000, saved: 20_000, deadline: '2026-11-15', monthlyContribution: 10_000, createdAt: '2025-01-01', plan: { inflation: 0, yieldRate: 0, raise: 0, price: 'fixo' as const, depreciation: 0 } };
  it('calcula aporte necessário e data projetada', () => {
    expect(goalProgress(g, '2026-01-15')).toMatchObject({ monthsLeft: 10, requiredMonthly: 10_000, projectedDate: '2026-11-15', onTrack: true });
    expect(goalProgress({ ...g, monthlyContribution: 9_999 }, '2026-01-15')).toMatchObject({ projectedDate: '2026-12-15', onTrack: false });
    expect(goalProgress({ ...g, target: 100_001 }, '2026-08-15').requiredMonthly).toBe(26_667); // 80.001 / 3, para cima
  });
  it('trata aporte zero, meta concluída e prazo vencido', () => {
    expect(goalProgress({ ...g, monthlyContribution: 0 }, '2026-01-15')).toMatchObject({ projectedDate: null, onTrack: false });
    expect(goalProgress({ ...g, monthlyContribution: 1, target: 1e12 }, '2026-01-15').projectedDate).toBeNull();
    expect(goalProgress({ ...g, saved: 150_000 }, '2026-12-15')).toMatchObject({ pct: 1, requiredMonthly: 0, onTrack: true });
    expect(goalProgress(g, '2026-12-15')).toMatchObject({ monthsLeft: 0, requiredMonthly: 100_000, onTrack: false });
  });

  const car = {
    ...g, kind: 'veiculo' as const, target: 10_000_000, saved: 2_000_000, deadline: '2030-01-15', monthlyContribution: 100_000,
    plan: { inflation: 0.05, yieldRate: 0.1, raise: 0.05, price: 'desvaloriza' as const, depreciation: 0.1 },
  };
  it('carro: a inflação encarece e o uso barateia', () => {
    const p = goalProgress(car, '2026-01-15').projection;
    expect(p.cost).toBe(Math.round(10_000_000 * (1.05 * 0.9) ** 4));
    expect(p.inflation).toBe(Math.round(10_000_000 * 1.05 ** 4) - 10_000_000);
    expect(10_000_000 + p.inflation + p.depreciation).toBe(p.cost);
    expect(p.series).toHaveLength(49);
  });
  it('dinheiro: aporte com reajuste anual, rendimento e poder de compra', () => {
    const p = goalProgress(car, '2026-01-15').projection;
    const paid = [0, 1, 2, 3].reduce((s, y) => s + 12 * 100_000 * 1.05 ** y, 0);
    expect(p.contributions).toBe(Math.round(paid));
    expect(2_000_000 + p.contributions + p.earnings).toBe(p.balance);
    expect(p.balanceToday).toBe(Math.round(p.balance / 1.05 ** 4));
    expect(p.lastMonthly).toBe(Math.round(100_000 * 1.05 ** 3));
    expect(p.gap).toBe(p.balance - p.cost);
  });
  it('o aporte necessário chega ao preço no prazo, sem sobra nem falta', () => {
    for (const price of ['inflacao', 'desvaloriza', 'fixo'] as const) {
      const goal = { ...car, plan: { ...car.plan, price } };
      const need = goalProgress(goal, '2026-01-15').requiredMonthly;
      const at = goalProgress({ ...goal, monthlyContribution: need }, '2026-01-15');
      expect(at.onTrack).toBe(true);
      expect(at.projection.gap).toBeGreaterThanOrEqual(0);
      expect(at.projection.gap).toBeLessThan(100);
      expect(goalProgress({ ...goal, monthlyContribution: need - 1 }, '2026-01-15').projection.gap).toBeLessThan(0);
    }
  });
  it('preço que sobe mais rápido que o dinheiro nunca é alcançado', () => {
    const p = goalProgress({ ...car, monthlyContribution: 0, plan: { ...car.plan, price: 'inflacao', yieldRate: 0.02 } }, '2026-01-15');
    expect(p).toMatchObject({ projectedDate: null, onTrack: false });
  });
  it('sem hipóteses salvas, veículo desvaloriza e o resto sobe com a inflação esperada pelo mercado', () => {
    const { plan: _, ...bare } = g;
    expect(goalProgress({ ...bare, kind: 'veiculo' }, '2026-01-15').projection.plan.price).toBe('desvaloriza');
    expect(goalProgress(bare, '2026-01-15', { rates, investments: [] }).projection.plan).toMatchObject({ price: 'inflacao', inflation: 0.04, raise: 0.04 });
  });
  it('hipótese deixada em branco segue o padrão', () => {
    const plan = { price: undefined, raise: undefined, yieldRate: undefined, inflation: undefined };
    expect(goalProgress({ ...g, kind: 'veiculo', plan }, '2026-01-15', { rates, investments: [] }).projection.plan).toEqual(goalProgress({ ...g, kind: 'veiculo', plan: undefined }, '2026-01-15', { rates, investments: [] }).projection.plan);
  });
  it('salário típico ignora o 13º', () => {
    const pay = (date: string, amount: number) => ({ id: date, type: 'receita' as const, amount, date, description: 'Salário', categoryId: 'salario', method: 'pix' as const, recurrence: 'mensal' as const, source: 'manual' as const });
    const list = [pay('2025-10-05', 500_000), pay('2025-11-05', 500_000), pay('2025-11-28', 250_000), pay('2025-12-05', 500_000), pay('2025-12-18', 180_000), pay('2026-01-05', 500_000)];
    expect(monthlySalary(list, '2026-01-15')).toBe(500_000);
    expect(monthlySalary([], '2026-01-15')).toBeNull();
  });
});
