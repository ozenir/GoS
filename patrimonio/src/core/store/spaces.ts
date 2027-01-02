import type { FinanceData } from '../types';
import { type Link, roll, type Shelved, type SpaceData, useFinance } from './finance';

/** O identificador de um espaço compartilhado; null é o pessoal. */
export type SpaceId = string | null;
export const spaceOf = (l: Link | null): SpaceId => l?.space?.id ?? null;

const LISTS = ['accounts', 'cards', 'paidInvoices', 'transactions', 'categories', 'rules', 'budgets', 'goals', 'investments', 'assets', 'debts', 'scheduled', 'connections', 'netWorthHistory'] as const satisfies readonly (keyof SpaceData)[];
const keep = (d: FinanceData): SpaceData => Object.fromEntries(LISTS.map((k) => [k, d[k]])) as unknown as SpaceData;

export interface Slot { data: FinanceData; link: Link }
/** Os dados de um espaço, aberto ou guardado. */
export function slot(id: SpaceId): Slot | null {
  const s = useFinance.getState();
  if (spaceOf(s.link) === id) return s.link && { data: s, link: s.link };
  const kept = s.shelf.find((x) => spaceOf(x.link) === id);
  return kept ? { data: { ...s, ...kept.data }, link: kept.link } : null;
}
/** Grava em um espaço sem abri-lo. Perfil e ajustes só mudam pelo pessoal. */
export function fill(id: SpaceId, { data, link }: Slot): void {
  const s = useFinance.getState();
  const own = id === null ? { profile: data.profile, settings: data.settings } : {};
  if (spaceOf(s.link) === id) useFinance.setState({ ...keep(data), ...own, link });
  else useFinance.setState({ ...own, shelf: [...s.shelf.filter((x) => spaceOf(x.link) !== id), { link, data: keep(data) }] });
}
/** Troca o espaço aberto. O que estava aberto fica guardado, inclusive o que ainda não foi enviado. */
export function swapTo(id: SpaceId): void {
  const s = useFinance.getState();
  const next = s.shelf.find((x) => spaceOf(x.link) === id);
  if (!s.link || !next || spaceOf(s.link) === id) return;
  const before: Shelved = { link: s.link, data: keep(s) };
  useFinance.setState({
    ...next.data, link: next.link, shelf: [...s.shelf.filter((x) => x !== next), before],
    // Uma busca que ficou no meio da troca não continua.
    connections: next.data.connections.map((c) => (c.status === 'sincronizando' ? { ...c, status: 'ativa' as const } : c)),
  });
  roll();
}
/** Tira deste aparelho a cópia de um espaço compartilhado. */
export function dropSlot(id: string): void {
  if (spaceOf(useFinance.getState().link) === id) swapTo(null);
  useFinance.setState((s) => ({ shelf: s.shelf.filter((x) => spaceOf(x.link) !== id) }));
}
export function everyLink(f: (l: Link) => Link): void {
  useFinance.setState((s) => ({ link: s.link && f(s.link), shelf: s.shelf.map((x) => ({ ...x, link: f(x.link) })) }));
}
