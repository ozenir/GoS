import { describe, expect, it } from 'vitest';
import * as s from '../domain/simulators';

describe('simuladores', () => {
  it('juros compostos com e sem taxa', () => {
    expect(s.compoundInterest({ principal: 100_000, annualRate: 0.1, months: 12 })).toMatchObject({ final: 110_000, invested: 100_000, interest: 10_000 });
    expect(s.compoundInterest({ principal: 100_000, monthly: 10_000, annualRate: 0, months: 12 })).toMatchObject({ final: 220_000, interest: 0 });
    // 1% ao mês, 100 no fim de cada mês, 3 meses: 100×1,0201 + 100×1,01 + 100 = 303,01
    expect(s.compoundInterest({ principal: 0, monthly: 10_000, annualRate: 1.01 ** 12 - 1, months: 3 }).final).toBe(30_301);
    expect(s.compoundInterest({ principal: 5_000, annualRate: 0.1, months: 0 })).toMatchObject({ final: 5_000, interest: 0 });
    expect(s.compoundInterest({ principal: NaN, annualRate: NaN, months: NaN }).final).toBe(0);
  });
  it('reserva de emergência', () => {
    expect(s.emergencyFund({ monthlyExpense: 300_000, months: 6, current: 600_000, monthly: 100_000 })).toEqual({ target: 1_800_000, missing: 1_200_000, coverageMonths: 2, pct: 1 / 3, monthsToReach: 12 });
    expect(s.emergencyFund({ monthlyExpense: 300_000, months: 6 }).monthsToReach).toBeNull();
    expect(s.emergencyFund({ monthlyExpense: 0, months: 6 })).toMatchObject({ target: 0, pct: 1, monthsToReach: 0 });
  });
  it('viver de renda: quanto dura, quanto juntar e quanto dá para tirar', () => {
    const still = { annualRealRate: 0, annualInflation: 0 };
    // Sem rendimento nem inflação é só dividir: não há ganho, então não há imposto.
    expect(s.drawdown({ principal: 1_200_000, monthly: 100_000, ...still }, 14)).toMatchObject({ months: 12 });
    expect(s.drawdown({ principal: 1_200_000, monthly: 100_000, ...still }, 14).series.map((p) => p.balance).slice(10)).toEqual([200_000, 100_000, 0, 0, 0]);
    expect(s.capitalFor(100_000, 12, still)).toBeGreaterThanOrEqual(1_200_000);
    expect(s.capitalFor(100_000, 12, still)! - 1_200_000).toBeLessThan(5);
    expect(s.capitalFor(100_000, null, still)).toBeNull();
    expect(s.withdrawalFor(1_200_000, null, still)).toBe(0);
    // Um mês: 1.000 a 1% reais, sem inflação. Ganho de 10, e 15% dele é imposto: sobram 1.008,50.
    expect(s.withdrawalFor(100_000, 1, { annualRealRate: 1.01 ** 12 - 1, annualInflation: 0 })).toBe(100_850);
    // A inflação também é tributada: 1% ao mês sem ganho real deixa 1.010 − 1,50 em valor do mês, ou 998,51 de hoje.
    expect(s.withdrawalFor(100_000, 1, { annualRealRate: 0, annualInflation: 1.01 ** 12 - 1 })).toBe(99_851);
    const rates = { annualRealRate: 0.04, annualInflation: 0.04 };
    const forever = s.capitalFor(500_000, null, rates)!;
    const thirty = s.capitalFor(500_000, 360, rates)!;
    expect(forever).toBe(Math.ceil(500_000 / ((1.04 ** (1 / 12) - 1) * 0.85)));
    expect(thirty).toBeLessThan(forever);
    expect(s.drawdown({ principal: thirty, monthly: 500_000, ...rates }).months).toBe(360);
    expect(s.drawdown({ principal: thirty - 1_000, monthly: 500_000, ...rates }).months).toBe(359);
    expect(s.drawdown({ principal: forever, monthly: 500_000, ...rates }).months).toBeNull();
    // Para sempre é preservar o poder de compra: depois de 100 anos ainda há pelo menos o que havia.
    expect(s.drawdown({ principal: forever, monthly: 500_000, ...rates }, 1200).series[1200].balance).toBeGreaterThanOrEqual(forever);
    expect(Math.abs(s.withdrawalFor(thirty, 360, rates) - 500_000)).toBeLessThanOrEqual(1);
    // Render mais, tirar menos ou não pagar imposto sobre a inflação só pode ajudar.
    const lasts = (x: object) => s.drawdown({ principal: 80_000_000, monthly: 500_000, ...rates, ...x }).months ?? Infinity;
    expect(lasts({ annualRealRate: 0.05 })).toBeGreaterThan(lasts({}));
    expect(lasts({ monthly: 400_000 })).toBeGreaterThan(lasts({}));
    expect(lasts({ annualInflation: 0.1 })).toBeLessThan(lasts({}));
    expect(s.drawdown({ principal: 0, monthly: 500_000, ...rates }).months).toBe(0);
    expect(s.drawdown({ principal: 100_000, monthly: 0, ...rates }).months).toBeNull();
    expect(s.drawdown({ principal: NaN, monthly: NaN, annualRealRate: NaN, annualInflation: NaN }).series).toEqual([{ month: 0, balance: 0 }]);
  });
  it('independência financeira pela regra dos 4%', () => {
    const r = s.financialIndependence({ monthlyExpense: 500_000, current: 30_000_000, monthly: 1_000_000, annualRealRate: 0 });
    expect(r).toMatchObject({ target: 150_000_000, pct: 0.2, months: 120, years: 10, currentMonthlyIncome: 100_000 });
    expect(s.financialIndependence({ monthlyExpense: 500_000, current: 0, monthly: 0, annualRealRate: 0.05 }).months).toBeNull();
  });
  it('Price: parcela conhecida e saldo final zero', () => {
    // R$ 10.000 a 1% a.m. em 12x = R$ 888,49
    const { price } = s.loan({ principal: 1_000_000, monthlyRate: 0.01, months: 12 });
    expect(price.firstPayment).toBe(88_849);
    expect(price.schedule[0]).toEqual({ number: 1, payment: 88_849, interest: 10_000, amortization: 78_849, balance: 921_151 });
    expect(price.schedule.at(-1)!.balance).toBe(0);
    expect(Math.abs(price.lastPayment - 88_849)).toBeLessThanOrEqual(12);
    expect(price.totalPaid - price.totalInterest).toBe(1_000_000);
  });
  it('SAC: amortização constante e juros decrescentes', () => {
    const { sac, price } = s.loan({ principal: 1_200_000, monthlyRate: 0.01, months: 12 });
    expect(sac.schedule.slice(0, 2).map((r) => r.payment)).toEqual([112_000, 111_000]);
    expect(sac.lastPayment).toBe(101_000);
    expect(sac.totalInterest).toBe(78_000); // 1% × 12.000 × (12+11+…+1)/12
    expect(sac.totalInterest).toBeLessThan(price.totalInterest);
  });
  it('empréstimo com taxa zero e prazo zero', () => {
    const z = s.loan({ principal: 10_000, monthlyRate: 0, months: 3 });
    for (const r of [z.price, z.sac]) { expect(r.schedule.map((x) => x.payment)).toEqual([3_333, 3_333, 3_334]); expect(r.totalInterest).toBe(0); }
    expect(s.loan({ principal: 10_000, monthlyRate: 0.01, months: 0 }).price).toEqual({ firstPayment: 0, lastPayment: 0, totalPaid: 0, totalInterest: 0, schedule: [] });
  });
  it('inflação', () => {
    expect(s.inflation({ amount: 100_000, annualRate: 0.05, years: 2 })).toMatchObject({ futureCost: 110_250, purchasingPower: 90_703, loss: 9_297 });
    expect(s.inflation({ amount: 100_000, annualRate: 0, years: 10 }).loss).toBe(0);
  });
  it('renda passiva', () => {
    const r = s.passiveIncome({ desiredMonthly: 100_000, annualRate: 1.01 ** 12 - 1, current: 1_000_000 });
    expect(r.required).toBeCloseTo(10_000_000, -1);
    expect(r).toMatchObject({ currentMonthly: 10_000 });
    expect(s.passiveIncome({ desiredMonthly: 100_000, annualRate: 0 }).required).toBeNull();
  });
  it('avalanche nunca paga mais juros que a bola de neve', () => {
    const debts = [{ name: 'Cartão', balance: 500_000, monthlyRate: 0.12, minPayment: 70_000 }, { name: 'Loja', balance: 100_000, monthlyRate: 0.02, minPayment: 10_000 }];
    const r = s.payoffStrategies({ debts, extra: 30_000 });
    expect(r.avalanche.order[0].name).toBe('Cartão');
    expect(r.snowball.order[0].name).toBe('Loja');
    expect(r.savings).toBeGreaterThan(0);
  });
  it('quita sem juros no tempo exato e reaproveita a parcela liberada', () => {
    const debts = [{ name: 'A', balance: 10_000, monthlyRate: 0, minPayment: 5_000 }, { name: 'B', balance: 30_000, monthlyRate: 0, minPayment: 5_000 }];
    expect(s.payoffStrategies({ debts }).snowball).toMatchObject({ months: 4, totalInterest: 0, order: [{ name: 'A', month: 2 }, { name: 'B', month: 4 }] });
  });
  it('dívida impagável termina com null, sem travar', () => {
    const r = s.payoffStrategies({ debts: [{ name: 'X', balance: 1_000_000, monthlyRate: 0.1, minPayment: 50_000 }] });
    expect(r.avalanche).toMatchObject({ months: null, totalInterest: null });
    expect(r.savings).toBeNull();
    expect(s.payoffStrategies({ debts: [] }).avalanche).toMatchObject({ months: 0, totalInterest: 0 });
  });
  it('três cenários em ordem', () => {
    const r = s.scenarios({ principal: 100_000, monthly: 10_000, months: 120, annualInflation: 0.04 });
    expect(r.map((x) => x.key)).toEqual(['pessimista', 'base', 'otimista']);
    expect(r[0].final).toBeLessThan(r[1].final);
    expect(r[1].realFinal).toBeLessThan(r[1].final);
  });
});
