import { describe, expect, it } from 'vitest';
import type { Investment, MarketRates } from '../types';
import { goalProgress } from '../domain/goals';
import { openInvestment, reviseInvestment } from '../domain/investments';
import { monthReturn, portfolioSummary, realReturn } from '../domain/portfolio';

const inv = (p: Partial<Investment>): Investment => ({
  id: 'i', name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 0, startDate: '2025-01-10', liquidity: 'diaria', taxes: 0, currentValue: 0, history: [], ...p,
});
const rates: MarketRates = { illustrative: true, monthly: ['2025-12', '2026-01', '2026-02', '2026-03'].map((month) => ({ month, cdi: 0.01, ipca: 0.005 })) };

describe('carteira', () => {
  // Abertura 100.000 em jan (posição antiga). Fev: +10.000 aporte, +1.050 juros. Mar: +2.000 juros, −600 de preço.
  const a = inv({
    currentValue: 112_450, invested: 105_000, history: [
      { month: '2026-01', value: 100_000, contribution: 0, income: 0 }, { month: '2026-02', value: 111_050, contribution: 10_000, income: 1_050 },
      { month: '2026-03', value: 112_450, contribution: 0, income: 2_000 },
    ],
  });
  it('não confunde aporte com rentabilidade', () => {
    expect(monthReturn([a], '2026-01')).toBe(0);
    expect(monthReturn([a], '2026-02')).toBeCloseTo(1_050 / 105_000, 12); // capital = 100.000 + metade do aporte
    expect(monthReturn([a], '2026-03')).toBeCloseTo(1_400 / 111_050, 12);
  });
  it('decompõe o crescimento e fecha com a variação do valor', () => {
    const p = portfolioSummary([a], rates, '2026-03-31');
    expect(p.growth).toEqual({ contributions: 10_000, income: 3_050, priceChange: -600 });
    expect(p.growth.contributions + p.growth.income + p.growth.priceChange).toBe(112_450 - 100_000);
    expect(p.returnYear).toBeCloseTo(1.01 * (1 + 1_400 / 111_050) - 1, 12);
    expect(p.returnMonth).toBeCloseTo(1_400 / 111_050, 12);
    expect(p.gain).toBe(7_450);
    // Mesma janela de três meses para os índices.
    expect(p.cdiYear).toBeCloseTo(1.01 ** 3 - 1, 12);
    expect(p.benchmark).toHaveLength(4);
    expect(p.benchmark[0]).toMatchObject({ month: '2025-12', portfolio: 100, cdi: 100, ipca: 100 });
  });
  it('proventos pagos em conta entram como rendimento, não como prejuízo', () => {
    const fii = inv({
      assetClass: 'fii', currentValue: 100_000, history: [
        { month: '2026-02', value: 100_000, contribution: 0, income: 0 }, { month: '2026-03', value: 100_000, contribution: -800, income: 800 },
      ],
    });
    expect(portfolioSummary([fii], rates, '2026-03-31').growth).toEqual({ contributions: -800, income: 800, priceChange: 0 });
    expect(monthReturn([fii], '2026-03')).toBeCloseTo(800 / 99_600, 12);
  });
  it('aplicação nova no meio da janela é aporte', () => {
    const b = inv({ startDate: '2026-03-02', currentValue: 50_250, history: [{ month: '2026-03', value: 50_250, contribution: 50_000, income: 250 }] });
    expect(portfolioSummary([a, b], rates, '2026-03-31').growth.contributions).toBe(60_000);
    expect(monthReturn([b], '2026-03')).toBeCloseTo(0.01, 12);
  });
  it('usa CDI proporcional no mês corrente', () => {
    const p = portfolioSummary([inv({ currentValue: 1, history: [{ month: '2026-04', value: 1, contribution: 0, income: 0 }] })], rates, '2026-04-15');
    expect(p.cdiYear).toBeCloseTo(1.01 ** 0.5 - 1, 12);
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
    expect(monthReturn([i], '2026-03')).toBe(0);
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
  const g = { id: 'g', name: 'Viagem', kind: 'viagem' as const, target: 120_000, saved: 20_000, deadline: '2026-11-15', monthlyContribution: 10_000, createdAt: '2025-01-01' };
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
});
