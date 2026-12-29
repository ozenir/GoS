import type { AssetClass, Cents, DateISO, Investment, MarketRates, MonthISO } from '../types';
import { ACCRUAL_CLASSES } from './categories';
import { addDays, addMonthsToMonth, dayInMonth, dayOf, diffDays, diffMonthsOfMonth, maxDate, minDate, monthEnd, monthLength, monthOf, monthRange, monthStart } from './dates';
import { ipcaYear, savingsYear } from './rates';
import { PAST_RATES } from './rates-table';
import { incomeTaxByDays, LETTER_TAX, LETTER_TAX_FROM } from './tax';

/** O que foi contratado. `pct` multiplica o índice (105% do CDI = 1,05); `spread` é ao ano, somado a ele. */
export interface Yield { index: 'cdi' | 'ipca' | 'pre' | 'poupanca'; pct: number; spread: number }

/** Entende o que a pessoa escreveria: "105% do CDI", "CDI + 2%", "IPCA + 6,2% a.a.", "13% ao ano", "1% ao mês", "Selic". */
export function parseYield(label: string | undefined, assetClass: AssetClass): Yield | null {
  if (!ACCRUAL_CLASSES.includes(assetClass)) return null;
  const savings: Yield | null = assetClass === 'poupanca' ? { index: 'poupanca', pct: 1, spread: 0 } : null;
  const s = (label ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d),(\d)/g, '$1.$2').replace(/\bmais\b/g, '+').replace(/\s+/g, ' ').trim();
  if (!s) return savings;
  if (/\big[pm]/.test(s)) return null;
  const of = (index: Yield['index'], pct: number, spread: number): Yield | null => (pct > 0 && pct <= 3 && spread >= 0 && spread <= 0.6 ? { index, pct, spread } : null);
  const n = '(\\d+(?:\\.\\d+)?)';
  const name = /\bipca\b|\binflacao\b/.exec(s)?.[0] ?? /\bcdi\b|\bdi\b|\bselic\b/.exec(s)?.[0];
  if (name) {
    const index = /ipca|inflacao/.test(name) ? 'ipca' : 'cdi'; // a Selic efetiva anda junto com o CDI
    const spread = new RegExp(`${name}\\s*\\+\\s*${n}`).exec(s) ?? new RegExp(`${n}\\s*%?\\s*(?:a\\.?a\\.?|ao ano)?\\s*\\+\\s*(?:\\d+(?:\\.\\d+)?\\s*%?\\s*(?:do|da)?\\s*)?${name}`).exec(s);
    const pct = new RegExp(`${n}\\s*%?\\s*(?:do|da|de)?\\s*${name}`).exec(s) ?? (spread ? null : new RegExp(`${name}\\D{0,4}${n}`).exec(s));
    if (index === 'ipca') return of('ipca', 1, Number(spread?.[1] ?? 0) / 100);
    return of('cdi', pct ? Number(pct[1]) / 100 : 1, Number(spread?.[1] ?? 0) / 100);
  }
  if (/poupanca/.test(s)) return { index: 'poupanca', pct: 1, spread: 0 };
  const bare = new RegExp(n).exec(s);
  if (!bare) return savings;
  const v = Number(bare[1]) / 100;
  if (/ao mes|a\.? ?m\b/.test(s)) return v <= 0.03 ? of('pre', 1, Math.pow(1 + v, 12) - 1) : null;
  // "105%", sem mais nada, só pode ser do CDI.
  return v >= 0.5 ? of('cdi', v, 0) : v > 0 ? of('pre', 1, v) : savings;
}
export const yieldOf = (i: Pick<Investment, 'rateLabel' | 'assetClass'>): Yield | null => parseYield(i.rateLabel, i.assetClass);

/** Quanto rende em um ano com as taxas de hoje. */
export function yearlyRate(y: Yield, rates: MarketRates): number {
  const base = y.index === 'cdi' ? Math.pow(1 + (Math.pow(1 + rates.cdiYear, 1 / 252) - 1) * y.pct, 252) - 1
    : y.index === 'ipca' ? ipcaYear(rates) : y.index === 'poupanca' ? savingsYear(rates) : 0;
  return (1 + base) * (1 + y.spread) - 1;
}

/** Dias úteis em [from, to). Feriados não importam: servem só para repartir uma taxa mensal já conhecida. */
function workdays(from: DateISO, to: DateISO): number {
  const days = diffDays(from, to);
  if (days <= 0) return 0;
  const first = (diffDays('2024-01-01', from) % 7 + 7) % 7; // 0 = segunda
  let n = Math.floor(days / 7) * 5;
  for (let k = 0; k < days % 7; k++) if ((first + k) % 7 < 5) n++;
  return n;
}

function monthly(rates: MarketRates, month: MonthISO): { cdi: number; ipca: number } {
  const known = rates.monthly.find((r) => r.month === month);
  if (known) return known;
  const k = diffMonthsOfMonth(PAST_RATES.from, month);
  const first = rates.monthly[0];
  if (k >= 0 && k < PAST_RATES.cdi.length && (!first || month < first.month)) return { cdi: PAST_RATES.cdi[k] / 100, ipca: PAST_RATES.ipca[k] / 100 };
  // O que ainda não foi publicado repete o último mês conhecido.
  return (month < (first?.month ?? '') ? first : rates.monthly.at(-1)) ?? { cdi: 0, ipca: 0 };
}

/** CDI de um trecho de um mês, com `pct` aplicado dia a dia, como os bancos fazem. */
function cdiPart(rates: MarketRates, month: MonthISO, from: DateISO, to: DateISO, pct: number): number {
  const grow = (total: number, n: number, k: number) => (n > 0 ? Math.pow(1 + (Math.pow(1 + total, 1 / n) - 1) * pct, k) : 1);
  const start = monthStart(month);
  if (rates.current?.month !== month) return grow(monthly(rates, month).cdi, workdays(start, addDays(monthEnd(month), 1)), workdays(from, to));
  // Mês em andamento: até `asOf` vale o publicado; depois, a taxa do dia.
  const known = addDays(rates.asOf, 1);
  return grow(rates.current.cdi, workdays(start, known), workdays(from, minDate(to, known))) * Math.pow(1 + (Math.pow(1 + rates.cdiYear, 1 / 252) - 1) * pct, workdays(maxDate(from, known), to));
}

/** Por quanto o dinheiro se multiplica de `from` até `to`. */
export function growthFactor(y: Yield, rates: MarketRates, from: DateISO, to: DateISO): number {
  if (to <= from) return 1;
  let f = Math.pow(1 + y.spread, diffDays(from, to) / 365);
  if (y.index === 'pre') return f;
  for (const month of monthRange(monthOf(from), monthOf(to))) {
    const a = maxDate(from, monthStart(month));
    const b = minDate(to, monthStart(addMonthsToMonth(month, 1)));
    if (b <= a) continue;
    if (y.index === 'cdi') f *= cdiPart(rates, month, a, b, y.pct);
    else {
      const k = diffMonthsOfMonth(PAST_RATES.from, month);
      const rate = y.index === 'ipca' ? monthly(rates, month).ipca : rates.savings[month] ?? (PAST_RATES.savings[Math.max(0, k)] ?? PAST_RATES.savings.at(-1)!) / 100;
      f *= Math.pow(1 + rate, diffDays(a, b) / monthLength(month));
    }
  }
  return f;
}
export const CDI: Yield = { index: 'cdi', pct: 1, spread: 0 };
export const IPCA: Yield = { index: 'ipca', pct: 1, spread: 0 };

/** Investimento com valor e histórico de hoje. `since`: desde quando o rendimento é conhecido; nulo se nunca foi. */
export interface LiveInvestment extends Investment { since: DateISO | null }
type Move = { date: DateISO; amount: Cents };
type History = Investment['history'];

/** Rende `amount` de `from` até `to`, mês a mês, com as entradas no dia delas. `power` ajusta a curva a um valor final conhecido. */
function accrue(y: Yield, rates: MarketRates, o: { amount: number; from: DateISO; to: DateISO; stop: DateISO; moves: readonly Move[]; kept?: History[number]; fresh: boolean; power?: number }): History {
  const out: History = [];
  let value = o.amount;
  let last = Math.round(o.amount);
  for (const month of monthRange(monthOf(o.from), monthOf(o.to))) {
    const first = month === monthOf(o.from);
    const end = minDate(o.to, monthStart(addMonthsToMonth(month, 1)));
    let at = first ? o.from : monthStart(month);
    const run = (to: DateISO) => { value *= Math.pow(growthFactor(y, rates, at, minDate(to, o.stop)), o.power ?? 1); at = to; };
    let contribution = first ? o.kept?.contribution ?? 0 : 0;
    let centDays = 0;
    if (first && o.fresh) centDays = o.amount * diffDays(at, end);
    else if (first && o.kept) centDays = o.kept.centDays ?? contribution * diffDays(monthStart(month), end) / 2;
    for (const m of o.moves) {
      const day = maxDate(m.date, o.from);
      if (monthOf(day) !== month) continue;
      if (day > at) run(day);
      value = Math.max(0, value + m.amount);
      contribution += m.amount;
      centDays += m.amount * diffDays(day, end);
    }
    if (end > at) run(end);
    const shown = Math.round(value);
    const before = first ? last - (o.kept ? o.kept.contribution + o.kept.income : 0) : last;
    out.push({ month, value: shown, contribution, income: shown - before - contribution, centDays });
    last = shown;
  }
  return out;
}

function live(inv: Investment, rates: MarketRates, today: DateISO): LiveInvestment {
  const y = yieldOf(inv);
  const flows = inv.flows ?? [];
  const startMonth = monthOf(inv.startDate);
  if (!y || inv.startDate > today) {
    // Sem taxa, o valor é o que a pessoa informou. O caminho só é conhecido depois da primeira atualização.
    const put = flows.reduce((s, f) => s + f.amount, 0);
    const [h0] = inv.history;
    const moved = inv.history.some((h, i) => (i ? h.income !== 0 || h.value !== inv.history[i - 1].value + h.contribution : startMonth >= h.month && h.value !== h.contribution));
    return { ...inv, currentValue: inv.currentValue + put, since: !moved || !h0 ? null : startMonth < h0.month ? monthStart(addMonthsToMonth(h0.month, 1)) : maxDate(inv.startDate, monthStart(h0.month)) };
  }
  const stop = inv.maturity && inv.maturity < today ? inv.maturity : today;
  const put = flows.reduce((s, f) => s + (f.cost === undefined ? f.amount : -f.cost), 0);
  const cost = inv.invested - put;
  const sorted = [...flows].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));

  // Valor igual ao aplicado só pode ser o do dia da aplicação: rende desde lá, com os aportes no mês em que entraram.
  if (!inv.valuedAt && inv.currentValue === cost && inv.history.every((h) => h.income === 0)) {
    const later = inv.history.filter((h) => h.contribution !== 0 && h.month > startMonth);
    const opening = cost - later.reduce((s, h) => s + h.contribution, 0);
    const moves = [...later.map((h) => ({ date: minDate(dayInMonth(h.month, 15), today), amount: h.contribution })), ...sorted].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const history = accrue(y, rates, { amount: opening, from: inv.startDate, to: today, stop, moves, kept: { month: startMonth, value: opening, contribution: opening, income: 0 }, fresh: true });
    return { ...inv, currentValue: history.at(-1)!.value, history, since: inv.startDate };
  }

  const lastMonth = inv.history.at(-1)?.month ?? monthOf(today);
  const anchor = minDate(today, inv.valuedAt ?? monthEnd(lastMonth));
  let kept = inv.history.filter((h) => h.month <= monthOf(anchor));
  if (kept.at(-1)?.month !== monthOf(anchor)) kept = [...kept, { month: monthOf(anchor), value: inv.currentValue, contribution: 0, income: 0 }];
  const h0 = kept[0];
  let since = maxDate(inv.startDate, monthStart(h0.month));
  let opening = false;
  if (startMonth < h0.month) {
    // Posição antiga: se o ganho informado combina com a taxa (folga para imposto e arredondamento), o caminho até ele é conhecido.
    const at = kept.length === 1 ? anchor : monthEnd(h0.month);
    const paid = cost - kept.slice(1).reduce((s, h) => s + h.contribution, 0);
    const factor = growthFactor(y, rates, inv.startDate, minDate(at, stop));
    const ratio = paid > 0 && h0.value > paid && factor > 1 ? (h0.value / paid - 1) / (factor - 1) : 0;
    if (ratio >= 0.6 && ratio <= 1.2) {
      const past = accrue(y, rates, { amount: paid, from: inv.startDate, to: at, stop, moves: [], kept: { month: startMonth, value: paid, contribution: paid, income: 0 }, fresh: true, power: Math.log(h0.value / paid) / Math.log(factor) });
      if (past.at(-1)!.month === h0.month) { kept = [...past.slice(0, -1), { ...past.at(-1)!, value: h0.value }, ...kept.slice(1)]; since = inv.startDate; }
    } else if (kept.length === 1) { opening = true; since = anchor; } else since = monthStart(addMonthsToMonth(h0.month, 1));
  }
  let base = kept.at(-1)!;
  // Aplicado neste mesmo mês: o dinheiro rende desde o dia da aplicação, não desde o dia 1º.
  if (base.month === startMonth) base = { ...base, centDays: base.contribution * diffDays(inv.startDate, minDate(today, monthStart(addMonthsToMonth(startMonth, 1)))) };
  // No mês de abertura, o que já existia entra como saldo: só conta o que rendeu depois.
  const next = accrue(y, rates, { amount: inv.currentValue, from: anchor, to: today, stop, moves: sorted, kept: opening ? undefined : { ...base, value: inv.currentValue }, fresh: opening });
  const history = [...kept.slice(0, -1), ...next];
  return { ...inv, currentValue: history.at(-1)!.value, history, since };
}

/** Fixa o dia do valor informado antes de o app saber render pela taxa, para ele crescer a partir daí. */
export function stampValues(list: Investment[], today: DateISO): Investment[] {
  const old = (i: Investment) => !i.valuedAt && !i.flows && yieldOf(i) !== null && i.history.length > 0 && !(i.currentValue === i.invested && i.history.every((h) => h.income === 0));
  return list.some(old) ? list.map((i) => (old(i) ? { ...i, valuedAt: minDate(today, monthEnd(i.history.at(-1)!.month)) } : i)) : list;
}

const ready = new WeakSet<object>();
const cache = new WeakMap<object, { rates: MarketRates; today: DateISO; list: LiveInvestment[] }>();
/** Todos os cálculos passam por aqui. O que fica guardado é só o que a pessoa informou. */
export function liveInvestments(list: readonly Investment[], rates: MarketRates, today: DateISO): readonly LiveInvestment[] {
  if (ready.has(list)) return list as readonly LiveInvestment[];
  const hit = cache.get(list);
  if (hit && hit.rates === rates && hit.today === today) return hit.list;
  // O que já foi calculado não rende de novo.
  const out = list.map((i) => { const x = ready.has(i) ? (i as LiveInvestment) : live(i, rates, today); ready.add(x); return x; });
  ready.add(out);
  cache.set(list, { rates, today, list: out });
  return out;
}

/** Imposto se resgatasse hoje: IOF nos primeiros 30 dias e IR regressivo sobre o ganho. Poupança é isenta. */
export function estimatedTax(inv: Investment, today: DateISO): { rate: number; amount: Cents } | null {
  if (inv.assetClass === 'lci_lca' && inv.startDate >= LETTER_TAX_FROM) return { rate: LETTER_TAX, amount: Math.round(Math.max(0, inv.currentValue - inv.invested) * LETTER_TAX) };
  if (inv.assetClass !== 'cdb' && inv.assetClass !== 'tesouro') return null;
  const days = Math.max(1, diffDays(inv.startDate, today));
  const gain = Math.max(0, inv.currentValue - inv.invested);
  const iof = days < 30 ? Math.floor(100 - days * 100 / 30) / 100 : 0;
  const rate = incomeTaxByDays(days);
  return { rate, amount: Math.round(gain * iof + gain * (1 - iof) * rate) };
}
