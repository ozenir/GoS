import type { Account, Category, FinanceData, Goal, Investment, ScheduledItem } from '../types';
import { isCustomId } from '../domain/categories';
import * as check from '../domain/validate';

/** Os dados viram registros independentes, `tipo/identificador`: dois aparelhos só disputam o que os dois mudaram. */
export type Records = Map<string, unknown>;
export type Entry = [key: string, value: unknown];

const LISTS = ['accounts', 'cards', 'transactions', 'categories', 'rules', 'budgets', 'goals', 'investments', 'assets', 'debts', 'scheduled', 'connections', 'netWorthHistory'] as const;
type List = (typeof LISTS)[number];
const CHECK: { [K in List]: (v: unknown) => FinanceData[K][number] } = {
  accounts: check.account, cards: check.card, transactions: check.transaction, categories: check.category, rules: check.rule, budgets: check.budget, goals: check.goal,
  investments: check.investment, assets: check.asset, debts: check.debt, scheduled: check.scheduled, connections: check.connection, netWorthHistory: check.snapshot,
};
const idOf = (kind: List, x: FinanceData[List][number]): string =>
  (kind === 'budgets' ? (x as { categoryId: string }).categoryId : kind === 'netWorthHistory' ? (x as { month: string }).month : (x as { id: string }).id);
const kindOf = (key: string) => key.slice(0, key.indexOf('/'));

/** Tema, ocultar valores e bloqueio ficam de fora: são escolhas de cada aparelho. */
export function split(d: FinanceData): Records {
  const out: Records = new Map();
  for (const kind of LISTS) for (const x of d[kind]) out.set(`${kind}/${idOf(kind, x)}`, x);
  // "Atualizando" é passageiro e só vale neste aparelho.
  for (const c of d.connections) if (c.status === 'sincronizando') out.set(`connections/${c.id}`, { ...c, status: 'ativa' });
  for (const k of d.paidInvoices) out.set(`paidInvoices/${k}`, true);
  out.set('profile/eu', d.profile);
  if (d.settings.tutorial) out.set('tutorial/eu', d.settings.tutorial);
  return out;
}

/** Remonta os dados. `into` empresta o que não é sincronizado. Registro que não passa na validação interrompe tudo. */
export function join(records: Records, into: FinanceData): FinanceData {
  const lists = Object.fromEntries(LISTS.map((k) => [k, [] as unknown[]])) as Record<List, unknown[]>;
  const paidInvoices: string[] = [];
  for (const [key, v] of records) {
    const kind = kindOf(key);
    if (kind === 'paidInvoices') paidInvoices.push(key.slice(kind.length + 1));
    else if (kind in lists) lists[kind as List].push(v);
  }
  return {
    ...check.financeData({
      schemaVersion: into.schemaVersion, demo: false, ...lists, paidInvoices,
      profile: { ...(records.get('profile/eu') as object | undefined ?? into.profile), onboarded: true },
      settings: { ...into.settings, tutorial: records.get('tutorial/eu') ?? into.settings.tutorial },
    }),
    rates: into.rates,
  };
}

// ───────────── Impressão digital ─────────────

/** JSON com chaves em ordem e sem campos ausentes: o mesmo registro dá o mesmo texto em qualquer aparelho. */
export function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map((x) => canonical(x ?? null)).join(',')}]`;
  if (typeof v === 'object' && v !== null) {
    return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)).map(([k, x]) => `${JSON.stringify(k)}:${canonical(x)}`).join(',')}}`;
  }
  return JSON.stringify(v) ?? 'null';
}

const cache = new WeakMap<object, string>();
/** 53 bits (cyrb53). Guardar só isto por registro evita manter uma segunda cópia dos dados no aparelho. */
export function hash(v: unknown): string {
  const known = typeof v === 'object' && v !== null ? cache.get(v) : undefined;
  if (known) return known;
  const s = canonical(v);
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  const h = (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  if (typeof v === 'object' && v !== null) cache.set(v, h);
  return h;
}

/** O que mudou aqui desde a última vez que este aparelho e o servidor concordaram. */
export function changes(now: Records, seen: Readonly<Record<string, string>>): Entry[] {
  const out: Entry[] = [];
  for (const [k, v] of now) if (seen[k] !== hash(v)) out.push([k, v]);
  for (const k of Object.keys(seen)) if (!now.has(k)) out.push([k, null]);
  return out;
}

export function remember(seen: Readonly<Record<string, string>>, entries: readonly Entry[]): Record<string, string> {
  const next = { ...seen };
  for (const [k, v] of entries) {
    if (v === null) delete next[k];
    else next[k] = hash(v);
  }
  return next;
}

// ───────────── Junção ─────────────

type Obj = Record<string, unknown>;
const same = (a: unknown, b: unknown) => canonical(a ?? null) === canonical(b ?? null);
/** Duas somas feitas ao mesmo tempo valem as duas. */
const add = (base: number, mine: number, theirs: number) => mine + theirs - base;

/** Os dois mudaram o mesmo registro: cada campo segue quem mexeu nele; no mesmo campo, vale o deste aparelho. */
function mergeRecord(kind: string, base: Obj, mine: Obj, theirs: Obj): Obj {
  const out: Obj = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) out[k] = same(mine[k], base[k]) ? theirs[k] : mine[k];
  const both = (k: string) => !same(mine[k], base[k]) && !same(theirs[k], base[k]) && !same(mine[k], theirs[k]);
  if (kind === 'goals' && both('saved')) out.saved = Math.max(0, add((base as unknown as Goal).saved, (mine as unknown as Goal).saved, (theirs as unknown as Goal).saved));
  if (kind === 'scheduled') for (const k of ['doneDates', 'skipDates'] as const) if (both(k)) {
    const [b, m, t] = [base, mine, theirs].map((x) => (x as unknown as ScheduledItem)[k] ?? []);
    out[k] = [...new Set([...m, ...t])].filter((d) => !b.includes(d) || (m.includes(d) && t.includes(d))).sort();
  }
  if (kind === 'investments') {
    const [b, m, t] = [base, mine, theirs] as unknown as Investment[];
    if (both('flows')) out.flows = [...new Map([...(t.flows ?? []), ...(m.flows ?? [])].map((f) => [f.id, f])).values()].filter((f) => !b.flows?.some((x) => x.id === f.id) || [m, t].every((i) => i.flows?.some((x) => x.id === f.id)));
    // Os dois informaram o valor de hoje: são duas leituras do mesmo saldo, não dois aportes. Vale a mais nova.
    if (m.valuedAt && t.valuedAt && !same(m.valuedAt, b.valuedAt) && !same(t.valuedAt, b.valuedAt)) {
      const { currentValue, valuedAt, invested, history, flows } = t.valuedAt > m.valuedAt ? t : m;
      return { ...out, currentValue, valuedAt, invested, history, flows };
    }
    // Dois aportes ao mesmo tempo: o dinheiro das duas contas saiu, então os dois precisam entrar aqui.
    for (const k of ['invested', 'currentValue'] as const) if (both(k)) out[k] = Math.max(0, add(b[k], m[k], t[k]));
    if (both('history')) {
      const at = (i: Investment, month: string) => i.history.find((h) => h.month === month);
      out.history = [...new Set([...m.history, ...t.history].map((h) => h.month))].sort().map((month) => {
        const [hb, hm, ht] = [at(b, month), at(m, month), at(t, month)];
        if (!hm || !ht) return hm ?? ht;
        const zero = hb ?? { value: 0, contribution: 0, income: 0 };
        const pick = (k: 'value' | 'contribution' | 'income') => (hm[k] === zero[k] ? ht[k] : ht[k] === zero[k] || ht[k] === hm[k] ? hm[k] : add(zero[k], hm[k], ht[k]));
        return { month, value: Math.max(0, pick('value')), contribution: pick('contribution'), income: pick('income') };
      });
    }
  }
  return out;
}

/** Junta o que chegou com o que mudou aqui. Entre apagar e editar, vale a edição: nada some sem querer. */
export function merge(local: Records, seen: Readonly<Record<string, string>>, remote: readonly Entry[], bases: Readonly<Record<string, unknown>>): Records {
  const out: Records = new Map(local);
  const mine = new Map(changes(local, seen));
  for (const [k, theirs] of remote) {
    const kind = kindOf(k);
    if (!mine.has(k)) {
      if (theirs === null) out.delete(k);
      else out.set(k, theirs);
      continue;
    }
    const ours = mine.get(k) ?? null;
    if (theirs === null) continue; // editado aqui, apagado lá
    if (ours === null) { out.set(k, theirs); continue; } // apagado aqui, editado lá
    if (kind === 'netWorthHistory') { out.set(k, theirs); continue; } // retrato calculado: quem fechou o mês primeiro
    const base = bases[k];
    if (typeof base !== 'object' || base === null || Array.isArray(ours)) continue;
    try {
      const m = mergeRecord(kind, base as Obj, ours as Obj, theirs as Obj);
      out.set(k, kind in CHECK ? CHECK[kind as List](m) : m);
    } catch {
      out.set(k, theirs); // a mistura dos campos não faz sentido: vale o registro inteiro que já está no servidor
    }
  }
  return keepCategories(keepAccounts(out, local, bases), local, bases);
}

/** Uma conta apagada em um aparelho e usada em outro volta como arquivada: movimentação sem conta não existe. */
function keepAccounts(out: Records, local: Records, bases: Readonly<Record<string, unknown>>): Records {
  for (const [k, v] of out) {
    if (kindOf(k) !== 'transactions') continue;
    const t = v as { accountId?: string; toAccountId?: string };
    for (const id of [t.accountId, t.toAccountId]) {
      const key = `accounts/${id}`;
      if (!id || out.has(key)) continue;
      const old = (local.get(key) ?? bases[key]) as Account | undefined;
      out.set(key, { ...(old ?? { id, name: 'Conta removida', institutionId: 'outra', kind: 'corrente', openingBalance: 0, source: 'manual' }), archived: true });
    }
  }
  return out;
}
/** Da mesma forma, uma categoria apagada em um aparelho e usada em outro volta: o lançamento não perde o nome que a pessoa deu. */
function keepCategories(out: Records, local: Records, bases: Readonly<Record<string, unknown>>): Records {
  for (const [k, v] of out) {
    if (!['transactions', 'budgets', 'rules', 'scheduled', 'debts'].includes(kindOf(k))) continue;
    const { categoryId, type } = v as { categoryId?: string; type?: string };
    const key = `categories/${categoryId}`;
    if (!categoryId || !isCustomId(categoryId) || out.has(key)) continue;
    const old = (local.get(key) ?? bases[key]) as Category | undefined;
    out.set(key, old ?? { id: categoryId, name: 'Categoria removida', kind: type === 'receita' || type === 'receber' ? 'receita' : 'despesa', icon: 'tag', colorSlot: 0 });
  }
  return out;
}
