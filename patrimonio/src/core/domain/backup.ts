import type { FinanceData } from '../types';
import { SCHEMA_VERSION } from './empty';
import { fail, financeData } from './validate';

const APP = 'patrimonio';

/** Aplica ao espaço aberto e aos guardados neste aparelho. */
const eachData = (raw: object, change: (d: object) => object): object => {
  const { shelf } = raw as { shelf?: { data: object }[] };
  return { ...change(raw), ...(shelf ? { shelf: shelf.map((x) => ({ ...x, data: change(x.data) })) } : {}) };
};
/** Até a versão 3 a meta guardava as hipóteses padrão junto com as escolhidas. */
function freeGoals(d: object): object {
  const { goals } = d as { goals?: { plan?: { inflation?: number; yieldRate?: number; raise?: number } }[] };
  if (!Array.isArray(goals)) return d;
  return { ...d, goals: goals.map((g) => {
    if (!g?.plan) return g;
    const { inflation, yieldRate, raise, ...rest } = g.plan;
    return { ...g, plan: { ...rest, ...(inflation === 0.045 ? {} : { inflation }), ...(yieldRate === 0.09 ? {} : { yieldRate }), ...(raise === 0.045 ? {} : { raise }) } };
  }) };
}

/** Leva dados de versões antigas do esquema à atual. Cada versão nova acrescenta um passo aqui. */
export function migrate(raw: unknown, from: number): unknown {
  if (from > SCHEMA_VERSION) fail('Este backup foi criado por uma versão mais nova do aplicativo. Atualize o app e tente de novo.');
  if (from >= SCHEMA_VERSION || typeof raw !== 'object' || raw === null) return raw;
  // 3: categoria e datas excluídas nos compromissos, categoria nas dívidas, data do valor e aportes nos investimentos. São opcionais: só a versão muda, para quem não os conhece não os apagar ao sincronizar.
  // 4: onde guardar o dinheiro da meta, e as hipóteses que ninguém mudou passam a seguir o Banco Central.
  if (from >= 2) return { ...eachData(raw, freeGoals), schemaVersion: SCHEMA_VERSION };
  // 2: categorias criadas pela pessoa, inclusive nos espaços guardados neste aparelho.
  return { ...eachData(raw, (d) => freeGoals({ categories: [], ...d })), schemaVersion: SCHEMA_VERSION };
}

const KEYS: (keyof FinanceData)[] = [
  'schemaVersion', 'demo', 'profile', 'settings', 'accounts', 'cards', 'paidInvoices', 'transactions', 'categories', 'rules', 'budgets', 'goals', 'investments',
  'assets', 'debts', 'scheduled', 'connections', 'netWorthHistory', 'rates',
];
/** Só os dados, sem as ações do store. */
export const pickData = (s: FinanceData): FinanceData => Object.fromEntries(KEYS.map((k) => [k, s[k]])) as unknown as FinanceData;

export function serializeBackup(data: FinanceData, exportedAt: string): string {
  return JSON.stringify({ app: APP, schemaVersion: data.schemaVersion, exportedAt, data: pickData(data) }, null, 1);
}

/** Valida tudo antes de devolver: quem chama só troca os dados se nada for lançado. */
export function parseBackup(json: string): FinanceData {
  let raw: unknown;
  try { raw = JSON.parse(json); } catch { return fail('O arquivo não é um backup válido.'); }
  const o = raw as { app?: unknown; schemaVersion?: unknown; data?: unknown } | null;
  if (typeof o !== 'object' || o === null || o.app !== APP || typeof o.schemaVersion !== 'number' || typeof o.data !== 'object' || o.data === null) {
    return fail('O arquivo não é um backup deste aplicativo.');
  }
  try {
    return { ...financeData(migrate(o.data, o.schemaVersion)), schemaVersion: SCHEMA_VERSION };
  } catch (e) {
    return fail(`O backup está danificado e não foi restaurado. ${(e as Error).message}`);
  }
}
