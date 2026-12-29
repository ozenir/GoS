// Renova src/core/domain/rates-table.ts com as séries do Banco Central. O próprio app faz o cálculo (buildRates).
import { writeFileSync } from 'node:fs';
import { runnerImport } from 'vite';

const { module: { addMonthsToMonth } } = await runnerImport('./src/core/domain/dates.ts');
const { module: { buildRates, FOCUS_URL, parseFocus, parseSavings, parseSeries, SERIES, windowStart } } = await runnerImport('./src/core/domain/rates.ts');

const today = new Date().toISOString().slice(0, 10);
const br = (d) => d.split('-').reverse().join('/');
const read = async (id, min, max, from = windowStart(today), to = today) => {
  const r = await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${id}/dados?formato=json&dataInicial=${br(from)}&dataFinal=${br(to)}`);
  if (!r.ok) throw new Error(`Série ${id}: ${r.status}`);
  return parseSeries(await r.json(), min, max);
};
const [cdi, ipca, selic, saving, target, focus] = await Promise.all([
  read(SERIES.cdi, 0, 1), read(SERIES.ipca, -5, 10), read(SERIES.selic, 0, 100), read(SERIES.savings, 0, 5), read(SERIES.target, 0, 20),
  fetch(FOCUS_URL).then((r) => { if (!r.ok) throw new Error(`Focus: ${r.status}`); return r.json(); }),
]);
const rates = buildRates(cdi, ipca, selic, today, { savings: parseSavings(saving), target: target.at(-1).value / 100, focus: parseFocus(focus) });
// Meses fechados não mudam mais: servem para calcular aplicações antigas. O banco limita cada pedido de série diária a 10 anos.
const FIRST = '2010-01';
const spans = [['2010-01-01', '2017-12-31'], ['2018-01-01', today]];
const long = async (id, min, max) => (await Promise.all(spans.map(([a, b]) => read(id, min, max, a, b)))).flat();
const [oldCdi, oldIpca, savings] = await Promise.all([long(SERIES.cdi, 0, 1), long(SERIES.ipca, -5, 10), long(SERIES.savings, 0, 5)]);
const last = rates.monthly.at(-1).month;
const months = [];
for (let m = FIRST; m <= last; m = addMonthsToMonth(m, 1)) months.push(m);
const p4 = (v) => Number((v * 100).toFixed(4));
const cdiOf = (m) => oldCdi.filter((r) => r.date.startsWith(m)).reduce((f, r) => f * (1 + r.value / 100), 1) - 1;
const column = (f) => `[${months.map((m) => p4(f(m))).join(', ')}]`;
const n = (v) => Number(v.toFixed(8));
const { monthly, current, ...day } = rates;
const record = (o) => `{ ${Object.entries(o).map(([k, v]) => `'${k}': ${n(v)}`).join(', ')} }`;
writeFileSync('src/core/domain/rates-table.ts', `import type { MarketRates } from '../types';

/** Dados oficiais do Banco Central (SGS 12, 433, 432, 195 e 13521, e Boletim Focus) que vão dentro do app. Gerado por \`npm run taxas\`. */
export const OFFICIAL_RATES: MarketRates = {
  asOf: '${day.asOf}', ipcaUntil: '${day.ipcaUntil}', cdiYear: ${n(day.cdiYear)}, selic: ${n(day.selic)},${current ? `\n  current: { month: '${current.month}', cdi: ${n(current.cdi)} },` : ''}
  target: ${n(day.target)},
  focus: { asOf: '${day.focus.asOf}', selic: ${record(day.focus.selic)}, ipca: ${record(day.focus.ipca)} },
  savings: ${record(day.savings)},
  monthly: [
${monthly.map((m) => `    { month: '${m.month}', cdi: ${n(m.cdi)}, ipca: ${n(m.ipca)} },`).join('\n')}
  ],
};

/** Do primeiro mês em diante, em % ao mês: CDI, IPCA e a poupança que aniversaria no dia 1º (SGS 195). Para aplicações mais antigas que a janela acima. */
export const PAST_RATES = {
  from: '${FIRST}',
  cdi: ${column(cdiOf)},
  ipca: ${column((m) => (oldIpca.find((r) => r.date.startsWith(m)) ?? oldIpca.at(-1)).value / 100)},
  savings: ${column((m) => (savings.find((r) => r.date.startsWith(m))?.value ?? 0.5) / 100)},
};
`);
console.log(`Taxas até ${day.asOf}: Selic ${(day.selic * 100).toFixed(2)}%, CDI ${(day.cdiYear * 100).toFixed(2)}%, IPCA até ${day.ipcaUntil}`);
