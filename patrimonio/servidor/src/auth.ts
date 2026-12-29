import { createHash, randomBytes, randomInt, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import type { Db } from './db.ts';
import { fail } from './errors.ts';

const DAY = 86_400_000;
/** Sem uso por esse tempo, o aparelho precisa entrar de novo. */
const SESSION_IDLE = 90 * DAY;
const CODE_LIFE = DAY;
const MAX_DEVICES = 30;

const sha = (s: string) => createHash('sha256').update(s).digest('hex');

// ───────────── Senha ─────────────

const COST = { N: 2 ** 16, r: 8, p: 1, maxmem: 128 * 1024 * 1024 };
let queue: Promise<unknown> = Promise.resolve();
let waiting = 0;

/** Uma senha por vez: cada conta gasta 64 MB de propósito, e uma enxurrada de tentativas não pode derrubar o PC. */
function derive(password: string, salt: Buffer): Promise<Buffer> {
  if (waiting >= 8) return fail(429, 'muitas-tentativas', 'Muitas tentativas ao mesmo tempo. Espere um pouco e tente de novo.');
  waiting++;
  const job = queue.then(() => new Promise<Buffer>((ok, no) => scrypt(password.normalize('NFKC'), salt, 32, COST, (e, k) => (e ? no(e) : ok(k)))));
  queue = job.catch(() => {}).finally(() => { waiting--; });
  return job;
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString('base64')}$${(await derive(password, salt)).toString('base64')}`;
}
async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, key] = stored.split('$');
  return timingSafeEqual(await derive(password, Buffer.from(salt, 'base64')), Buffer.from(key, 'base64'));
}
/** Conferida quando o usuário não existe, para o tempo de resposta não revelar isso. */
const DECOY = `scrypt$${randomBytes(16).toString('base64')}$${randomBytes(32).toString('base64')}`;

// ───────────── Entradas ─────────────

export function username(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(s) ? s : fail(400, 'usuario', 'O usuário precisa ter de 3 a 30 letras sem acento, números, ponto ou hífen.');
}
export function newPassword(v: unknown, user: string): string {
  if (typeof v !== 'string' || v.length < 10) return fail(400, 'senha', 'A senha precisa ter pelo menos 10 caracteres.');
  if (v.length > 200) return fail(400, 'senha', 'A senha é longa demais.');
  if (new Set(v).size < 5 || v.toLowerCase().includes(user)) return fail(400, 'senha', 'Escolha uma senha mais difícil de adivinhar.');
  return v;
}
export const deviceName = (v: unknown): string => (typeof v === 'string' && v.trim() ? v.trim().slice(0, 60) : 'Aparelho');

// ───────────── Tentativas ─────────────

const failures = new Map<string, { n: number; until: number }>();

function assertAllowed(key: string, now: number): void {
  const f = failures.get(key);
  if (f && f.until > now) {
    const min = Math.ceil((f.until - now) / 60_000);
    fail(429, 'muitas-tentativas', `Muitas tentativas erradas. Espere ${min === 1 ? '1 minuto' : `${min} minutos`} e tente de novo.`);
  }
}
/** Cinco erros livres; depois a espera dobra, de 1 a 60 minutos. */
function countFailure(key: string, now: number): void {
  if (failures.size > 5000) failures.clear();
  const n = (failures.get(key)?.n ?? 0) + 1;
  failures.set(key, { n, until: n < 5 ? 0 : now + Math.min(60, 2 ** (n - 5)) * 60_000 });
}

// ───────────── Códigos do painel ─────────────

const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // sem letras que se confundem
const cleanCode = (v: unknown) => (typeof v === 'string' ? v.toUpperCase().replace(/[^A-Z0-9]/g, '') : '');

/** Convite para criar conta (sem `accountId`) ou para trocar a senha de uma conta. */
export function createCode(db: Db, accountId: number | null, now: number): string {
  const raw = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  db.run('DELETE FROM codigos WHERE expira < ? OR conta_id IS ?', now, accountId);
  db.run('INSERT INTO codigos VALUES (?, ?, ?)', sha(raw), accountId, now + CODE_LIFE);
  return `${raw.slice(0, 5)}-${raw.slice(5)}`;
}
function findCode(db: Db, code: unknown, now: number) {
  return db.get('SELECT chave, conta_id FROM codigos WHERE chave = ? AND expira >= ?', sha(cleanCode(code)), now)
    ?? fail(403, 'codigo', 'Código inválido ou vencido. Gere outro no painel do servidor.');
}

// ───────────── Contas e sessões ─────────────

export interface Session { id: string; accountId: number; spaceId: number; user: string }

function openSession(db: Db, accountId: number, device: string, now: number): string {
  const token = randomBytes(32).toString('base64url');
  db.run('INSERT INTO sessoes VALUES (?, ?, ?, ?, ?, ?)', randomUUID(), sha(token), accountId, device, now, now);
  db.run('DELETE FROM sessoes WHERE conta_id = ? AND id NOT IN (SELECT id FROM sessoes WHERE conta_id = ? ORDER BY vista DESC, rowid DESC LIMIT ?)', accountId, accountId, MAX_DEVICES);
  return token;
}

export async function register(db: Db, b: Record<string, unknown>, now: number): Promise<{ token: string; user: string }> {
  findCode(db, b.codigo, now);
  const user = username(b.usuario);
  const hash = await hashPassword(newPassword(b.senha, user));
  return db.atomic(() => {
    // Conferido de novo: o código vale uma vez só, mesmo com dois pedidos ao mesmo tempo.
    const code = findCode(db, b.codigo, now);
    if (code.conta_id !== null) fail(403, 'codigo', 'Este código serve para trocar uma senha, não para criar conta.');
    if (db.get('SELECT 1 FROM contas WHERE usuario = ?', user)) fail(409, 'usuario', 'Este usuário já existe. Entre com a senha dele ou escolha outro nome.');
    db.run('DELETE FROM codigos WHERE chave = ?', String(code.chave));
    db.run('INSERT INTO espacos (criado) VALUES (?)', now);
    const space = Number(db.get('SELECT last_insert_rowid() AS id')?.id);
    db.run('INSERT INTO contas (usuario, senha, espaco_id, criado) VALUES (?, ?, ?, ?)', user, hash, space, now);
    return { token: openSession(db, Number(db.get('SELECT last_insert_rowid() AS id')?.id), deviceName(b.aparelho), now), user };
  });
}

/** Confere a senha contando os erros. Devolve a conta ou falha com uma mensagem que não diz qual dos dois está errado. */
async function checkLogin(db: Db, user: string, password: unknown, now: number) {
  assertAllowed(user, now);
  const row = db.get('SELECT id, senha FROM contas WHERE usuario = ?', user);
  const ok = await verifyPassword(typeof password === 'string' ? password.slice(0, 200) : '', row ? String(row.senha) : DECOY);
  if (!row || !ok) { countFailure(user, now); return fail(401, 'senha', 'Usuário ou senha incorretos.'); }
  failures.delete(user);
  return row;
}

export async function login(db: Db, b: Record<string, unknown>, now: number): Promise<{ token: string; user: string }> {
  const user = typeof b.usuario === 'string' ? b.usuario.trim().toLowerCase().slice(0, 60) : '';
  const row = await checkLogin(db, user, b.senha, now);
  return { token: openSession(db, Number(row.id), deviceName(b.aparelho), now), user };
}

export function authenticate(db: Db, header: string | undefined, now: number): Session {
  const token = /^Bearer ([\w-]{43})$/.exec(header ?? '')?.[1];
  const row = token ? db.get(
    'SELECT s.id, s.conta_id, s.vista, c.espaco_id, c.usuario FROM sessoes s JOIN contas c ON c.id = s.conta_id WHERE s.chave = ?', sha(token)) : undefined;
  if (!row || Number(row.vista) < now - SESSION_IDLE) return fail(401, 'sessao', 'Entre novamente para continuar sincronizando.');
  if (now - Number(row.vista) > 60_000) db.run('UPDATE sessoes SET vista = ? WHERE id = ?', now, String(row.id));
  return { id: String(row.id), accountId: Number(row.conta_id), spaceId: Number(row.espaco_id), user: String(row.usuario) };
}

/** Troca a senha e desconecta os outros aparelhos. */
export async function changePassword(db: Db, s: Session, b: Record<string, unknown>, now: number): Promise<void> {
  const next = newPassword(b.nova, s.user);
  await checkLogin(db, s.user, b.atual, now);
  const hash = await hashPassword(next);
  db.atomic(() => {
    db.run('UPDATE contas SET senha = ? WHERE id = ?', hash, s.accountId);
    db.run('DELETE FROM sessoes WHERE conta_id = ? AND id <> ?', s.accountId, s.id);
  });
}

/** Senha esquecida: o código sai do painel, que só abre no próprio PC. */
export async function recover(db: Db, b: Record<string, unknown>, now: number): Promise<{ token: string; user: string }> {
  const code = findCode(db, b.codigo, now);
  const account = code.conta_id === null ? undefined : db.get('SELECT id, usuario FROM contas WHERE id = ?', Number(code.conta_id));
  if (!account) return fail(403, 'codigo', 'Este código serve para criar conta, não para trocar a senha.');
  const user = String(account.usuario);
  const hash = await hashPassword(newPassword(b.senha, user));
  return db.atomic(() => {
    findCode(db, b.codigo, now);
    db.run('DELETE FROM codigos WHERE chave = ?', String(code.chave));
    db.run('UPDATE contas SET senha = ? WHERE id = ?', hash, Number(account.id));
    db.run('DELETE FROM sessoes WHERE conta_id = ?', Number(account.id));
    failures.delete(user);
    return { token: openSession(db, Number(account.id), deviceName(b.aparelho), now), user };
  });
}

/** Apaga a conta e tudo o que ela guardou no servidor. */
export async function removeAccount(db: Db, s: Session, b: Record<string, unknown>, now: number): Promise<void> {
  await checkLogin(db, s.user, b.senha, now);
  db.atomic(() => {
    db.run('DELETE FROM contas WHERE id = ?', s.accountId);
    db.run('DELETE FROM espacos WHERE id = ? AND NOT EXISTS (SELECT 1 FROM contas WHERE espaco_id = ?)', s.spaceId, s.spaceId);
  });
}

export const devices = (db: Db, accountId: number, current?: string) =>
  db.all('SELECT id, aparelho, criada, vista FROM sessoes WHERE conta_id = ? ORDER BY vista DESC', accountId)
    .map((r) => ({ id: String(r.id), nome: String(r.aparelho), criada: Number(r.criada), vista: Number(r.vista), este: r.id === current }));

/** Só para testes: zera a contagem de erros. */
export const resetFailures = (): void => failures.clear();
