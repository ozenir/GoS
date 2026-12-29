import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';

export type Row = Record<string, SQLOutputValue>;

/** Os dados pertencem a um espaço, não a uma conta: é o que permite, depois, mais de uma pessoa no mesmo espaço. */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS espacos (id INTEGER PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 0, criado INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS contas (
  id INTEGER PRIMARY KEY, usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, senha TEXT NOT NULL,
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, criado INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY, chave TEXT NOT NULL UNIQUE, conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  aparelho TEXT NOT NULL, criada INTEGER NOT NULL, vista INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS codigos (
  chave TEXT PRIMARY KEY, conta_id INTEGER REFERENCES contas(id) ON DELETE CASCADE, expira INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS registros (
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, chave TEXT NOT NULL, rev INTEGER NOT NULL, valor TEXT,
  PRIMARY KEY (espaco_id, chave));
CREATE INDEX IF NOT EXISTS registros_rev ON registros (espaco_id, rev);
CREATE TABLE IF NOT EXISTS historico (
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, chave TEXT NOT NULL, rev INTEGER NOT NULL, valor TEXT, quando INTEGER NOT NULL,
  PRIMARY KEY (espaco_id, chave, rev)) WITHOUT ROWID;
`;

export interface Db {
  get(sql: string, ...args: (string | number | null)[]): Row | undefined;
  all(sql: string, ...args: (string | number | null)[]): Row[];
  run(sql: string, ...args: (string | number | null)[]): number;
  /** Tudo ou nada. */
  atomic<T>(f: () => T): T;
  /** Muda quando o banco é restaurado: avisa os aparelhos de que a contagem de versões recomeçou. */
  epoch(): string;
  close(): void;
}

export function openDb(file: string): Db {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // FULL: uma queda de energia não perde o que já foi confirmado a um aparelho.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');
  db.exec(SCHEMA);
  db.prepare('INSERT OR IGNORE INTO meta VALUES (?, ?)').run('epoca', randomUUID());
  const cache = new Map<string, ReturnType<DatabaseSync['prepare']>>();
  const st = (sql: string) => {
    let s = cache.get(sql);
    if (!s) cache.set(sql, s = db.prepare(sql));
    return s;
  };
  const self: Db = {
    get: (sql, ...a) => st(sql).get(...a),
    all: (sql, ...a) => st(sql).all(...a),
    run: (sql, ...a) => Number(st(sql).run(...a).changes),
    atomic(f) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const r = f();
        db.exec('COMMIT');
        return r;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    epoch: () => String(self.get('SELECT valor FROM meta WHERE chave = ?', 'epoca')?.valor),
    close: () => { cache.clear(); db.close(); },
  };
  return self;
}
