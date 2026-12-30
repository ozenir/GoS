import type { Db, Row } from '../db.ts';
import type { Vault } from '../vault.ts';
import type { Category } from './entrada.ts';

/**
 * WATCHTOWER: o registro. Cada linha é assinada junto com a anterior, como na auditoria da Central: mudar ou tirar uma aparece na conferência.
 * Guarda que tipo de tentativa foi, nunca o que a pessoa escreveu.
 */
export type Layer = 'entrada' | 'saida' | 'cota' | 'isca' | 'central';
export type Action = 'recusada' | 'bloqueada' | 'limpa' | 'pausada' | 'anotada' | 'liberada';
export interface Entry {
  conta: string | null; sessao?: string | null; ip?: string | null; aparelho?: string | null;
  categoria: Category | 'revisao'; regra: string; camada: Layer; pontos: number; risco: number; acao: Action;
  /** O que a pessoa estava usando, ou o endereço falso que chamou. */ ferramenta?: string | null;
}
const FIELDS = ['id', 'quando', 'conta', 'sessao', 'ip', 'aparelho', 'categoria', 'regra', 'camada', 'pontos', 'risco', 'acao', 'ferramenta'] as const;
const LIST = FIELDS.join(', ');
const SLOTS = [...FIELDS, 'elo'].map(() => '?').join(', ');
type Value = string | number | null;
const link = (v: Vault, before: string, r: Row) => v.sign(`ia:${JSON.stringify([before, ...FIELDS.map((f) => r[f])])}`);
/** As duas pontas da sequência, assinadas: sem elas, apagar o começo ou o fim não deixaria marca. */
const end = (v: Vault, side: 'topo' | 'base', id: number, seal: string) => JSON.stringify([id, seal, v.sign(`ia:${side}:${id}:${seal}`)]);
const setEnd = (db: Db, v: Vault, side: 'topo' | 'base', id: number, seal: string) => db.run('INSERT OR REPLACE INTO meta VALUES (?, ?)', `ia:${side}`, end(v, side, id, seal));
function readEnd(db: Db, v: Vault, side: 'topo' | 'base'): { id: number; seal: string } | null | undefined {
  const raw = db.get('SELECT valor FROM meta WHERE chave = ?', `ia:${side}`)?.valor;
  if (raw === undefined) return undefined;
  try { const [id, seal] = JSON.parse(String(raw)) as [number, string]; return raw === end(v, side, id, seal) ? { id, seal } : null; } catch { return null; }
}
const insert = (db: Db, r: Row, seal: string) => db.run(`INSERT INTO ia_eventos (${LIST}, elo) VALUES (${SLOTS})`, ...FIELDS.map((f) => r[f] as Value), seal);

export function note(db: Db, v: Vault, now: number, e: Entry): number {
  const last = db.get('SELECT id, elo FROM ia_eventos ORDER BY id DESC LIMIT 1') ?? (() => { const b = readEnd(db, v, 'base'); return b ? { id: b.id, elo: b.seal } : undefined; })();
  const r: Row = {
    id: Number(last?.id ?? 0) + 1, quando: now, conta: e.conta, sessao: e.sessao?.slice(0, 8) ?? null, ip: e.ip ?? null, aparelho: e.aparelho ?? null, categoria: e.categoria, regra: e.regra, camada: e.camada,
    pontos: e.pontos, risco: e.risco, acao: e.acao, ferramenta: e.ferramenta ?? null,
  };
  const seal = link(v, String(last?.elo ?? ''), r);
  insert(db, r, seal);
  setEnd(db, v, 'topo', Number(r.id), seal);
  return Number(r.id);
}
export function verifyEvents(db: Db, v: Vault): { total: number; integra: boolean } {
  const rows = db.all(`SELECT ${LIST}, elo FROM ia_eventos ORDER BY id`);
  const [base, top] = [readEnd(db, v, 'base'), readEnd(db, v, 'topo')];
  const bad = { total: rows.length, integra: false };
  if (base === null || top === null) return bad;
  let before = base?.seal ?? '';
  let id = base?.id ?? 0;
  for (const r of rows) {
    if (Number(r.id) !== ++id || link(v, before, r) !== r.elo) return bad;
    before = String(r.elo);
  }
  return { total: rows.length, integra: top ? top.id === id && top.seal === before : id === 0 };
}
/** Descarta o que passou do prazo. O último descartado vira o novo começo, assinado. */
export function pruneEvents(db: Db, v: Vault, now: number, days: number): number {
  const last = db.get('SELECT id, elo FROM ia_eventos WHERE id < COALESCE((SELECT MIN(id) FROM ia_eventos WHERE quando >= ?), 9e15) ORDER BY id DESC LIMIT 1', now - days * 86_400_000);
  // Uma sequência adulterada fica como está: apagar o começo dela apagaria a prova.
  if (!last || !verifyEvents(db, v).integra) return 0;
  return db.atomic(() => { setEnd(db, v, 'base', Number(last.id), String(last.elo)); return db.run('DELETE FROM ia_eventos WHERE id <= ?', Number(last.id)); });
}
/** Leva os eventos para o banco restaurado, com a chave dele. Só assina de novo o que está inteiro. */
export function moveEvents(from: Db, oldVault: Vault, to: Db, newVault: Vault): void {
  const whole = verifyEvents(from, oldVault).integra;
  to.run('DELETE FROM ia_eventos');
  to.run("DELETE FROM meta WHERE chave LIKE 'ia:%'");
  for (const m of from.all("SELECT chave, valor FROM meta WHERE chave LIKE 'ia:%'")) if (!whole || (m.chave !== 'ia:base' && m.chave !== 'ia:topo')) to.run('INSERT INTO meta VALUES (?, ?)', String(m.chave), String(m.valor));
  const base = whole ? readEnd(from, oldVault, 'base') : null;
  let before = base?.seal ?? '';
  let id = base?.id ?? 0;
  if (base) setEnd(to, newVault, 'base', base.id, base.seal);
  for (const r of from.all(`SELECT ${LIST}, elo FROM ia_eventos ORDER BY id`)) {
    before = whole ? link(newVault, before, r) : String(r.elo);
    id = Number(r.id);
    insert(to, r, before);
  }
  if (whole && id) setEnd(to, newVault, 'topo', id, before);
}

const DAY = (now: number) => new Date(now - new Date(now).getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
export const dayOf = DAY;
export function count(db: Db, what: 'perguntas' | 'respostas' | 'corrigidas', now: number): void {
  db.run(`INSERT INTO ia_uso (dia, ${what}) VALUES (?, 1) ON CONFLICT DO UPDATE SET ${what} = ${what} + 1`, DAY(now));
}
