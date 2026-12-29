import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { eraseAccount } from './accounts.ts';
import { audit, pruneAudit } from './audit.ts';
import { eraseDue } from './central/actions.ts';
import { keepCentral } from './central/carry.ts';
import { record } from './central/trail.ts';
import { hasBackupOf, listBackups, makeBackup, mirror, newRecoveryKey, prune, unpack } from './backup.ts';
import { type Db, MIGRATIONS, openDb, versionOf } from './db.ts';
import { fail } from './errors.ts';
import { pruneLimits } from './limits.ts';
import { type Mail, openMail } from './mail.ts';
import { pruneSessions } from './sessions.ts';
import { keepMembership } from './spaces.ts';
import { pruneHistory } from './sync.ts';
import { pruneSeen } from './standing.ts';
import { loadVault, openVault, readMaster, type Vault, writeMaster } from './vault.ts';
import { type Site, openSite } from './web.ts';

export interface State {
  readonly db: Db;
  /** O mesmo banco, por uma conexão que não alcança as finanças nem as senhas do app. A Central só usa esta. */
  readonly central: Db;
  readonly vault: Vault;
  readonly mail: Mail;
  /** O app, servido no mesmo endereço da API. Null quando o pacote veio sem ele. */
  readonly site: Site | null;
  readonly dir: string;
  readonly version: string;
  readonly recoveryKey: string;
  /** Abre o painel. Fica no atalho de quem instalou. */
  readonly panelKey: string;
  log(message: string): void;
  /** Endereço público, gravado pelo instalador; vazio enquanto o túnel não existe. */
  address(): string;
  /** Endereço da Central na rede privada, também gravado pelo instalador. Vazio: só neste PC. */
  centralAddress(): string;
  /** Segunda pasta dos backups; vazia quando não há. */
  mirrorDir(): string;
  setMirrorDir(dir: string): void;
  backupDir: string;
  lastProblem: string | null;
  backupNow(now: number, tag?: string): string;
  /** Anota uma conta excluída, para um backup restaurado não trazê-la de volta. */
  rememberErased(uid: string): void;
  /** Faz o backup do dia, se ainda não existir, e descarta o que passou do prazo de guarda. */
  daily(now: number): void;
  restore(file: string, key: string, now: number): void;
  close(): void;
}

const LOG_LIMIT = 1_000_000;

export function openState(dir: string, version: string, siteDir = ''): State {
  mkdirSync(dir, { recursive: true });
  const at = (f: string) => join(dir, f);
  const read = (f: string) => (existsSync(at(f)) ? readFileSync(at(f), 'utf8').replace(/^\uFEFF/, '').trim() : '');
  const dbFile = at('patrimonio.db');
  if (!read('chave-de-recuperacao.txt')) writeFileSync(at('chave-de-recuperacao.txt'), `${newRecoveryKey()}\n`, { mode: 0o600 });
  if (!read('painel.txt')) writeFileSync(at('painel.txt'), `${randomBytes(24).toString('base64url')}\n`, { mode: 0o600 });
  const masterFile = at('chave-mestra.txt');
  let vault = loadVault(masterFile);
  const version0 = existsSync(dbFile) ? versionOf(dbFile) : MIGRATIONS.length;
  if (version0 > 0 && version0 < MIGRATIONS.length) {
    // Antes de mudar o banco, uma cópia conferida. Sem ela, o servidor não abre e nada é mudado.
    const old = openDb(dbFile, 'sem-migrar');
    try { makeBackup(old, vault, at('backups'), read('chave-de-recuperacao.txt'), Date.now(), `-versao${version0}`); } finally { old.close(); }
  }
  let db = openDb(dbFile);
  let central = openDb(dbFile, 'central');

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
    get central() { return central; },
    get vault() { return vault; },
    mail: openMail(() => db, () => vault, (m) => state.log(m)),
    site: siteDir ? openSite(siteDir) : null,
    dir, version, backupDir: at('backups'), lastProblem: null,
    get panelKey() { return read('painel.txt'); },
    get recoveryKey() { return read('chave-de-recuperacao.txt'); },
    log(message) {
      try {
        if (existsSync(at('servidor.log')) && statSync(at('servidor.log')).size > LOG_LIMIT) renameSync(at('servidor.log'), at('servidor.antigo.log'));
        appendFileSync(at('servidor.log'), `${new Date().toISOString()} ${message}\n`);
      } catch { /* sem espaço: o servidor continua */ }
    },
    address: () => read('endereco.txt').replace(/\.?\/*$/, ''),
    centralAddress: () => read('endereco-central.txt').replace(/\.?\/*$/, ''),
    mirrorDir: () => read('segunda-pasta.txt'),
    setMirrorDir: (d) => writeFileSync(at('segunda-pasta.txt'), d),
    backupNow(now, tag) {
      const name = makeBackup(db, vault, state.backupDir, state.recoveryKey, now, tag);
      prune(state.backupDir);
      copyOut();
      state.lastProblem = null;
      return name;
    },
    daily(now) {
      pruneSessions(db, now);
      pruneLimits(db, now);
      db.run('DELETE FROM fichas WHERE expira < ?', now);
      db.run('DELETE FROM central_convites WHERE expira < ?', now);
      eraseDue(state, now);
      if (hasBackupOf(state.backupDir, now)) return;
      guarded(() => { state.backupNow(now); });
      const n = [pruneHistory(db, now), pruneAudit(db, now)];
      pruneSeen(db, now);
      if (n[0] || n[1]) state.log(`retenção: ${n[0]} versões antigas e ${n[1]} registros de auditoria descartados`);
    },
    rememberErased: (uid) => appendFileSync(at('exclusoes.txt'), `${uid}\n`, { mode: 0o600 }),
    restore(file, key, now) {
      const next = at('restaurando.db');
      const master = unpack(file, key || state.recoveryKey, next);
      const oldMaster = readMaster(masterFile);
      try {
        makeBackup(db, vault, state.backupDir, state.recoveryKey, now, `-antes${new Date(now).toISOString().slice(11, 19).replaceAll(':', '')}`);
        carryOver(db, next, read('exclusoes.txt').split(/\s+/).filter(Boolean), vault, openVault(master), now);
      } catch (e) { rmSync(next, { force: true }); throw e; }
      central.close();
      db.close();
      const old = at('substituido.db');
      try {
        for (const s of ['-wal', '-shm']) rmSync(dbFile + s, { force: true });
        renameSync(dbFile, old);
        renameSync(next, dbFile);
        writeMaster(masterFile, master);
        vault = loadVault(masterFile);
        db = openDb(dbFile);
        central = openDb(dbFile, 'central');
        rmSync(old, { force: true });
      } catch (e) {
        // Volta ao que estava antes em vez de deixar o servidor sem banco.
        if (existsSync(old)) { rmSync(dbFile, { force: true }); renameSync(old, dbFile); }
        writeMaster(masterFile, oldMaster);
        vault = loadVault(masterFile);
        db = openDb(dbFile);
        central = openDb(dbFile, 'central');
        throw e;
      }
      audit(db, 'backup.restaurado', now);
      record(central, vault, 'backup.restaurado', now, { detail: 'pelo painel do PC' });
      state.log('banco restaurado de um backup');
    },
    close: () => { central.close(); db.close(); },
  };
  if (!listBackups(state.backupDir).length) mkdirSync(state.backupDir, { recursive: true });
  return state;
}

/** O que não pode voltar no tempo: a auditoria mais nova que o backup, as exclusões de conta e o que a Central decidiu. */
function carryOver(from: Db, file: string, erased: string[], oldVault: Vault, newVault: Vault, now: number): void {
  const to = openDb(file);
  try {
    to.atomic(() => {
      const last = Number(to.get('SELECT MAX(quando) AS t FROM auditoria')?.t ?? 0);
      const columns = ['quando', 'evento', 'resultado', 'organizacao_id', 'conta_id', 'alvo_id', 'sessao', 'ip', 'aparelho', 'detalhe'];
      for (const r of from.all(`SELECT ${columns.join(', ')} FROM auditoria WHERE quando > ? ORDER BY id`, last)) {
        to.run(`INSERT INTO auditoria (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, ...columns.map((c) => r[c] as string | number | null));
      }
      for (const uid of erased) eraseAccount(to, uid);
      keepCentral(from, oldVault, to, newVault, now);
      keepMembership(from, to);
    });
    to.run('PRAGMA wal_checkpoint(TRUNCATE)');
  } finally { to.close(); }
  for (const s of ['-wal', '-shm']) rmSync(file + s, { force: true });
}

/** Só aceita o nome de um backup das pastas conhecidas: o painel nunca abre um caminho qualquer. */
export function backupPath(s: State, name: unknown): string {
  for (const d of [s.backupDir, s.mirrorDir()]) if (d && listBackups(d).some((b) => b.nome === name)) return join(d, String(name));
  return fail(404, 'backup', 'Backup não encontrado.');
}
