import type { MarketRates } from '../types';

/** Dados oficiais do Banco Central (SGS 12, 433 e 432) que vão dentro do app. Gerado por `npm run taxas`. */
export const OFFICIAL_RATES: MarketRates = {
  asOf: '2026-12-28', ipcaUntil: '2026-11', cdiYear: 0.1365, selic: 0.1375,
  current: { month: '2026-12', cdi: 0.00969396 },
  monthly: [
    { month: '2024-12', cdi: 0.00931431, ipca: 0.0052 },
    { month: '2025-01', cdi: 0.01013201, ipca: 0.0016 },
    { month: '2025-02', cdi: 0.00985322, ipca: 0.0131 },
    { month: '2025-03', cdi: 0.0096403, ipca: 0.0056 },
    { month: '2025-04', cdi: 0.0105588, ipca: 0.0043 },
    { month: '2025-05', cdi: 0.01138776, ipca: 0.0026 },
    { month: '2025-06', cdi: 0.01097051, ipca: 0.0024 },
    { month: '2025-07', cdi: 0.01275733, ipca: 0.0026 },
    { month: '2025-08', cdi: 0.01164156, ipca: -0.0011 },
    { month: '2025-09', cdi: 0.01219929, ipca: 0.0048 },
    { month: '2025-10', cdi: 0.01275733, ipca: 0.0009 },
    { month: '2025-11', cdi: 0.01052703, ipca: 0.0018 },
    { month: '2025-12', cdi: 0.01219929, ipca: 0.0033 },
    { month: '2026-01', cdi: 0.01164156, ipca: 0.0033 },
    { month: '2026-02', cdi: 0.00997022, ipca: 0.007 },
    { month: '2026-03', cdi: 0.01212054, ipca: 0.0088 },
    { month: '2026-04', cdi: 0.01090058, ipca: 0.0067 },
    { month: '2026-05', cdi: 0.01073435, ipca: 0.0058 },
    { month: '2026-06', cdi: 0.01119504, ipca: 0.0016 },
    { month: '2026-07', cdi: 0.0121522, ipca: 0.0007 },
    { month: '2026-08', cdi: 0.01093123, ipca: -0.0032 },
    { month: '2026-09', cdi: 0.01081673, ipca: 0.0082 },
    { month: '2026-10', cdi: 0.01071982, ipca: 0.0014 },
    { month: '2026-11', cdi: 0.00969396, ipca: 0.0036 },
  ],
};
