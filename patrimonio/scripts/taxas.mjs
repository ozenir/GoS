// Renova src/core/domain/rates-table.ts com as séries do Banco Central. O próprio app faz o cálculo (buildRates).
import { writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';

const { module: { buildRates, parseSeries, SERIES, windowStart } } = await runnerImport('./src/core/domain/rates.ts');

const today = new Date().toISOString().slice(0, 10);
const br = (d) => d.split('-').reverse().join('/');
const read = async (id, min, max) => {
  const r = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${id}/dados?formato=json&dataInicial=${br(windowStart(today))}&dataFinal=${br(today)}`);
  if (!r.ok) throw new Error(`Série ${id}: ${r.status}`);
  return parseSeries(await r.json(), min, max);
};
const [cdi, ipca, selic] = await Promise.all([read(SERIES.cdi, 0, 1), read(SERIES.ipca, -5, 10), read(SERIES.selic, 0, 100)]);
const rates = buildRates(cdi, ipca, selic, today);
const n = (v) => Number(v.toFixed(8));
const { monthly, current, ...day } = rates;
writeFileSync('src/core/domain/rates-table.ts', `import type { MarketRates } from '../types';

/** Dados oficiais do Banco Central (SGS 12, 433 e 432) que vão dentro do app. Gerado por \`npm run taxas\`. */
export const OFFICIAL_RATES: MarketRates = {
  asOf: '${day.asOf}', ipcaUntil: '${day.ipcaUntil}', cdiYear: ${n(day.cdiYear)}, selic: ${n(day.selic)},${current ? `\n  current: { month: '${current.month}', cdi: ${n(current.cdi)} },` : ''}
  monthly: [
${monthly.map((m) => `    { month: '${m.month}', cdi: ${n(m.cdi)}, ipca: ${n(m.ipca)} },`).join('\n')}
  ],
};
`);
console.log(`Taxas até ${day.asOf}: Selic ${(day.selic * 100).toFixed(2)}%, CDI ${(day.cdiYear * 100).toFixed(2)}%, IPCA até ${day.ipcaUntil}`);
