import { AppState } from 'react-native';
import type { CreditKind, CreditRates, DateISO, MarketRates } from '../types';
import { buildCredit, buildRates, CREDIT_SERIES, creditIsOld, FOCUS_URL, parseFocus, parseSavings, parseSeries, type RateExtras, SERIES, type SeriesRows, windowStart } from '../domain/rates';
import { systemToday } from '../store/clock';
import { useFinance } from '../store/finance';

/** Taxas públicas do Banco Central. A consulta leva só o número da série e as datas: nada da pessoa sai do aparelho. */
const URL_BASE = 'https://api.bcb.gov.br/dados/serie';
const TIMEOUT = 15_000;
const RETRY = 60_000;
/** De quanto em quanto tempo conferir enquanto o app está em uso. */
const EVERY = 5 * 60 * 60_000;

const br = (d: DateISO) => d.split('-').reverse().join('/');

async function read(url: string): Promise<unknown> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  try {
    const r = await fetch(url, { signal: abort.signal });
    if (!r.ok) throw new Error(`Banco Central: ${r.status}`);
    return await r.json();
  } finally {
    clearTimeout(timer);
  }
}

const series = async (id: number, today: DateISO, min: number, max: number): Promise<SeriesRows> =>
  parseSeries(await read(`${URL_BASE}/bcdata.sgs.${id}/dados?formato=json&dataInicial=${br(windowStart(today))}&dataFinal=${br(today)}`), min, max);

async function fetchCredit(): Promise<CreditRates> {
  const kinds = Object.keys(CREDIT_SERIES) as CreditKind[];
  const rows = await Promise.all(kinds.map(async (k) => parseSeries(await read(`${URL_BASE}/bcdata.sgs.${CREDIT_SERIES[k]}/dados/ultimos/1?formato=json`), 0, 50)));
  return buildCredit(Object.fromEntries(kinds.map((k, i) => [k, rows[i]])) as Record<CreditKind, (typeof rows)[number]>);
}

/** `complete` é falso quando CDI, IPCA e Selic vieram, mas alguma das outras não: nela seguem os números de `before`. */
export async function fetchRates(today: DateISO, before: RateExtras): Promise<{ rates: MarketRates; complete: boolean }> {
  let complete = true;
  const or = <T>(p: Promise<T>, old: T): Promise<T> => p.catch(() => { complete = false; return old; });
  const [cdi, ipca, selic, savings, target, focus, credit] = await Promise.all([
    series(SERIES.cdi, today, 0, 1), series(SERIES.ipca, today, -5, 10), series(SERIES.selic, today, 0, 100),
    or(series(SERIES.savings, today, 0, 5).then(parseSavings), before.savings),
    or(series(SERIES.target, today, 0, 20).then((r) => r.at(-1)!.value / 100), before.target),
    or(read(FOCUS_URL).then(parseFocus), before.focus),
    creditIsOld(before.credit, today) ? or(fetchCredit(), before.credit) : before.credit,
  ]);
  return { rates: buildRates(cdi, ipca, selic, today, { savings, target, focus, credit }), complete };
}

let checked = 0;
let last = 0;
let again: ReturnType<typeof setTimeout> | undefined;
let failures = 0;

/** Sem internet, seguem as últimas taxas guardadas e a tela mostra a data delas. */
async function refresh(): Promise<void> {
  const now = Date.now();
  if (now - checked < EVERY || now - last < RETRY || !useFinance.persist.hasHydrated()) return;
  last = now;
  let ok = false;
  try {
    const { rates, complete } = await fetchRates(systemToday(), useFinance.getState().rates);
    if (rates.asOf >= useFinance.getState().rates.asOf) useFinance.setState({ rates: { ...rates, treasury: useFinance.getState().rates.treasury, checkedAt: new Date(now).toISOString() } });
    ok = complete;
  } catch { /* tenta de novo abaixo */ }
  if (ok) { checked = now; failures = 0; return; }
  // O serviço às vezes nega uma consulta isolada: insiste duas vezes e depois espera a próxima conferência ou o app voltar ao primeiro plano.
  clearTimeout(again);
  if (++failures <= 2) again = setTimeout(() => { void refresh(); }, RETRY + 1000);
  else failures = 0;
}

/** Confere ao abrir, quando o app volta ao primeiro plano e a cada cinco horas. O sistema não deixa conferir com o app fechado. */
export function watchRates(): () => void {
  const off = useFinance.persist.onFinishHydration(() => { void refresh(); });
  const sub = AppState.addEventListener('change', (s) => { if (s === 'active') void refresh(); });
  const timer = setInterval(() => { void refresh(); }, EVERY / 20);
  void refresh();
  return () => { off(); sub.remove(); clearInterval(timer); clearTimeout(again); };
}
