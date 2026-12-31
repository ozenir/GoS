import type { Cents, GoalKind, PlanAnswers, PlanDebt, PlanGoal, PlanState, TreasuryRates, TreasuryTitle } from '../../types';
import { MAX_CENTS } from '../money';
import { DEBT_NAMES, emptyAnswers, PLAN_STEPS } from './answers';

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const one = <T extends string>(v: unknown, from: readonly T[]): T | undefined => (from.includes(v as T) ? (v as T) : undefined);
const int = (v: unknown, max: number, min = 0): number => (Number.isSafeInteger(v) ? Math.max(min, Math.min(max, v as number)) : min);
const cents = (v: unknown): Cents => int(v, MAX_CENTS);
const name = (v: unknown, max: number): string | undefined => (typeof v === 'string' && v.trim() && v.length <= max ? v.trim() : undefined);
const names = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.flatMap((x) => name(x, 60) ?? []))].slice(0, 80) : []);
const table = <T>(v: unknown, item: (x: unknown) => T | undefined): Record<string, T> =>
  Object.fromEntries(Object.entries(isObj(v) ? v : {}).slice(0, 120).flatMap(([k, x]) => { const y = item(x); return k.length <= 80 && k !== '__proto__' && y !== undefined ? [[k, y]] : []; }));
const list = <T>(v: unknown, max: number, item: (o: Obj) => T | null): T[] => (Array.isArray(v) ? v.slice(0, max).flatMap((x) => (isObj(x) ? item(x) ?? [] : [])) : []);
const drop = <T extends object>(o: T): T => { for (const k of Object.keys(o) as (keyof T)[]) if (o[k] === undefined) delete o[k]; return o; };

const GOALS: readonly GoalKind[] = ['reserva', 'imovel', 'veiculo', 'viagem', 'independencia', 'patrimonio', 'outro'];
const debt = (o: Obj): PlanDebt | null => {
  const id = name(o.id, 60);
  const kind = one(o.kind, Object.keys(DEBT_NAMES) as PlanDebt['kind'][]);
  return id && kind ? drop({
    id, kind, balance: cents(o.balance), payment: cents(o.payment), left: o.left === undefined ? undefined : int(o.left, 600), dueDay: o.dueDay === undefined ? undefined : int(o.dueDay, 31, 1),
    rate: typeof o.rate === 'number' && o.rate >= 0 && o.rate <= 1 ? o.rate : undefined, late: o.late === true ? true : undefined,
  }) : null;
};
const goal = (o: Obj): PlanGoal | null => {
  const id = name(o.id, 60);
  const p = isObj(o.place) ? o.place : null;
  const assetClass = p && one(p.assetClass, ['cdb', 'tesouro', 'lci_lca', 'poupanca'] as const);
  return id ? drop({
    id, kind: one(o.kind, GOALS) ?? 'outro', name: name(o.name, 60) ?? 'Objetivo', target: cents(o.target), saved: cents(o.saved), months: int(o.months, 600, 1),
    place: assetClass ? drop({ assetClass, rateLabel: name(p.rateLabel, 40) }) : undefined,
  }) : null;
};

/** As respostas não são dinheiro registrado: o que vier estragado volta ao vazio, sem impedir a pessoa de abrir o app. */
export function planState(v: unknown): PlanState | undefined {
  if (!isObj(v)) return undefined;
  const status = one(v.status, ['andamento', 'depois', 'pronto'] as const);
  if (!status) return undefined;
  const a = isObj(v.answers) ? v.answers : {};
  const answers: PlanAnswers = drop({
    ...emptyAnswers(),
    adults: int(a.adults, 20, 1), kids: int(a.kids, 20), pets: int(a.pets, 20),
    home: one(a.home, ['aluguel', 'financiada', 'propria', 'cedida'] as const), job: one(a.job, ['clt', 'publico', 'autonomo', 'empresario', 'aposentado', 'estudante', 'sem_renda'] as const),
    moves: names(a.moves).flatMap((x) => one(x, ['carro', 'moto', 'publico', 'app', 'bike'] as const) ?? []),
    income: cents(a.income), incomeHigh: cents(a.incomeHigh), payDay: a.payDay === undefined ? 5 : int(a.payDay, 31, 1),
    extraKind: one(a.extraKind, ['nao', 'certa', 'incerta'] as const), extra: cents(a.extra),
    bank: name(a.bank, 60), balance: cents(a.balance), saved: cents(a.saved), savedAt: one(a.savedAt, ['conta', 'poupanca', 'cdb', 'tesouro', 'especie'] as const),
    spend: table(a.spend, cents), guessed: names(a.guessed), yearly: cents(a.yearly), debts: list(a.debts, 12, debt), goals: list(a.goals, 10, goal),
    monthEnd: one(a.monthEnd, ['sobra', 'zero', 'falta', 'nao_sei'] as const), leaks: names(a.leaks), keep: names(a.keep), pace: one(a.pace, ['leve', 'equilibrado', 'firme'] as const),
    edits: table(a.edits, cents),
  });
  return drop({
    status, step: one(v.step, PLAN_STEPS) ?? PLAN_STEPS[0], answers, style: one(v.style, ['leve', 'equilibrado', 'firme'] as const),
    doneAt: typeof v.doneAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.doneAt) ? v.doneAt : undefined, refs: table(v.refs, (x) => name(x, 80)),
  });
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const title = (v: unknown): v is TreasuryTitle => {
  const t = v as TreasuryTitle | null;
  return !!t && ['selic', 'ipca', 'prefixado'].includes(t.kind) && DATE.test(t.due) && typeof t.rate === 'number' && t.rate > -0.05 && t.rate < 0.5;
};
/** Do servidor só entram datas e números no formato combinado. */
export function treasuryFrom(v: unknown): TreasuryRates | null {
  const t = (v as { tesouro?: TreasuryRates | null } | null)?.tesouro;
  if (!t || !DATE.test(t.asOf) || !Array.isArray(t.titles)) return null;
  const titles = t.titles.filter(title).slice(0, 60).map(({ kind, due, rate }) => ({ kind, due, rate }));
  return titles.length ? { asOf: t.asOf, titles } : null;
}
