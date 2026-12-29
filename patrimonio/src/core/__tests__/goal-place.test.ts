import { describe, expect, it } from 'vitest';

import { comparePlaces, goalProgress } from '../domain/goals';
import { migrate } from '../domain/backup';
import { OFFICIAL_RATES } from '../domain/rates-table';
import { estimatedTax } from '../domain/yield';
import type { Goal, GoalPlace, Investment } from '../types';

const T = '2026-12-29';
/** Juros parados, para a conta caber no papel. */
const rates = { ...OFFICIAL_RATES, cdiYear: 0.12, selic: 0.12, focus: { asOf: T, selic: { 2027: 0.12 }, ipca: { 2027: 0.04 } } };
const market = { rates, investments: [] as Investment[] };
const goal: Goal = { id: 'g', name: 'Casa', kind: 'imovel', target: 100_000_000, saved: 1_000_000, deadline: '2029-12-29', monthlyContribution: 0, createdAt: T, plan: { raise: 0 } };
const at = (place: GoalPlace, g: Partial<Goal> = {}) => goalProgress({ ...goal, ...g, plan: { ...goal.plan, place } }, T, market).projection;

describe('onde guardar o dinheiro da meta', () => {
  it('CDB: rende o CDI e paga 15% depois de dois anos', () => {
    const p = at({ assetClass: 'cdb', rateLabel: '100% do CDI' });
    const gross = 1_000_000 * 1.12 ** 3;
    expect(p.priced).toBe(true);
    expect(p.tax).toBe(Math.round((gross - 1_000_000) * 0.15));
    expect(p.balance).toBe(Math.round(gross - (gross - 1_000_000) * 0.15));
    expect(1_000_000 + p.contributions + p.earnings - p.tax).toBe(p.balance);
    expect(p.netRate).toBeCloseTo((p.balance / 1_000_000) ** (1 / 3) - 1, 6);
    expect(p.realRate).toBeCloseTo((1 + p.netRate) / 1.04 - 1, 10);
  });
  it('cada aporte paga pela própria idade', () => {
    const p = at({ assetClass: 'cdb', rateLabel: '100% do CDI' }, { saved: 0, monthlyContribution: 10_000, deadline: '2027-12-29' });
    const m = 1.12 ** (1 / 12);
    let tax = 0;
    for (let age = 0; age < 12; age++) tax += 10_000 * (m ** age - 1) * (age < 6 ? 0.225 : 0.2);
    expect(p.tax).toBeCloseTo(tax, -1);
  });
  it('LCI paga 5%, poupança nada, Tesouro desconta a custódia', () => {
    const lci = at({ assetClass: 'lci_lca', rateLabel: '100% do CDI' });
    expect(lci.tax).toBe(Math.round((1_000_000 * 1.12 ** 3 - 1_000_000) * 0.05));
    expect(at({ assetClass: 'poupanca' }).tax).toBe(0);
    expect(at({ assetClass: 'tesouro', rateLabel: 'Selic' }).balance).toBeLessThan(at({ assetClass: 'cdb', rateLabel: '100% do CDI' }).balance);
  });
  it('IPCA+ rende acima da inflação da própria meta', () => {
    const p = at({ assetClass: 'tesouro', rateLabel: 'IPCA + 6%' });
    expect(p.balance + p.tax).toBeCloseTo(1_000_000 * (1.04 * 1.06 * 0.998) ** 3, -1);
  });
  it('CDI que cai no Focus rende menos que o CDI parado, e o valor escolhido pela pessoa vence', () => {
    const falling = { investments: [], rates: { ...rates, focus: { ...rates.focus, selic: { 2027: 0.1, 2028: 0.08 } } } };
    const place = { assetClass: 'cdb' as const, rateLabel: '100% do CDI' };
    const with_ = (plan: object) => goalProgress({ ...goal, plan: { place, ...plan } }, T, falling).projection.balance;
    expect(with_({})).toBeLessThan(at(place).balance);
    expect(with_({ cdiLong: 0.15 })).toBeGreaterThan(at(place).balance);
  });
  it('ações não têm taxa: vale a hipótese da pessoa', () => {
    const p = goalProgress({ ...goal, plan: { yieldRate: 0.1, place: { assetClass: 'acoes', rateLabel: '12% ao ano' } } }, T, market).projection;
    expect(p).toMatchObject({ priced: false, tax: 0, balance: Math.round(1_000_000 * 1.1 ** 3) });
  });
  it('compara do que mais junta para o que menos junta, e o aporte necessário fecha a conta em cada um', () => {
    const list = comparePlaces({ ...goal, monthlyContribution: 50_000 }, T, market);
    const totals = list.map((x) => x.progress.projection.balance);
    expect(totals).toEqual([...totals].sort((a, b) => b - a));
    expect(list.at(-1)!.place.assetClass).toBe('poupanca');
    for (const x of list) {
      const p = goalProgress({ ...x.progress.goal, plan: { ...goal.plan, place: x.place }, monthlyContribution: x.progress.requiredMonthly }, T, market);
      expect(p.projection.gap).toBeGreaterThanOrEqual(0);
      expect(p.projection.gap).toBeLessThan(100);
      expect(p.onTrack).toBe(true);
    }
  });
  it('investimento ligado: o acumulado é o valor dele, e o ganho antigo também paga imposto', () => {
    const inv: Investment = { id: 'i', name: 'CDB', assetClass: 'cdb', institutionId: 'inter', invested: 900_000, startDate: '2025-06-01', rateLabel: '100% do CDI', liquidity: 'diaria', taxes: 0, currentValue: 1_100_000, valuedAt: T, history: [] };
    const g = goalProgress({ ...goal, saved: 5, investmentId: 'i' }, T, { rates, investments: [inv] });
    expect(g.goal.saved).toBe(1_100_000);
    expect(g.investment?.id).toBe('i');
    expect(g.projection.tax).toBe(Math.round((1_100_000 * 1.12 ** 3 - 900_000) * 0.15));
    expect(goalProgress({ ...goal, saved: 5, investmentId: 'sumiu' }, T, { rates, investments: [inv] }).goal.saved).toBe(5);
  });
  it('LCI nova paga 5% no resgate e a antiga segue isenta', () => {
    const inv: Investment = { id: 'i', name: 'LCI', assetClass: 'lci_lca', institutionId: 'caixa', invested: 1_000_000, startDate: '2027-01-04', liquidity: 'vencimento', taxes: 0, currentValue: 1_100_000, history: [] };
    expect(estimatedTax(inv, '2028-01-04')).toEqual({ rate: 0.05, amount: 5_000 });
    expect(estimatedTax({ ...inv, startDate: '2026-12-30' }, '2028-01-04')).toBeNull();
  });
  it('ao atualizar o app, as hipóteses que ninguém mudou passam a seguir o Banco Central', () => {
    const plan = { inflation: 0.045, yieldRate: 0.12, raise: 0.045, price: 'fixo', depreciation: 0.1 };
    const out = migrate({ goals: [{ id: 'a', plan }, { id: 'b' }], shelf: [{ data: { goals: [{ id: 'c', plan }] } }] }, 3) as { goals: object[]; shelf: { data: { goals: object[] } }[] };
    expect(out.goals).toEqual([{ id: 'a', plan: { yieldRate: 0.12, price: 'fixo', depreciation: 0.1 } }, { id: 'b' }]);
    expect(out.shelf[0].data.goals[0]).toEqual({ id: 'c', plan: { yieldRate: 0.12, price: 'fixo', depreciation: 0.1 } });
  });
});
