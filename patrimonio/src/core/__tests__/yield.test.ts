import { describe, expect, it } from 'vitest';
import type { AssetClass, Investment } from '../types';
import { portfolioSummary } from '../domain/portfolio';
import { OFFICIAL_RATES as rates } from '../domain/rates-table';
import { CDI, estimatedTax, growthFactor, IPCA, liveInvestments, parseYield, stampValues, yearlyRate } from '../domain/yield';

const T = '2026-12-29';
const inv = (p: Partial<Investment>): Investment => ({
  id: 'i', name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 1_000_000, startDate: '2026-03-10', rateLabel: '105% do CDI', liquidity: 'diaria', taxes: 0, currentValue: 1_000_000, history: [{ month: '2026-12', value: 1_000_000, contribution: 0, income: 0 }], ...p,
});
const live = (p: Partial<Investment>, today = T) => liveInvestments([inv(p)], rates, today)[0];
/** Contas do histórico sempre fecham com o valor. */
const closes = (i: Investment) => { let v = 0; for (const h of i.history) { expect(h.value).toBe(v + h.contribution + h.income); v = h.value; } expect(v).toBe(i.currentValue); };

describe('taxa contratada', () => {
  it('entende o que a pessoa escreve', () => {
    const y = (s: string, c: AssetClass = 'cdb') => { const r = parseYield(s, c); return r && [r.index, +r.pct.toFixed(4), +r.spread.toFixed(4)]; };
    for (const s of ['105% do CDI', '105% CDI', '105 do cdi', 'CDI 105%', '105%', '105% DI', 'pós 105% do CDI a.a.', '105,0% cdi']) expect(y(s), s).toEqual(['cdi', 1.05, 0]);
    for (const s of ['CDI + 2%', 'cdi+2,00% a.a.', 'CDI mais 2%', '100% do CDI + 2%', '2% + CDI', '2% a.a. + 100% do CDI']) expect(y(s), s).toEqual(['cdi', 1, 0.02]);
    for (const s of ['IPCA + 6,2%', 'ipca+6.2% a.a.', 'IPCA mais 6,2% ao ano', '6,2% + IPCA']) expect(y(s, 'tesouro'), s).toEqual(['ipca', 1, 0.062]);
    for (const s of ['13%', '13% ao ano', '13% a.a.', 'Prefixado 13%', '13,00']) expect(y(s), s).toEqual(['pre', 1, 0.13]);
    expect(y('1% ao mês')).toEqual(['pre', 1, 0.1268]);
    expect(y('Selic + 0,1%', 'tesouro')).toEqual(['cdi', 1, 0.001]);
    expect(y('', 'poupanca')).toEqual(['poupanca', 1, 0]);
    for (const s of ['', 'combinar', 'IGP-M + 5%', '900% do CDI']) expect(parseYield(s, 'cdb')?.pct ?? 0, s).toBeLessThan(1);
    expect(y('105% do CDI', 'acoes')).toBeNull();
  });
  it('rende como o Banco Central publica', () => {
    // Um mês fechado a 100% é o próprio CDI do mês; a 105%, um pouco mais que 1,05 vez, porque é dia a dia.
    expect(growthFactor(CDI, rates, '2026-10-01', '2026-11-01') - 1).toBeCloseTo(0.01071982, 8);
    const f = growthFactor({ ...CDI, pct: 1.05 }, rates, '2026-10-01', '2026-11-01') - 1;
    expect(f / 0.01071982).toBeGreaterThan(1.05);
    expect(f / 0.01071982).toBeLessThan(1.0504);
    expect(growthFactor(IPCA, rates, '2026-10-01', '2026-11-01') - 1).toBeCloseTo(0.0014, 10);
    expect(growthFactor(CDI, rates, '2026-12-01', T) - 1).toBeCloseTo(rates.current!.cdi, 8);
    // Repartir o período não muda o resultado, e fim de semana não rende.
    expect(growthFactor(CDI, rates, '2026-03-10', '2026-07-22') * growthFactor(CDI, rates, '2026-07-22', T)).toBeCloseTo(growthFactor(CDI, rates, '2026-03-10', T), 10);
    expect(growthFactor(CDI, rates, '2026-10-03', '2026-10-05')).toBe(1);
    // Antes da janela do app, vale a tabela histórica: o CDI de 2015 foi 13,2%.
    expect(growthFactor(CDI, rates, '2015-01-01', '2016-01-01') - 1).toBeCloseTo(0.132, 2);
    expect(growthFactor(IPCA, rates, '2015-01-01', '2016-01-01') - 1).toBeCloseTo(0.1067, 3);
    expect(growthFactor({ index: 'pre', pct: 1, spread: 0.13 }, rates, '2025-01-01', '2026-01-01') - 1).toBeCloseTo(0.13, 10);
    expect(yearlyRate({ ...CDI, pct: 1.05 }, rates)).toBeCloseTo(0.1438, 3);
  });
});

describe('investimento que rende sozinho', () => {
  it('105% do CDI fica acima do CDI e da inflação desde a aplicação', () => {
    const x = live({});
    expect(x.currentValue).toBe(Math.round(1_000_000 * growthFactor({ ...CDI, pct: 1.05 }, rates, '2026-03-10', T)));
    closes(x);
    const p = portfolioSummary([inv({})], rates, T);
    expect(p).toMatchObject({ since: '2026-03-10', span: 'desde 10/03/2026', unknown: [] });
    expect(p.returnYear).toBeCloseTo(p.returnTotal, 4);
    expect(p.returnYear / p.cdiYear).toBeGreaterThan(1.05);
    expect(p.returnYear / p.cdiYear).toBeLessThan(1.06);
    expect(p.realReturnYear).toBeGreaterThan(0.05);
    expect(p.growth).toEqual({ contributions: 1_000_000, income: p.gain, priceChange: 0 });
  });
  it('aplicado neste mês, compara só os dias aplicados', () => {
    const p = portfolioSummary([inv({ startDate: '2026-12-18', history: [{ month: '2026-12', value: 1_000_000, contribution: 1_000_000, income: 0 }] })], rates, T);
    expect(p.returnMonth).toBeCloseTo(p.returnTotal, 6);
    expect(p.returnYear / p.cdiYear).toBeCloseTo(1.05, 1);
    expect(p.realReturnYear).toBeGreaterThan(0);
    // No próprio dia ainda não há o que comparar, em vez de mostrar inflação negativa.
    expect(portfolioSummary([inv({ startDate: T })], rates, T)).toMatchObject({ since: null, realReturnYear: 0, benchmark: [] });
  });
  it('valor informado: cresce a partir do dia em que foi informado', () => {
    const x = live({ currentValue: 1_050_000, valuedAt: '2026-11-16', history: [{ month: '2026-11', value: 1_050_000, contribution: 0, income: 0 }] });
    expect(x.currentValue).toBe(Math.round(1_050_000 * growthFactor({ ...CDI, pct: 1.05 }, rates, '2026-11-16', T)));
    // O ganho informado não combina com a taxa (houve aportes no meio): só se compara o que é conhecido.
    expect(x.since).toBe('2026-11-16');
    const p = portfolioSummary([x], rates, T);
    expect(p.returnYear / p.cdiYear).toBeCloseTo(1.05, 1);
  });
  it('valor informado que combina com a taxa revela o caminho desde a aplicação', () => {
    const value = Math.round(1_000_000 * (1 + (growthFactor({ ...CDI, pct: 1.05 }, rates, '2026-03-10', '2026-11-16') - 1) * 0.8));
    const x = live({ currentValue: value, valuedAt: '2026-11-16', history: [{ month: '2026-11', value, contribution: 0, income: 0 }] });
    expect(x.since).toBe('2026-03-10');
    expect(x.history[0]).toMatchObject({ month: '2026-03', contribution: 1_000_000 });
    closes(x);
    expect(portfolioSummary([x], rates, T).returnYear).toBeCloseTo(x.currentValue / 1_000_000 - 1, 3);
    expect(liveInvestments([x], rates, T)[0]).toBe(x); // calcular de novo não rende de novo
  });
  it('aporte e resgate mudam o valor sem mudar a rentabilidade', () => {
    const plain = portfolioSummary([inv({})], rates, T);
    const x = live({ invested: 1_300_000, flows: [{ id: 'a', date: '2026-06-15', amount: 500_000 }, { id: 'b', date: '2026-10-20', amount: -215_000, cost: 200_000 }] });
    closes(x);
    expect(x.history.find((h) => h.month === '2026-10')!.income).toBeGreaterThan(0);
    expect(portfolioSummary([x], rates, T).returnYear).toBeCloseTo(plain.returnYear, 3);
  });
  it('para no vencimento, e sem taxa não inventa rendimento', () => {
    expect(live({ maturity: '2026-09-10' }).currentValue).toBe(live({}, '2026-09-10').currentValue);
    const p = portfolioSummary([inv({ rateLabel: undefined })], rates, T);
    expect(p).toMatchObject({ current: 1_000_000, since: null, realReturnYear: 0, unknown: ['CDB'] });
    // Ela não puxa para baixo a rentabilidade de quem tem taxa.
    expect(portfolioSummary([inv({}), inv({ id: 'j', rateLabel: undefined })], rates, T).returnYear).toBeCloseTo(portfolioSummary([inv({})], rates, T).returnYear, 10);
  });
  it('fixa uma vez o dia do valor antigo', () => {
    const list = [inv({ currentValue: 1_050_000 })];
    const next = stampValues(list, T);
    expect(next[0].valuedAt).toBe(T);
    expect(stampValues(next, '2026-12-31')).toBe(next);
    expect(stampValues([inv({})], T)[0].valuedAt).toBeUndefined();
  });
  it('imposto: IOF no primeiro mês, IR regressivo e isenção', () => {
    const tax = (start: string, p: Partial<Investment> = {}) => estimatedTax(inv({ startDate: start, currentValue: 1_100_000, ...p }), T);
    expect(tax('2026-12-01')).toEqual({ rate: 0.225, amount: Math.round(100_000 * 0.06 + 94_000 * 0.225) });
    expect(tax('2026-07-02')!.rate).toBe(0.225);
    expect(tax('2026-07-01')!.rate).toBe(0.2);
    expect(tax('2026-01-02')!.rate).toBe(0.175);
    expect(tax('2024-12-01')).toEqual({ rate: 0.15, amount: 15_000 });
    expect(tax('2024-12-01', { assetClass: 'lci_lca' })).toBeNull();
  });
});
