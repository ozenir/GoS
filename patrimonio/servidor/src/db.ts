import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync, type SQLOutputValue } from 'node:sqlite';

export type Row = Record<string, SQLOutputValue>;
type Arg = string | number | null | Uint8Array;

/** Uma entrada por versão do banco. Nunca mude uma já publicada: acrescente outra. */
export const MIGRATIONS = [`
CREATE TABLE meta (chave TEXT PRIMARY KEY, valor TEXT NOT NULL);
CREATE TABLE organizacoes (id INTEGER PRIMARY KEY, uid TEXT NOT NULL UNIQUE, nome TEXT NOT NULL, criada INTEGER NOT NULL);
-- Os dados pertencem a um espaço, não a uma conta: é o que permite mais de uma pessoa no mesmo espaço.
CREATE TABLE espacos (id INTEGER PRIMARY KEY, rev INTEGER NOT NULL DEFAULT 0, criado INTEGER NOT NULL);
CREATE TABLE contas (
  id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL UNIQUE,
  organizacao_id INTEGER NOT NULL REFERENCES organizacoes(id),
  espaco_id INTEGER NOT NULL REFERENCES espacos(id),
  usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, email TEXT COLLATE NOCASE, email_em INTEGER,
  senha TEXT NOT NULL, senha_em INTEGER NOT NULL,
  papel TEXT NOT NULL CHECK (papel IN ('administrador', 'gerente', 'usuario')),
  criada INTEGER NOT NULL, bloqueada INTEGER);
CREATE UNIQUE INDEX contas_email ON contas (email) WHERE email_em IS NOT NULL;
CREATE INDEX contas_organizacao ON contas (organizacao_id);
CREATE TABLE sessoes (
  id TEXT PRIMARY KEY, conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  chave TEXT NOT NULL UNIQUE, proxima TEXT UNIQUE, proxima_em INTEGER, anterior TEXT UNIQUE, anterior_ate INTEGER,
  tipo TEXT NOT NULL CHECK (tipo IN ('web', 'app')), longa INTEGER NOT NULL, aparelho TEXT NOT NULL, ip TEXT NOT NULL,
  criada INTEGER NOT NULL, trocada INTEGER NOT NULL, vista INTEGER NOT NULL, confirmada INTEGER NOT NULL,
  encerrada INTEGER, motivo TEXT);
CREATE INDEX sessoes_conta ON sessoes (conta_id);
CREATE TABLE fichas (
  chave TEXT PRIMARY KEY, tipo TEXT NOT NULL CHECK (tipo IN ('convite', 'senha', 'email')),
  conta_id INTEGER REFERENCES contas(id) ON DELETE CASCADE, organizacao_id INTEGER REFERENCES organizacoes(id) ON DELETE CASCADE,
  papel TEXT, email TEXT, expira INTEGER NOT NULL);
CREATE TABLE limites (chave TEXT PRIMARY KEY, n INTEGER NOT NULL, ate INTEGER NOT NULL, quando INTEGER NOT NULL) WITHOUT ROWID;
CREATE TABLE auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT, quando INTEGER NOT NULL, evento TEXT NOT NULL, resultado TEXT NOT NULL,
  organizacao_id INTEGER, conta_id INTEGER, alvo_id INTEGER, sessao TEXT, ip TEXT, aparelho TEXT, detalhe TEXT);
CREATE INDEX auditoria_quando ON auditoria (quando);
CREATE INDEX auditoria_organizacao ON auditoria (organizacao_id, id);
CREATE TRIGGER auditoria_sem_edicao BEFORE UPDATE ON auditoria BEGIN SELECT RAISE(ABORT, 'a auditoria não pode ser alterada'); END;
CREATE TRIGGER auditoria_sem_exclusao BEFORE DELETE ON auditoria WHEN old.quando > unixepoch() * 1000 - 180 * 86400000
  BEGIN SELECT RAISE(ABORT, 'a auditoria recente não pode ser apagada'); END;
CREATE TABLE registros (
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, chave TEXT NOT NULL, rev INTEGER NOT NULL, valor BLOB,
  PRIMARY KEY (espaco_id, chave));
CREATE INDEX registros_rev ON registros (espaco_id, rev);
CREATE TABLE historico (
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, chave TEXT NOT NULL, rev INTEGER NOT NULL, valor BLOB, quando INTEGER NOT NULL,
  PRIMARY KEY (espaco_id, chave, rev)) WITHOUT ROWID;
`, `
-- Espaços compartilhados têm uid, nome, organização e participantes. O pessoal de cada conta continua sem nada disso.
ALTER TABLE espacos ADD COLUMN uid TEXT;
ALTER TABLE espacos ADD COLUMN nome TEXT;
ALTER TABLE espacos ADD COLUMN organizacao_id INTEGER REFERENCES organizacoes(id);
CREATE UNIQUE INDEX espacos_uid ON espacos (uid);
CREATE TABLE membros (
  espaco_id INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE, conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE,
  acesso TEXT NOT NULL CHECK (acesso IN ('dono', 'editar', 'ver')), desde INTEGER NOT NULL, PRIMARY KEY (espaco_id, conta_id)) WITHOUT ROWID;
CREATE INDEX membros_conta ON membros (conta_id);
ALTER TABLE registros ADD COLUMN autor_id INTEGER REFERENCES contas(id) ON DELETE SET NULL;
CREATE INDEX registros_autor ON registros (autor_id) WHERE autor_id IS NOT NULL;
ALTER TABLE fichas ADD COLUMN espaco_id INTEGER REFERENCES espacos(id) ON DELETE CASCADE;
ALTER TABLE fichas ADD COLUMN acesso TEXT;
`];

/** Todo valor entra por parâmetro: não há SQL montado com texto de fora. */
export interface Db {
  get(sql: string, ...args: Arg[]): Row | undefined;
  all(sql: string, ...args: Arg[]): Row[];
  run(sql: string, ...args: Arg[]): number;
  /** Tudo ou nada. */
  atomic<T>(f: () => T): T;
  /** Muda quando o banco é restaurado: avisa os aparelhos de que a contagem de versões recomeçou. */
  epoch(): string;
  close(): void;
}

export function openDb(file: string): Db {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // FULL: uma queda de energia não perde o que já foi confirmado a um aparelho. secure_delete: o que se apaga é sobrescrito.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON; PRAGMA trusted_schema = OFF;');
  const version = Number(db.prepare('PRAGMA user_version').get()?.user_version);
  if (version > MIGRATIONS.length) { db.close(); throw new Error('o banco é de uma versão mais nova do servidor'); }
  MIGRATIONS.slice(version).forEach((sql, i) => db.exec(`BEGIN IMMEDIATE; ${sql} PRAGMA user_version = ${version + i + 1}; COMMIT;`));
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
export const lastId = (db: Db): number => Number(db.get('SELECT last_insert_rowid() AS id')?.id);
