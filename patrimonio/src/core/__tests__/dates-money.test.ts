import { describe, expect, it } from 'vitest';
import {
  addDays, addMonths, addMonthsToMonth, dayInMonth, diffDays, fromDayNumber, fullMonthsBetween, isDateISO, lastMonths, monthEnd, toDayNumber, weekday,
} from '../domain/dates';
import { formatDateAt, formatMonth } from '../domain/format';
import { formatMoney, formatPct, parseMoney, roundCents, splitInstallments, sum } from '../domain/money';

describe('datas de calendário', () => {
  it('ajusta o fim do mês sem transbordar', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(addMonths('2026-01-15', -13)).toBe('2024-12-15');
    expect(dayInMonth('2026-04', 31)).toBe('2026-04-30');
    expect(monthEnd('2000-02')).toBe('2000-02-29');
    expect(monthEnd('1900-02')).toBe('1900-02-28');
  });
  it('conta dias pelo calendário, inclusive na virada de horário de verão', () => {
    expect(toDayNumber('1970-01-01')).toBe(0);
    expect(toDayNumber('2000-03-01')).toBe(11017);
    expect(addDays('2018-11-03', 1)).toBe('2018-11-04');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(diffDays('2024-02-28', '2024-03-01')).toBe(2);
    expect(diffDays('2026-02-28', '2026-03-01')).toBe(1);
  });
  it('é inversível dia a dia por 40 anos', () => {
    for (let i = 3000; i < 18_000; i += 1) expect(toDayNumber(fromDayNumber(i))).toBe(i);
  });
  it('sabe o dia da semana', () => {
    expect(weekday('2026-12-28')).toBe(1); // segunda
    expect(weekday('1970-01-01')).toBe(4);
  });
  it('rejeita datas impossíveis', () => {
    for (const d of ['2026-02-29', '2026-13-01', '2026-00-10', '26-01-01', '2026-1-1', '', null, 20260101]) expect(isDateISO(d)).toBe(false);
    expect(isDateISO('2024-02-29')).toBe(true);
  });
  it('conta meses completos', () => {
    expect(fullMonthsBetween('2026-01-15', '2026-12-14')).toBe(10);
    expect(fullMonthsBetween('2026-01-15', '2026-12-15')).toBe(11);
    expect(fullMonthsBetween('2026-01-31', '2026-02-28')).toBe(1);
    expect(addMonthsToMonth('2026-01', -1)).toBe('2025-12');
    expect(lastMonths('2026-02', 3)).toEqual(['2025-12', '2026-01', '2026-02']);
  });
});

describe('dinheiro', () => {
  it('interpreta formatos brasileiros e com ponto decimal', () => {
    const cases: [string, number | null][] = [
      ['1.234,56', 123456], ['1234.56', 123456], ['R$ 50', 5000], ['1,5', 150], ['1.500', 150000], ['1.234.567,8', 123456780], ['1,234.56', 123456],
      ['0,1', 10], ['-10', -1000], ['(10,00)', -1000], ['10,00-', -1000], ['R$ -5,25', -525], ['−3', -300], ['12.5', 1250], ['0.125', 13], ['1,005', 101],
      ['', null], ['abc', null], ['1,2,3', null], ['R$', null], ['12a', null], ['99999999999999999', null], ['-', null],
    ];
    for (const [input, expected] of cases) expect([input, parseMoney(input)]).toEqual([input, expected]);
  });
  it('formata em pt-BR sem depender de Intl', () => {
    expect(formatMoney(123456)).toBe('R$ 1.234,56');
    expect(formatMoney(5)).toBe('R$ 0,05');
    expect(formatMoney(-123456789)).toBe('-R$ 1.234.567,89');
    expect(formatMoney(5000, { signed: true })).toBe('+R$ 50,00');
    expect(formatMoney(0, { signed: true })).toBe('R$ 0,00');
    expect(formatMoney(-0)).toBe('R$ 0,00');
  });
  it('compacta sem produzir "1.000 mil"', () => {
    expect(formatMoney(99_999, { compact: true })).toBe('R$ 999,99');
    expect(formatMoney(1_230_000, { compact: true })).toBe('R$ 12,3 mil');
    expect(formatMoney(10_000_000, { compact: true })).toBe('R$ 100 mil');
    expect(formatMoney(99_999_900, { compact: true })).toBe('R$ 1 mi');
    expect(formatMoney(-150_000_000, { compact: true })).toBe('-R$ 1,5 mi');
  });
  it('formata percentuais', () => {
    expect(formatPct(0.2534)).toBe('25,3%');
    expect(formatPct(-0.0001)).toBe('0,0%');
    expect(formatPct(12.5, 0)).toBe('1.250%');
  });
  it('parcela sem perder centavos', () => {
    expect(splitInstallments(10_000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitInstallments(1, 1)).toEqual([1]);
    expect(sum(splitInstallments(99_999, 7))).toBe(99_999);
    expect(() => splitInstallments(0, 2)).toThrow();
    expect(() => splitInstallments(100, 0)).toThrow();
  });
  it('arredonda simetricamente', () => {
    expect(roundCents(2.5)).toBe(3);
    expect(roundCents(-2.5)).toBe(-3);
    expect(roundCents(NaN)).toBe(0);
  });
});

describe('formatação de datas', () => {
  it('mostra datas em português', () => {
    expect(formatDateAt('2026-01-15', 'curta', '2026-01-15')).toBe('15/01/2026');
    expect(formatDateAt('2026-03-01', 'longa', '2026-01-15')).toBe('1º de março de 2026');
    expect(formatDateAt('2026-01-14', 'relativa', '2026-01-15')).toBe('Ontem');
    expect(formatDateAt('2026-01-12', 'relativa', '2026-01-15')).toBe('Seg, 12 jan');
    expect(formatDateAt('2025-12-31', 'relativa', '2026-01-15')).toBe('31 dez 2025');
    expect(formatMonth('2026-03', 'longo')).toBe('março de 2026');
    expect(formatMonth('2026-03')).toBe('mar/26');
  });
});
