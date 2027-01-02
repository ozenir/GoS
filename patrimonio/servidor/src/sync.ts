import { type Access, canWrite } from './spaces.ts';
import type { Db } from './db.ts';
import { fail } from './errors.ts';
import { KEEP } from './policy.ts';
import type { Vault } from './vault.ts';

const KINDS = 'accounts|cards|transactions|categories|rules|budgets|goals|investments|assets|debts|scheduled|connections|netWorthHistory|paidInvoices|profile|tutorial';
const KEY = new RegExp(`^(${KINDS})/.{1,200}$`, 's');
/** São da pessoa, não do espaço: em um espaço compartilhado o nome e a foto de um cobririam os dos outros. */
const PERSONAL = /^(profile|tutorial)\//;
const MAX_VALUE = 600_000;
const MAX_RECORDS = 300_000;
// O esquema é a versão do formato dos dados (hoje 4). Um teto impede que um aparelho grave um número absurdo e trave o espaço.
const MAX_SCHEMA = 1_000;

/** [chave, valor]; valor null = apagado. */
export type Entry = [string, unknown];
export type SyncReply = Reply & { /** O que a pessoa pode fazer no espaço compartilhado, agora. */ acesso?: Access };
type Reply =
  /** Gravado. Nada mudou no servidor desde `desde`. */
  | { situacao: 'em-dia'; epoca: string; rev: number }
  /** Nada foi gravado: o aparelho junta `registros` e envia de novo. `bases` traz como estava em `desde` o que ele tentou mudar. */
  | { situacao: 'juntar'; epoca: string; rev: number; registros: Entry[]; bases: Record<string, unknown>; autores?: Record<string, string> }
  /** O banco foi restaurado: a contagem de versões do aparelho não vale mais. */
  | { situacao: 'restaurado'; epoca: string; rev: number };

export const spaceRev = (db: Db, spaceId: number): number => Number(db.get('SELECT rev FROM espacos WHERE id = ?', spaceId)?.rev ?? 0);

interface Store { db: Db; vault: Vault }
/** Cada valor é cifrado com a chave do espaço e preso ao espaço e ao nome do registro. */
const scopeOf = (spaceId: number) => `espaco:${spaceId}`;
const labelOf = (spaceId: number, key: string) => `${spaceId}/${key}`;
const open = (vault: Vault, spaceId: number, key: string, v: unknown): unknown => JSON.parse(vault.open(scopeOf(spaceId), labelOf(spaceId, key), v as Uint8Array));

/** O servidor não junta nada: recusa quem está atrasado, e quem conhece os dados (o app) resolve. */
export function sync(store: Store, spaceId: number, b: Record<string, unknown>, now: number, shared?: Shared): SyncReply {
  return { ...run(store, spaceId, b, now, shared), ...(shared ? { acesso: shared.access } : {}) };
}
/** Quem está gravando em um espaço de mais de uma pessoa. */
export interface Shared { access: Access; author: number }
function run({ db, vault }: Store, spaceId: number, b: Record<string, unknown>, now: number, shared?: Shared): Reply {
  const since = b.desde;
  const schema = b.esquema;
  if (typeof since !== 'number' || !Number.isSafeInteger(since) || since < 0 || typeof schema !== 'number' || !Number.isSafeInteger(schema) || schema < 0 || schema > MAX_SCHEMA || !Array.isArray(b.registros)) {
    return fail(400, 'pedido', 'Pedido inválido.');
  }
  const seen = new Set<string>();
  const entries = b.registros.map((e: unknown): [string, string | null] => {
    if (!Array.isArray(e) || typeof e[0] !== 'string' || !KEY.test(e[0]) || seen.has(e[0])) return fail(400, 'pedido', 'Registro inválido.');
    seen.add(e[0]);
    const v = e[1] === null || e[1] === undefined ? null : JSON.stringify(e[1]);
    return v !== null && v.length > MAX_VALUE ? fail(413, 'tamanho', 'Um dos registros é grande demais.') : [e[0], v];
  });

  if (shared && entries.length) {
    if (!canWrite(shared.access)) fail(403, 'so-ver', 'Neste espaço você só pode ver.');
    if (entries.some(([k]) => PERSONAL.test(k))) fail(400, 'pedido', 'Registro inválido.');
  }

  return db.atomic((): Reply => {
    const epoca = db.epoch();
    const rev = spaceRev(db, spaceId);
    if (b.epoca !== epoca || since > rev) return { situacao: 'restaurado', epoca, rev };
    const known = Number(db.get('SELECT valor FROM meta WHERE chave = ?', `esquema:${spaceId}`)?.valor ?? 0);

    if (since < rev) {
      const registros = db.all(`SELECT chave, valor FROM registros WHERE espaco_id = ? AND rev > ? ${since === 0 ? 'AND valor IS NOT NULL' : ''} ORDER BY rowid`, spaceId, since)
        .map((r): Entry => [String(r.chave), r.valor === null ? null : open(vault, spaceId, String(r.chave), r.valor)]);
      const bases: Record<string, unknown> = {};
      if (since > 0) {
        for (const [k] of entries) {
          const base = db.get('SELECT valor FROM historico WHERE espaco_id = ? AND chave = ? AND rev <= ? ORDER BY rev DESC LIMIT 1', spaceId, k, since)?.valor;
          if (base) bases[k] = open(vault, spaceId, k, base);
        }
      }
      if (!shared) return { situacao: 'juntar', epoca, rev, registros, bases };
      const autores = Object.fromEntries(db.all("SELECT r.chave, c.usuario FROM registros r JOIN contas c ON c.id = r.autor_id WHERE r.espaco_id = ? AND r.rev > ? AND r.valor IS NOT NULL AND r.chave LIKE 'transactions/%'", spaceId, since)
        .map((r) => [String(r.chave), String(r.usuario)]));
      return { situacao: 'juntar', epoca, rev, registros, bases, autores };
    }

    if (!entries.length) return { situacao: 'em-dia', epoca, rev };
    // Só a gravação é barrada para um app desatualizado; a leitura acima continua, para ele não ficar preso.
    if (schema < known) return fail(426, 'atualizar', 'Outro aparelho já usa uma versão mais nova do app. Atualize este para continuar.');
    const next = rev + 1;
    for (const [k, text] of entries) {
      const v = text === null ? null : vault.seal(scopeOf(spaceId), labelOf(spaceId, k), text);
      // O autor é quem criou o registro, dito pela sessão e não pelo aparelho. Só muda se o registro foi apagado e criado de novo.
      db.run('INSERT INTO registros (espaco_id, chave, rev, valor, autor_id) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET autor_id = CASE WHEN valor IS NULL THEN excluded.autor_id ELSE autor_id END, rev = excluded.rev, valor = excluded.valor', spaceId, k, next, v, shared?.author ?? null);
      db.run('INSERT INTO historico VALUES (?, ?, ?, ?, ?)', spaceId, k, next, v, now);
    }
    if (Number(db.get('SELECT COUNT(*) AS n FROM registros WHERE espaco_id = ?', spaceId)?.n) > MAX_RECORDS) fail(413, 'tamanho', 'O limite de registros foi atingido.');
    db.run('UPDATE espacos SET rev = ? WHERE id = ?', next, spaceId);
    if (schema > known) db.run('INSERT OR REPLACE INTO meta VALUES (?, ?)', `esquema:${spaceId}`, String(schema));
    return { situacao: 'em-dia', epoca, rev: next };
  });
}

/** Tudo o que está guardado agora, para a pessoa levar embora. */
export const exportSpace = ({ db, vault }: Store, spaceId: number): Record<string, unknown> => Object.fromEntries(
  db.all('SELECT chave, valor FROM registros WHERE espaco_id = ? AND valor IS NOT NULL ORDER BY chave', spaceId).map((r) => [String(r.chave), open(vault, spaceId, String(r.chave), r.valor)]));

/** Descarta versões substituídas há mais de 90 dias. A atual fica sempre. */
export const pruneHistory = (db: Db, now: number): number => db.run(
  'DELETE FROM historico AS h WHERE EXISTS (SELECT 1 FROM historico n WHERE n.espaco_id = h.espaco_id AND n.chave = h.chave AND n.rev > h.rev AND n.quando < ?)', now - KEEP.history);
