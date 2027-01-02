import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));

import { parseBackup, serializeBackup } from '../domain/backup';
import { demoData } from '../domain/demo';
import { rateFor } from '../domain/portfolio';
import { buildRates, expectedCdi, expectedInflation, FOCUS_URL, ipcaYear, newestRates, parseFocus, parseSeries, windowStart } from '../domain/rates';
import { OFFICIAL_RATES } from '../domain/rates-table';
import { answerLocally } from '../domain/assistant';

const T = '2026-12-29';
const day = (data: string, valor: string) => ({ data, valor });
const cdi = parseSeries([day('30/11/2026', '0.050788'), day('27/11/2026', '0.050788'), day('01/12/2026', '0.050788'), day('02/12/2026', '0.050788')], 0, 1);
const ipca = parseSeries([day('01/10/2026', '0.14')], -5, 10);
const selic = parseSeries([day('01/12/2026', '13.75'), day('05/01/2027', '13.50')], 0, 100);

const med = (Indicador: string, DataReferencia: string, Mediana: number, Data = '2026-12-24') => ({ Indicador, Data, DataReferencia, Mediana });
const FOCUS = { value: [med('IPCA', '2027', 5.3818), med('IPCA', '2028', 4), med('Selic', '2027', 12.75), med('Selic', '2028', 11), med('Selic', '2027', 99, '2026-12-23')] };

describe('previsão do mercado', () => {
  const r = { ...OFFICIAL_RATES, selic: 0.1375, cdiYear: 0.1365, focus: parseFocus(FOCUS) };
  it('fica só com o dia mais novo e recusa resposta estranha', () => {
    expect(r.focus).toEqual({ asOf: '2026-12-24', selic: { 2027: 0.1275, 2028: 0.11 }, ipca: { 2027: 0.053818, 2028: 0.04 } });
    for (const bad of [null, {}, { value: [] }, { value: [med('IPCA', '2027', 5)] }, { value: 'x' }]) expect(() => parseFocus(bad)).toThrow();
  });
  it('CDI caminha até cada fim de ano e para no último', () => {
    expect(expectedCdi(r, T, 0)).toBe(0.1365);
    expect(expectedCdi(r, T, 12)).toBeCloseTo(0.1265, 10);
    expect(expectedCdi(r, T, 18)).toBeCloseTo((0.1265 + 0.109) / 2, 10);
    expect(expectedCdi(r, T, 60)).toBeCloseTo(0.109, 10);
  });
  it('inflação é a média do período, e a última previsão vale dali em diante', () => {
    expect(expectedInflation(r, T, 12)).toBe(0.0538);
    expect(expectedInflation(r, T, 24)).toBeCloseTo(Math.sqrt(1.053818 * 1.04) - 1, 4);
    expect(expectedInflation(r, T, 600)).toBeCloseTo(0.0403, 3);
  });
  it('taxas guardadas por uma versão antiga ganham o que falta', () => {
    const { focus: _f, savings: _s, target: _t, ...old } = OFFICIAL_RATES;
    expect(newestRates({ ...old, asOf: '2099-01-01' })).toEqual({ ...OFFICIAL_RATES, asOf: '2099-01-01' });
  });
});

describe('taxas oficiais', () => {
  it('a tabela do app bate com os acumulados publicados pelo Banco Central', () => {
    // SGS 4391 (CDI no mês), 4389 (CDI ao ano) e 13522 (IPCA em 12 meses), consultadas em 29/12/2026.
    const month = (m: string) => ((OFFICIAL_RATES.monthly.find((x) => x.month === m)?.cdi ?? 0) * 100).toFixed(2);
    expect(['2026-08', '2026-09', '2026-10', '2026-11'].map(month)).toEqual(['1.09', '1.08', '1.07', '0.97']);
    if (OFFICIAL_RATES.asOf === '2026-12-28') {
      expect(OFFICIAL_RATES.cdiYear).toBe(0.1365);
      expect((ipcaYear(OFFICIAL_RATES) * 100).toFixed(2)).toBe('4.82');
    }
  });
  it('acumula o CDI diário e separa o mês que ainda não fechou', () => {
    const r = buildRates(cdi, ipca, selic, T, OFFICIAL_RATES);
    expect(r.monthly).toEqual([{ month: '2026-11', cdi: expect.closeTo(1.00050788 ** 2 - 1, 10), ipca: expect.closeTo(0.0014, 10) }]);
    expect(r.current).toEqual({ month: '2026-12', cdi: expect.closeTo(1.00050788 ** 2 - 1, 10) });
    expect(r).toMatchObject({ asOf: '2026-12-02', ipcaUntil: '2026-10', cdiYear: 0.1365, selic: 0.1375 });
    // Publicado até o dia 2; os dias úteis seguintes, até ontem, seguem a taxa do dia. Sem internet na virada do mês, também.
    expect(rateFor(r, '2026-12', T).cdi).toBeCloseTo(1.00050788 ** 20 - 1, 6);
    expect(rateFor(r, '2026-12', '2027-01-10').cdi).toBeCloseTo(1.00050788 ** 23 - 1, 6);
    expect(windowStart(T)).toBe('2024-12-01');
  });
  it('recusa resposta estranha', () => {
    for (const bad of [null, {}, [], '<html>', [day('2026-01-01', '1')], [day('01/01/2026', 'x')], [day('01/01/2026', '')], [day('01/01/2026', '55')]]) expect(() => parseSeries(bad, 0, 1)).toThrow();
  });
  it('troca as taxas ilustrativas antigas e nunca volta para um dado mais velho', () => {
    expect(newestRates({ illustrative: true, monthly: [{ month: '2026-01', cdi: 0.01, ipca: 0.004 }] } as never)).toBe(OFFICIAL_RATES);
    expect(newestRates(undefined)).toBe(OFFICIAL_RATES);
    const newer = { ...OFFICIAL_RATES, asOf: '2099-01-01' };
    expect(newestRates(newer)).toBe(newer);
    const old = JSON.parse(serializeBackup(demoData(T), T));
    old.data.rates = { illustrative: true, monthly: [] };
    expect(parseBackup(JSON.stringify(old)).rates).toBe(OFFICIAL_RATES);
  });
  it('o Patrick diz a taxa do dia e a fonte', () => {
    const a = answerLocally('quanto está o cdi hoje?', demoData(T), T);
    expect(a.text).toContain('13,65% ao ano');
    expect(a.note).toContain('Banco Central até 28/12/2026');
    expect(answerLocally('e o ipca, quanto está?', demoData(T), T).text).toContain('4,82% em 12 meses');
  });
});

describe('consulta ao Banco Central', () => {
  beforeEach(() => vi.unstubAllGlobals());
  it('pede só série e datas, sem nada da pessoa', async () => {
    const { fetchRates } = await import('../platform/bcb');
    const urls: string[] = [];
    vi.stubGlobal('fetch', async (u: string) => { urls.push(u); return { ok: true, json: async () => (u.includes('olinda') ? FOCUS : [day('01/12/2026', u.includes('.432/') ? '13.75' : u.includes('.13521/') ? '3.00' : '0.05')]) }; });
    const { rates, complete } = await fetchRates(T, OFFICIAL_RATES);
    expect(complete).toBe(true);
    expect(rates).toMatchObject({ selic: 0.1375, target: 0.03, savings: { '2026-12': 0.0005 }, focus: { asOf: '2026-12-24', selic: { 2027: 0.1275 }, ipca: { 2027: 0.053818 } } });
    expect(urls).toHaveLength(6);
    for (const u of urls.filter((x) => x !== FOCUS_URL)) expect(u).toMatch(/^https:\/\/api\.bcb\.gov\.br\/dados\/serie\/bcdata\.sgs\.(12|433|432|195|13521)\/dados\?formato=json&dataInicial=01\/12\/2024&dataFinal=29\/12\/2026$/);
  });
  it('sem o Focus, atualiza o resto e mantém a última previsão', async () => {
    const { fetchRates } = await import('../platform/bcb');
    vi.stubGlobal('fetch', async (u: string) => (u.includes('olinda') ? { ok: false, status: 500 } : { ok: true, json: async () => [day('01/12/2026', '0.05')] }));
    const { rates, complete } = await fetchRates(T, OFFICIAL_RATES);
    expect(complete).toBe(false);
    expect(rates.focus).toBe(OFFICIAL_RATES.focus);
    expect(rates.asOf).toBe('2026-12-01');
  });
  it('falha sem estragar nada quando não há resposta', async () => {
    const { fetchRates } = await import('../platform/bcb');
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 503 }));
    await expect(fetchRates(T, OFFICIAL_RATES)).rejects.toThrow('503');
  });
});
