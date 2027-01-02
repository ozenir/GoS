import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { constants, DatabaseSync, type SQLOutputValue } from 'node:sqlite';

export type Row = Record<string, SQLOutputValue>;
type Arg = string | number | null | Uint8Array;

/** Nem a própria Central apaga ou reescreve o que fez. */
export const CENTRAL_LOCKS = [
  `CREATE TRIGGER central_auditoria_sem_edicao BEFORE UPDATE ON central_auditoria BEGIN SELECT RAISE(ABORT, 'a auditoria não pode ser alterada'); END;`,
  `CREATE TRIGGER central_auditoria_sem_exclusao BEFORE DELETE ON central_auditoria BEGIN SELECT RAISE(ABORT, 'a auditoria não pode ser apagada'); END;`,
];

export const IA_LOCK = `CREATE TRIGGER ia_eventos_sem_edicao BEFORE UPDATE ON ia_eventos BEGIN SELECT RAISE(ABORT, 'os eventos de segurança não podem ser alterados'); END;`;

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
`, `
-- Central de Administração. Só tabelas novas: nada do que já existia muda, e desfazer é apagá-las.
CREATE TABLE acessos (conta_id INTEGER NOT NULL REFERENCES contas(id) ON DELETE CASCADE, dia TEXT NOT NULL, vista INTEGER NOT NULL, PRIMARY KEY (conta_id, dia)) WITHOUT ROWID;
CREATE INDEX acessos_dia ON acessos (dia);
INSERT INTO acessos SELECT conta_id, date(vista / 1000, 'unixepoch', 'localtime'), MAX(vista) FROM sessoes GROUP BY 1, 2;
CREATE TABLE central_situacoes (
  conta_id INTEGER PRIMARY KEY REFERENCES contas(id) ON DELETE CASCADE, situacao TEXT NOT NULL CHECK (situacao IN ('desativada', 'suspensa', 'bloqueada', 'exclusao')),
  ate INTEGER, motivo TEXT, em INTEGER NOT NULL, CHECK (ate IS NOT NULL OR situacao NOT IN ('suspensa', 'exclusao')));
CREATE TABLE central_familias (organizacao_id INTEGER PRIMARY KEY REFERENCES organizacoes(id) ON DELETE CASCADE, suspensa INTEGER, motivo TEXT, responsavel_id INTEGER REFERENCES contas(id) ON DELETE SET NULL);
CREATE TABLE central_admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL UNIQUE, usuario TEXT NOT NULL UNIQUE COLLATE NOCASE, total INTEGER NOT NULL, permissoes TEXT NOT NULL,
  senha TEXT NOT NULL, senha_em INTEGER NOT NULL, segredo BLOB NOT NULL, passo INTEGER NOT NULL, criada INTEGER NOT NULL, bloqueada INTEGER, removida INTEGER);
CREATE TABLE central_codigos (admin_id INTEGER NOT NULL REFERENCES central_admins(id) ON DELETE CASCADE, chave TEXT NOT NULL, PRIMARY KEY (admin_id, chave)) WITHOUT ROWID;
CREATE TABLE central_sessoes (
  id TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES central_admins(id) ON DELETE CASCADE, chave TEXT NOT NULL UNIQUE,
  aparelho TEXT NOT NULL, ip TEXT NOT NULL, criada INTEGER NOT NULL, vista INTEGER NOT NULL, confirmada INTEGER NOT NULL);
CREATE TABLE central_convites (
  chave TEXT PRIMARY KEY, admin_id INTEGER REFERENCES central_admins(id) ON DELETE CASCADE, por INTEGER REFERENCES central_admins(id) ON DELETE CASCADE,
  total INTEGER NOT NULL, permissoes TEXT NOT NULL, segredo BLOB, expira INTEGER NOT NULL);
CREATE TABLE central_auditoria (
  id INTEGER PRIMARY KEY, quando INTEGER NOT NULL, evento TEXT NOT NULL, resultado TEXT NOT NULL, admin_id INTEGER, alvo_tipo TEXT, alvo TEXT,
  ip TEXT, aparelho TEXT, pedido TEXT, detalhe TEXT, elo TEXT NOT NULL);
CREATE INDEX central_auditoria_alvo ON central_auditoria (alvo);
${CENTRAL_LOCKS.join('\n')}`, `
-- Alertas e saúde do servidor. Só tabelas novas.
CREATE TABLE central_avisos (
  admin_id INTEGER PRIMARY KEY REFERENCES central_admins(id) ON DELETE CASCADE, email TEXT, graves INTEGER NOT NULL DEFAULT 0, novo TEXT, codigo TEXT, expira INTEGER);
-- 'pontual' é um fato que alguém precisa ler; sem isso, é uma condição que se resolve sozinha.
CREATE TABLE central_alertas (
  id INTEGER PRIMARY KEY AUTOINCREMENT, chave TEXT NOT NULL, modulo TEXT NOT NULL CHECK (modulo IN ('sistema', 'seguranca', 'admins')), nivel TEXT NOT NULL CHECK (nivel IN ('grave', 'aviso')),
  pontual INTEGER NOT NULL, titulo TEXT NOT NULL, texto TEXT NOT NULL, alvo TEXT, admin_id INTEGER, aberto INTEGER NOT NULL, resolvido INTEGER, por INTEGER, enviado INTEGER, encerrado INTEGER);
CREATE UNIQUE INDEX central_alertas_abertos ON central_alertas (chave) WHERE resolvido IS NULL;
CREATE TABLE central_saude (
  quando INTEGER PRIMARY KEY, cpu REAL, memoria INTEGER NOT NULL, memoria_total INTEGER NOT NULL, processo INTEGER NOT NULL, disco INTEGER NOT NULL, disco_total INTEGER NOT NULL, banco INTEGER NOT NULL,
  pedidos INTEGER NOT NULL, erros INTEGER NOT NULL, demora INTEGER, endereco INTEGER);
`, `
-- Segurança do Patrick. 'conta' é o identificador público, sem ligação: o evento continua depois que a conta é apagada. O texto da pergunta nunca entra aqui.
CREATE TABLE ia_eventos (
  id INTEGER PRIMARY KEY, quando INTEGER NOT NULL, conta TEXT, sessao TEXT, ip TEXT, aparelho TEXT, categoria TEXT NOT NULL, regra TEXT NOT NULL, camada TEXT NOT NULL,
  pontos INTEGER NOT NULL, risco INTEGER NOT NULL, acao TEXT NOT NULL, ferramenta TEXT, elo TEXT NOT NULL);
CREATE INDEX ia_eventos_conta ON ia_eventos (conta, id);
CREATE INDEX ia_eventos_quando ON ia_eventos (quando);
${IA_LOCK}
-- Só contagens por dia, sem dizer de quem.
CREATE TABLE ia_uso (dia TEXT PRIMARY KEY, perguntas INTEGER NOT NULL DEFAULT 0, respostas INTEGER NOT NULL DEFAULT 0, corrigidas INTEGER NOT NULL DEFAULT 0);
`];
/** Desfaz a versão de mesmo número. As duas primeiras são o próprio banco do app. */
const UNDO: Record<number, string> = {
  3: ['acessos', 'central_situacoes', 'central_familias', 'central_codigos', 'central_sessoes', 'central_convites', 'central_admins', 'central_auditoria'].map((t) => `DROP TABLE ${t};`).join(' ')
    + " DELETE FROM meta WHERE chave LIKE 'central:%';",
  4: "DROP TABLE central_avisos; DROP TABLE central_alertas; DROP TABLE central_saude; DELETE FROM meta WHERE chave = 'central:alertas';",
  5: "DROP TABLE ia_eventos; DROP TABLE ia_uso; DELETE FROM meta WHERE chave LIKE 'ia:%'; DELETE FROM limites WHERE chave LIKE 'ia-%';",
};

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

/** A versão gravada no arquivo, sem mexer nele. */
export function versionOf(file: string): number {
  const db = new DatabaseSync(file, { readOnly: true });
  try { return Number(db.prepare('PRAGMA user_version').get()?.user_version); } finally { db.close(); }
}
/** Volta uma versão, com o servidor parado. Quem chama faz o backup antes. */
export function undoLast(file: string): number {
  const v = versionOf(file);
  if (!UNDO[v]) throw new Error(`a versão ${v} do banco não tem volta`);
  const db = new DatabaseSync(file);
  try { db.exec(`BEGIN IMMEDIATE; ${UNDO[v]} PRAGMA user_version = ${v - 1}; COMMIT;`); } finally { db.close(); }
  return v - 1;
}

/** As finanças. A conexão da Central não as lê, não as conta e não as muda: é o SQLite que recusa, não o nosso cuidado. */
const FINANCES = new Set(['registros', 'historico']);
const { SQLITE_DENY, SQLITE_OK, SQLITE_READ, SQLITE_ATTACH, SQLITE_DROP_TABLE, SQLITE_DROP_TRIGGER, SQLITE_ALTER_TABLE } = constants;
const FORBIDDEN = new Set([SQLITE_ATTACH, SQLITE_DROP_TABLE, SQLITE_DROP_TRIGGER, SQLITE_ALTER_TABLE]);
const fence = (action: number, table: string | null, column: string | null): number =>
  (FINANCES.has(table ?? '') || FORBIDDEN.has(action) || (action === SQLITE_READ && table === 'contas' && column === 'senha') ? SQLITE_DENY : SQLITE_OK);

export function openDb(file: string, mode: 'normal' | 'sem-migrar' | 'central' = 'normal'): Db {
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  // FULL: uma queda de energia não perde o que já foi confirmado a um aparelho. secure_delete: o que se apaga é sobrescrito.
  db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = FULL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA secure_delete = ON; PRAGMA trusted_schema = OFF;');
  const version = Number(db.prepare('PRAGMA user_version').get()?.user_version);
  if (version > MIGRATIONS.length) { db.close(); throw new Error('o banco é de uma versão mais nova do servidor'); }
  if (mode === 'normal') MIGRATIONS.slice(version).forEach((sql, i) => db.exec(`BEGIN IMMEDIATE; ${sql} PRAGMA user_version = ${version + i + 1}; COMMIT;`));
  db.prepare('INSERT OR IGNORE INTO meta VALUES (?, ?)').run('epoca', randomUUID());
  if (mode === 'central') db.setAuthorizer(fence);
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
