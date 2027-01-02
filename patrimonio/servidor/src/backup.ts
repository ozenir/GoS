import { createCipheriv, createDecipheriv, hkdfSync, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Db } from './db.ts';
import { fail } from './errors.ts';
import type { Vault } from './vault.ts';

/** Arquivo: MAGIC + sal (16) + iv (12) + etiqueta (16) + banco compactado e cifrado com AES-256-GCM. */
const MAGIC = Buffer.from('PATB1\n');
/** A chave-mestra viaja dentro do backup, que é cifrado inteiro: sem ela os dados não abririam em outro PC. */
const MASTER = 'chave-mestra';
const NAME = /^patrimonio-(\d{4}-\d{2}-\d{2})(-\w+)?\.backup$/;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** 160 bits, em grupos fáceis de copiar. Sem ela nenhum backup abre. */
export const newRecoveryKey = (): string => Array.from({ length: 8 }, () => Array.from({ length: 4 }, () => ALPHABET[randomInt(32)]).join('')).join('-');
const derive = (key: string, salt: Buffer) => Buffer.from(hkdfSync('sha256', key.toUpperCase().replace(/[^A-Z0-9]/g, ''), salt, 'patrimonio-backup', 32));

export function encrypt(data: Buffer, key: string): Buffer {
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', derive(key, salt), iv);
  const body = Buffer.concat([c.update(gzipSync(data)), c.final()]);
  return Buffer.concat([MAGIC, salt, iv, c.getAuthTag(), body]);
}
export function decrypt(file: Buffer, key: string): Buffer {
  if (!file.subarray(0, 6).equals(MAGIC) || file.length < 51) return fail(400, 'backup', 'Este arquivo não é um backup do servidor.');
  try {
    const d = createDecipheriv('aes-256-gcm', derive(key, file.subarray(6, 22)), file.subarray(22, 34));
    d.setAuthTag(file.subarray(34, 50));
    return gunzipSync(Buffer.concat([d.update(file.subarray(50)), d.final()]));
  } catch {
    return fail(400, 'backup', 'Não foi possível abrir o backup. Confira a chave de recuperação.');
  }
}

/** O dia no relógio deste PC. */
export const day = (now: number): string => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function listBackups(dir: string): { nome: string; dia: string; bytes: number; quando: number }[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) => NAME.test(f)).map((nome) => {
    const s = statSync(join(dir, nome));
    return { nome, dia: NAME.exec(nome)![1], bytes: s.size, quando: s.mtimeMs };
  }).sort((a, b) => b.nome.localeCompare(a.nome));
}

/** Ficam os 30 dias mais recentes e o último de cada um dos 12 meses mais recentes. Os marcados (antes de restaurar) contam como o dia deles. */
export function expired(names: readonly string[]): string[] {
  const days = [...new Set(names.map((n) => NAME.exec(n)?.[1]).filter((d): d is string => !!d))].sort().reverse();
  const keep = new Set(days.slice(0, 30));
  const months = new Map<string, string>();
  for (const d of days) if (!months.has(d.slice(0, 7))) months.set(d.slice(0, 7), d);
  [...months.values()].slice(0, 12).forEach((d) => keep.add(d));
  return names.filter((n) => { const d = NAME.exec(n)?.[1]; return d !== undefined && !keep.has(d); });
}

function assertHealthy(file: string): void {
  const db = new DatabaseSync(file, { readOnly: true });
  try {
    if (db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' || !db.prepare("SELECT 1 FROM meta WHERE chave = 'epoca'").get()) fail(400, 'backup', 'O backup está danificado.');
  } finally { db.close(); }
}

const edit = (file: string, f: (db: DatabaseSync) => void): void => { const db = new DatabaseSync(file); try { f(db); } finally { db.close(); } };
const withTemp = <T>(dir: string, f: (file: string) => T): T => {
  const tmp = join(dir, `.${randomUUID()}.tmp`);
  try { return f(tmp); } finally { rmSync(tmp, { force: true }); }
};

/** Cópia do banco em uso, cifrada, conferida (reabre e testa) e só então com o nome definitivo. */
export function makeBackup(db: Db, vault: Vault, dir: string, key: string, now: number, tag = ''): string {
  mkdirSync(dir, { recursive: true });
  const name = `patrimonio-${day(now)}${tag}.backup`;
  withTemp(dir, (raw) => withTemp(dir, (sealed) => {
    db.run('VACUUM INTO ?', raw);
    edit(raw, (copy) => copy.prepare('INSERT INTO meta VALUES (?, ?)').run(MASTER, vault.master.toString('base64')));
    writeFileSync(sealed, encrypt(readFileSync(raw), key));
    writeFileSync(raw, decrypt(readFileSync(sealed), key));
    assertHealthy(raw);
    renameSync(sealed, join(dir, name));
  }));
  return name;
}

/** Repete na segunda pasta (nuvem ou outro disco) o que há na primeira. */
export function mirror(from: string, to: string): void {
  mkdirSync(to, { recursive: true });
  const names = listBackups(from).map((b) => b.nome);
  for (const n of names) {
    const target = join(to, n);
    if (existsSync(target) && statSync(target).mtimeMs >= statSync(join(from, n)).mtimeMs) continue;
    copyFileSync(join(from, n), `${target}.parcial`);
    renameSync(`${target}.parcial`, target);
  }
  for (const n of expired(listBackups(to).map((b) => b.nome))) rmSync(join(to, n));
}

/**
 * Refaz os backups da pasta com outra chave de recuperação, para a antiga deixar de abri-los. Pode parar no meio e
 * recomeçar: o que já está com a chave nova fica como está. `outros` são os de outro PC, que nenhuma das duas abre.
 */
export function rekey(dir: string, old: string, next: string): { refeitos: number; outros: number } {
  const opens = (data: Buffer, key: string) => { try { return decrypt(data, key); } catch { return null; } };
  let refeitos = 0, outros = 0;
  for (const { nome } of listBackups(dir)) {
    const file = join(dir, nome);
    const data = readFileSync(file);
    if (opens(data, next)) { refeitos++; continue; }
    const raw = opens(data, old);
    if (!raw) { outros++; continue; }
    const { atimeMs, mtimeMs } = statSync(file);
    const part = `${file}.parcial`;
    writeFileSync(part, encrypt(raw, next));
    if (!opens(readFileSync(part), next)?.equals(raw)) { rmSync(part, { force: true }); fail(500, 'backup', 'Um backup não pôde ser refeito com a chave nova.'); }
    // A data continua sendo a do backup, não a da troca.
    utimesSync(part, atimeMs / 1000, mtimeMs / 1000);
    renameSync(part, file);
    refeitos++;
  }
  return { refeitos, outros };
}

export const prune = (dir: string): void => { for (const n of expired(listBackups(dir).map((b) => b.nome))) rmSync(join(dir, n)); };
export const hasBackupOf = (dir: string, now: number): boolean => listBackups(dir).some((b) => b.nome === `patrimonio-${day(now)}.backup`);

/** Deixa pronto, em `target`, o banco do backup: nova época, ninguém conectado e nenhum código valendo. Devolve a chave-mestra dele. */
export function unpack(file: string, key: string, target: string): Buffer {
  if (basename(file).startsWith('.') || !existsSync(file)) fail(404, 'backup', 'Backup não encontrado.');
  writeFileSync(target, decrypt(readFileSync(file), key), { mode: 0o600 });
  try {
    assertHealthy(target);
    let master = Buffer.alloc(0);
    edit(target, (db) => {
      master = Buffer.from(String(db.prepare('SELECT valor FROM meta WHERE chave = ?').get(MASTER)?.valor ?? ''), 'base64');
      if (master.length !== 32) fail(400, 'backup', 'O backup está incompleto.');
      db.prepare("UPDATE meta SET valor = ? WHERE chave = 'epoca'").run(randomUUID());
      db.prepare('DELETE FROM meta WHERE chave = ?').run(MASTER);
      db.exec('DELETE FROM sessoes; DELETE FROM fichas; VACUUM;');
    });
    return master;
  } catch (e) {
    rmSync(target, { force: true });
    throw e;
  }
}
