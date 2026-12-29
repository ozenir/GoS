import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hasBackupOf, listBackups, makeBackup, mirror, newRecoveryKey, prune, unpack } from './backup.ts';
import { type Db, openDb } from './db.ts';
import { fail } from './errors.ts';
import { pruneHistory } from './sync.ts';

export interface State {
  readonly db: Db;
  readonly dir: string;
  readonly version: string;
  readonly recoveryKey: string;
  log(message: string): void;
  /** Endereço público, gravado pelo instalador; vazio enquanto o túnel não existe. */
  address(): string;
  /** Segunda pasta dos backups; vazia quando não há. */
  mirrorDir(): string;
  setMirrorDir(dir: string): void;
  backupDir: string;
  lastProblem: string | null;
  backupNow(now: number, tag?: string): string;
  /** Faz o backup do dia se ainda não existir. */
  daily(now: number): void;
  restore(file: string, key: string, now: number): void;
  close(): void;
}

const LOG_LIMIT = 1_000_000;

export function openState(dir: string, version: string): State {
  mkdirSync(dir, { recursive: true });
  const at = (f: string) => join(dir, f);
  const read = (f: string) => (existsSync(at(f)) ? readFileSync(at(f), 'utf8').replace(/^\uFEFF/, '').trim() : '');
  const dbFile = at('patrimonio.db');
  if (!read('chave-de-recuperacao.txt')) writeFileSync(at('chave-de-recuperacao.txt'), `${newRecoveryKey()}\n`, { mode: 0o600 });
  let db = openDb(dbFile);

  const copyOut = () => {
    const to = state.mirrorDir();
    if (to) mirror(state.backupDir, to);
  };
  const guarded = (f: () => void) => {
    try { f(); state.lastProblem = null; } catch (e) {
      state.lastProblem = `O último backup falhou (${(e as { code?: string }).code ?? (e as Error).message}).`;
      state.log(state.lastProblem);
    }
  };
  const state: State = {
    get db() { return db; },
    dir, version, backupDir: at('backups'), lastProblem: null,
    get recoveryKey() { return read('chave-de-recuperacao.txt'); },
    log(message) {
      try {
        if (existsSync(at('servidor.log')) && statSync(at('servidor.log')).size > LOG_LIMIT) renameSync(at('servidor.log'), at('servidor.antigo.log'));
        appendFileSync(at('servidor.log'), `${new Date().toISOString()} ${message}\n`);
      } catch { /* sem espaço: o servidor continua */ }
    },
    address: () => read('endereco.txt').replace(/\.?\/*$/, ''),
    mirrorDir: () => read('segunda-pasta.txt'),
    setMirrorDir: (d) => writeFileSync(at('segunda-pasta.txt'), d),
    backupNow(now, tag) {
      const name = makeBackup(db, state.backupDir, state.recoveryKey, now, tag);
      prune(state.backupDir);
      copyOut();
      state.lastProblem = null;
      return name;
    },
    daily(now) {
      if (hasBackupOf(state.backupDir, now)) return;
      guarded(() => { state.backupNow(now); });
      const n = pruneHistory(db, now);
      if (n) state.log(`histórico: ${n} versões antigas descartadas`);
    },
    restore(file, key, now) {
      const next = at('restaurando.db');
      unpack(file, key || state.recoveryKey, next);
      makeBackup(db, state.backupDir, state.recoveryKey, now, `-antes${new Date(now).toISOString().slice(11, 19).replaceAll(':', '')}`);
      db.close();
      const old = at('substituido.db');
      try {
        for (const s of ['-wal', '-shm']) rmSync(dbFile + s, { force: true });
        renameSync(dbFile, old);
        renameSync(next, dbFile);
        db = openDb(dbFile);
        rmSync(old, { force: true });
      } catch (e) {
        // Volta ao que estava antes em vez de deixar o servidor sem banco.
        if (existsSync(old)) { rmSync(dbFile, { force: true }); renameSync(old, dbFile); }
        db = openDb(dbFile);
        throw e;
      }
      state.log('banco restaurado de um backup');
    },
    close: () => db.close(),
  };
  if (!listBackups(state.backupDir).length) mkdirSync(state.backupDir, { recursive: true });
  return state;
}

/** Só aceita o nome de um backup das pastas conhecidas: o painel nunca abre um caminho qualquer. */
export function backupPath(s: State, name: unknown): string {
  for (const d of [s.backupDir, s.mirrorDir()]) if (d && listBackups(d).some((b) => b.nome === name)) return join(d, String(name));
  return fail(404, 'backup', 'Backup não encontrado.');
}
