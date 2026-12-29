import { AppState } from 'react-native';
import type { DateISO, MarketRates } from '../types';
import { buildRates, parseSeries, SERIES, type SeriesRows, windowStart } from '../domain/rates';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';

/** Taxas públicas do Banco Central. A consulta leva só o número da série e as datas: nada da pessoa sai do aparelho. */
const URL_BASE = 'https://api.bcb.gov.br/dados/serie';
const TIMEOUT = 15_000;
const RETRY = 60_000;

const br = (d: DateISO) => d.split('-').reverse().join('/');

async function series(id: number, today: DateISO, min: number, max: number): Promise<SeriesRows> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const r = await fetch(`${URL_BASE}/bcdata.sgs.${id}/dados?formato=json&dataInicial=${br(windowStart(today))}&dataFinal=${br(today)}`, { signal: abort.signal });
    if (!r.ok) throw new Error(`Banco Central: ${r.status}`);
    return parseSeries(await r.json(), min, max);
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchRates(today: DateISO): Promise<MarketRates> {
  const [cdi, ipca, selic] = await Promise.all([series(SERIES.cdi, today, 0, 1), series(SERIES.ipca, today, -5, 10), series(SERIES.selic, today, 0, 100)]);
  return buildRates(cdi, ipca, selic, today);
}

let done: DateISO | null = null;
let last = 0;
let again: ReturnType<typeof setTimeout> | undefined;
let failures = 0;

/** Uma consulta por dia enquanto o app segue aberto. Sem internet, seguem as últimas taxas guardadas e a tela mostra a data delas. */
async function refresh(): Promise<void> {
  const today = systemToday();
  if (done === today || Date.now() - last < RETRY || !useFinance.persist.hasHydrated()) return;
  last = Date.now();
  try {
    const rates = await fetchRates(today);
    done = today;
    failures = 0;
    if (rates.asOf >= useFinance.getState().rates.asOf) useFinance.setState({ rates });
  } catch {
    // O serviço às vezes nega uma consulta isolada: insiste duas vezes e depois só quando o app voltar ao primeiro plano.
    clearTimeout(again);
    if (++failures <= 2) again = setTimeout(() => { void refresh(); }, RETRY + 1000);
  }
}

/** Busca ao abrir e quando o app volta ao primeiro plano. */
export function watchRates(): () => void {
  const off = useFinance.persist.onFinishHydration(() => { void refresh(); });
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refresh(); });
  void refresh();
  return () => { off(); sub.remove(); clearTimeout(again); };
}
