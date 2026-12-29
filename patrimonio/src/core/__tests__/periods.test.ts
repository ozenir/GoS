import { describe, expect, it } from 'vitest';
import { makePeriod } from '../domain/ledger';
import { monthPeriod, movePeriod, periodName, yearPeriod } from '../domain/periods';
import type { Period } from '../types';

const T = '2026-03-15';
const custom = (from: string, to: string): Period => ({ key: 'custom', from, to });
const back = (p: Period, n = 1): Period => (n ? back(movePeriod(p, -1, T)!, n - 1) : p);

describe('andar entre períodos', () => {
  it('mês: vai ao anterior inteiro e volta ao atual, que segue até hoje', () => {
    const now = makePeriod('mes', T);
    expect(movePeriod(now, 1, T)).toBeNull();
    const feb = movePeriod(now, -1, T)!;
    expect(feb).toEqual(custom('2026-02-01', '2026-02-28'));
    expect(movePeriod(feb, 1, T)).toEqual(now);
    expect(back(now, 3)).toEqual(custom('2025-12-01', '2025-12-31'));
  });
  it('vários meses, sete dias, ano e intervalo andam pelo próprio tamanho', () => {
    expect(back(makePeriod('3m', T))).toEqual(custom('2025-10-01', '2025-12-31'));
    expect(movePeriod(back(makePeriod('3m', T)), 1, T)).toEqual(makePeriod('3m', T));
    expect(back(makePeriod('7d', T))).toEqual(custom('2026-03-02', '2026-03-08'));
    expect(movePeriod(back(makePeriod('7d', T)), 1, T)).toEqual(makePeriod('7d', T));
    // Em março, "este ano" também são três meses: continua sendo o ano.
    expect(back(yearPeriod(2026, T))).toEqual(custom('2025-01-01', '2025-12-31'));
    expect(movePeriod(yearPeriod(2025, T), 1, T)).toEqual(yearPeriod(2026, T));
    expect(back(custom('2026-02-10', '2026-02-19'))).toEqual(custom('2026-01-31', '2026-02-09'));
  });
  it('perto de hoje, para em hoje sem encolher', () => {
    expect(movePeriod(custom('2026-03-01', '2026-03-10'), 1, T)).toEqual(custom('2026-03-06', '2026-03-15'));
    expect(movePeriod(custom('2025-12-01', '2026-01-31'), 1, T)).toEqual(custom('2026-02-01', '2026-03-15'));
    expect(movePeriod(custom('2025-12-01', '2026-02-28'), 1, T)).toEqual(makePeriod('3m', T));
  });
  it('no último dia do mês, o mês atual continua reconhecido', () => {
    expect(movePeriod(makePeriod('mes', '2026-03-31'), -1, '2026-03-31')).toEqual(custom('2026-02-01', '2026-02-28'));
    expect(monthPeriod('2026-03', T)).toEqual(makePeriod('mes', T));
  });
  it('tem nomes que se leem', () => {
    const names = [
      makePeriod('mes', T), monthPeriod('2025-12', T), makePeriod('3m', T), back(makePeriod('3m', T)), yearPeriod(2025, T), makePeriod('7d', T),
      custom('2026-02-03', '2026-02-18'), custom('2026-02-28', '2026-03-02'), custom('2025-12-28', '2026-01-03'), custom('2026-02-03', '2026-02-03'), custom('2025-11-01', '2026-01-31'),
    ].map((p) => periodName(p, T));
    expect(names).toEqual([
      'Março', 'Dezembro 2025', 'Últimos 3 meses', 'Out a dez 2025', '2025', 'Últimos 7 dias', '3 a 18 fev', '28 fev a 2 mar', '28 dez 2025 a 3 jan 2026', '3 fev', 'Nov 2025 a jan 2026',
    ]);
  });
});
