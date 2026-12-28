import type { MarketRates, MonthISO } from '../types';
import { lastMonths } from './dates';

/** Valores ILUSTRATIVOS, na ordem de grandeza usual. Não são dados oficiais do CDI nem do IPCA. */
const CDI = [0.0098, 0.0101, 0.0096, 0.0104, 0.0099, 0.0102, 0.0097, 0.01, 0.0095, 0.0099, 0.0096, 0.0094];
const IPCA = [0.0042, 0.0031, 0.0056, 0.0043, 0.0026, 0.0024, 0.0016, 0.0021, 0.0048, 0.0032, 0.0039, 0.0052];

/** 24 meses terminando em `month`, fixos por mês do ano para não mudarem entre aberturas. */
export function illustrativeRates(month: MonthISO): MarketRates {
  return {
    illustrative: true,
    monthly: lastMonths(month, 24).map((m) => {
      const i = Number(m.slice(5, 7)) - 1;
      return { month: m, cdi: CDI[i], ipca: IPCA[i] };
    }),
  };
}
