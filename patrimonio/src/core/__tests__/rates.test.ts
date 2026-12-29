import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@react-native-async-storage/async-storage', () => ({ default: {} }));
vi.mock('react-native', () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));

import { parseBackup, serializeBackup } from '../domain/backup';
import { demoData } from '../domain/demo';
import { rateFor } from '../domain/portfolio';
import { buildRates, ipcaYear, newestRates, parseSeries, windowStart } from '../domain/rates';
import { OFFICIAL_RATES } from '../domain/rates-table';
import { answerLocally } from '../domain/assistant';

const T = '2026-12-29';
const day = (data: string, valor: string) => ({ data, valor });
const cdi = parseSeries([day('30/11/2026', '0.050788'), day('27/11/2026', '0.050788'), day('01/12/2026', '0.050788'), day('02/12/2026', '0.050788')], 0, 1);
const ipca = parseSeries([day('01/10/2026', '0.14')], -5, 10);
const selic = parseSeries([day('01/12/2026', '13.75'), day('05/01/2027', '13.50')], 0, 100);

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
    const r = buildRates(cdi, ipca, selic, T);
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
    vi.stubGlobal('fetch', async (u: string) => { urls.push(u); return { ok: true, json: async () => [day('01/12/2026', u.includes('.432/') ? '13.75' : '0.05')] }; });
    expect((await fetchRates(T)).selic).toBe(0.1375);
    expect(urls).toHaveLength(3);
    for (const u of urls) expect(u).toMatch(/^https:\/\/api\.bcb\.gov\.br\/dados\/serie\/bcdata\.sgs\.(12|433|432)\/dados\?formato=json&dataInicial=01\/12\/2024&dataFinal=29\/12\/2026$/);
  });
  it('falha sem estragar nada quando não há resposta', async () => {
    const { fetchRates } = await import('../platform/bcb');
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 503 }));
    await expect(fetchRates(T)).rejects.toThrow('503');
  });
});
