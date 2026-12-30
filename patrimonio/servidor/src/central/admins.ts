import { randomUUID } from 'node:crypto';
import qrcode from 'qrcode-generator';
import { clean, network, newPassword, shortCode, username } from '../accounts.ts';
import { type Db, lastId, type Row } from '../db.ts';
import { fail } from '../errors.ts';
import { DECOY, hashPassword, verifyPassword } from '../hash.ts';
import { type Guard, release, reserve, take, takeOrFail } from '../limits.ts';
import { newToken, sha } from '../sessions.ts';
import type { State } from '../state.ts';
import { countAlerts, readSubscription } from './alerts.ts';
import { CENTRAL, CENTRAL_LOCK, CENTRAL_PERMISSIONS, type CentralPermission, permissionList } from './policy.ts';
import { matchCode, newSecret, otpauth } from './totp.ts';
import { record, type TrailEntry } from './trail.ts';

export type Body = Record<string, unknown>;
/** De onde vem o pedido, e o número dele. */
export interface Origin { ip: string; device: string; request: string }
export interface Admin { sessionId: string; id: number; uid: string; user: string; total: boolean; permissions: CentralPermission[]; confirmed: number; seen: number; opened: number }

const HOUR = 3_600_000;
const from = (o: Origin): TrailEntry => ({ ip: o.ip, device: o.device, request: o.request });
const lane = (o: Origin) => ({ lane: 'central' as const, from: network(o.ip) });
const permissionsOf = (r: Row): CentralPermission[] => (r.total ? [...CENTRAL_PERMISSIONS] : permissionList(JSON.parse(String(r.permissoes))));
const LIVE = 'bloqueada IS NULL AND removida IS NULL';
export const supers = (db: Db, except = 0): number => Number(db.get(`SELECT COUNT(*) AS n FROM central_admins WHERE total = 1 AND ${LIVE} AND id <> ?`, except)?.n);

// ───────────── Entrar ─────────────

const WRONG = 'Usuário, senha ou código incorretos.';
/** Código do autenticador ou, no lugar dele, um dos códigos de recuperação. Cada um serve uma vez. */
function useCode(ctx: State, admin: Row, code: unknown, now: number): 'autenticador' | 'recuperacao' | null {
  const db = ctx.central;
  const text = typeof code === 'string' ? code.replace(/[\s-]/g, '') : '';
  if (/^\d{6}$/.test(text)) {
    const step = matchCode(ctx.vault.open('central', `totp:${admin.uid}`, admin.segredo as Uint8Array), text, Number(admin.passo), now);
    // O passo só avança: dois pedidos com o mesmo código não entram os dois.
    return step !== null && db.run('UPDATE central_admins SET passo = ? WHERE id = ? AND passo < ?', step, Number(admin.id), step) ? 'autenticador' : null;
  }
  return text.length === 12 && db.run('DELETE FROM central_codigos WHERE admin_id = ? AND chave = ?', Number(admin.id), sha(clean(text))) ? 'recuperacao' : null;
}
const guardsOf = (ctx: State, who: string, o: Origin): Guard[] => {
  const tag = ctx.vault.tag(`central:${who}`);
  return [[`central-par:${tag}:${network(o.ip)}`, CENTRAL_LOCK.pair], [`central-conta:${tag}`, CENTRAL_LOCK.account], [`central-rede:${network(o.ip)}`, CENTRAL_LOCK.ip]];
};
/** A auditoria não se apaga: quem ainda não entrou não pode enchê-la. */
const refuse = (ctx: State, event: 'entrada' | 'confirmacao', admin: Row | undefined, o: Origin, now: number, detail: string) => {
  if (take(ctx.central, `central-aviso:${network(o.ip)}`, 30, HOUR, now)) record(ctx.central, ctx.vault, event, now, { ...from(o), admin: admin ? Number(admin.id) : null, ok: false, detail });
};

/** Senha e código vão juntos, e a recusa não diz qual dos dois está errado. */
export async function signIn(ctx: State, b: Body, o: Origin, now: number): Promise<string> {
  const db = ctx.central;
  const user = typeof b.usuario === 'string' ? b.usuario.trim().toLowerCase().slice(0, 60) : '';
  const find = () => db.get(`SELECT * FROM central_admins WHERE usuario = ? AND removida IS NULL`, user);
  const admin = find();
  const guards = guardsOf(ctx, user, o);
  try { reserve(db, guards, now); } catch (e) { refuse(ctx, 'entrada', admin, o, now, 'tentativas demais'); throw e; }
  const right = await verifyPassword(typeof b.senha === 'string' && b.senha.length <= 500 ? b.senha : '', admin ? String(admin.senha) : DECOY, lane(o));
  const token = db.atomic(() => {
    const same = admin && find()?.senha === admin.senha;
    const by = admin && right && same ? useCode(ctx, admin, b.codigo, now) : null;
    if (!admin || !by) { refuse(ctx, 'entrada', admin, o, now, !admin ? 'administrador inexistente' : right ? 'código incorreto' : 'senha incorreta'); return null; }
    release(db, [guards[0][0], guards[1][0]], guards[2][0]);
    if (find()!.bloqueada !== null) { refuse(ctx, 'entrada', admin, o, now, 'administrador bloqueado'); return ''; }
    return openCentral(ctx, Number(admin.id), o, now, by === 'recuperacao' ? 'com código de recuperação' : null);
  });
  if (token === null) return fail(401, 'entrada', WRONG);
  // Só quem acertou tudo fica sabendo do bloqueio.
  return token || fail(403, 'bloqueada', 'Seu acesso está bloqueado. Fale com um Super Admin.');
}
function openCentral(ctx: State, adminId: number, o: Origin, now: number, detail: string | null): string {
  const db = ctx.central;
  const token = newToken();
  db.run('DELETE FROM central_sessoes WHERE vista < ? OR criada < ?', now - CENTRAL.idle, now - CENTRAL.absolute);
  db.run('INSERT INTO central_sessoes VALUES (?, ?, ?, ?, ?, ?, ?, ?)', randomUUID(), adminId, sha(token), o.device, o.ip, now, now, now);
  record(db, ctx.vault, 'entrada', now, { ...from(o), admin: adminId, detail });
  return token;
}
export function authenticateAdmin(ctx: State, token: string, now: number): Admin {
  const db = ctx.central;
  const r = /^[\w-]{43}$/.test(token) ? db.get('SELECT s.id AS sessao, s.criada AS aberta, s.vista, s.confirmada, a.* FROM central_sessoes s JOIN central_admins a ON a.id = s.admin_id WHERE s.chave = ?', sha(token)) : undefined;
  if (!r || r.bloqueada !== null || r.removida !== null || now - Number(r.vista) > CENTRAL.idle || now - Number(r.aberta) > CENTRAL.absolute) {
    if (r) db.run('DELETE FROM central_sessoes WHERE id = ?', String(r.sessao));
    return fail(401, 'sessao', 'Sua sessão terminou. Entre de novo.');
  }
  db.run('UPDATE central_sessoes SET vista = ? WHERE id = ?', now, String(r.sessao));
  return { sessionId: String(r.sessao), id: Number(r.id), uid: String(r.uid), user: String(r.usuario), total: !!r.total, permissions: permissionsOf(r), confirmed: Number(r.confirmada), seen: now, opened: Number(r.aberta) };
}
export const isAdminOpen = (db: Db, a: Admin): boolean => !!db.get(`SELECT 1 FROM central_sessoes s JOIN central_admins a ON a.id = s.admin_id WHERE s.id = ? AND a.${LIVE.replace('AND ', 'AND a.')}`, a.sessionId);
export const isAdminFresh = (a: Admin, now: number): boolean => now - a.confirmed <= CENTRAL.fresh;

const row = (db: Db, a: Admin) => db.get('SELECT * FROM central_admins WHERE id = ?', a.id)!;
/** Outro código do autenticador, antes de agir. */
export function confirmAdmin(ctx: State, a: Admin, b: Body, o: Origin, now: number): void {
  const db = ctx.central;
  const guards = guardsOf(ctx, a.user, o);
  reserve(db, guards, now);
  const by = useCode(ctx, row(db, a), b.codigo, now);
  if (!by) { refuse(ctx, 'confirmacao', row(db, a), o, now, 'código incorreto'); return fail(403, 'codigo', 'Código incorreto ou já usado. Espere o próximo no autenticador.'); }
  release(db, [guards[0][0], guards[1][0]], guards[2][0]);
  db.run('UPDATE central_sessoes SET confirmada = ? WHERE id = ?', now, a.sessionId);
  record(db, ctx.vault, 'confirmacao', now, { ...from(o), admin: a.id, detail: by === 'recuperacao' ? 'com código de recuperação' : null });
}

export const describeAdmin = (ctx: State, a: Admin) => ({
  id: a.uid, usuario: a.user, total: a.total, permissoes: a.permissions, codigos: Number(ctx.central.get('SELECT COUNT(*) AS n FROM central_codigos WHERE admin_id = ?', a.id)?.n),
  versao: ctx.version, inatividade: CENTRAL.idle, ate: a.opened + CENTRAL.absolute, endereco: ctx.address(),
  alertas: countAlerts(ctx, a), avisos: readSubscription(ctx, a, a.seen).email !== null,
});

function newCodes(db: Db, adminId: number): string[] {
  db.run('DELETE FROM central_codigos WHERE admin_id = ?', adminId);
  return Array.from({ length: CENTRAL.recoveryCodes }, () => {
    const c = shortCode();
    db.run('INSERT INTO central_codigos VALUES (?, ?)', adminId, sha(c.raw));
    return c.shown;
  });
}
export const renewCodes = (ctx: State, a: Admin) => ({ codigos: newCodes(ctx.central, a.id) });
export async function changeAdminPassword(ctx: State, a: Admin, b: Body, o: Origin, now: number): Promise<void> {
  const db = ctx.central;
  const next = newPassword(b.nova, [a.user]);
  const old = row(db, a);
  const guards = guardsOf(ctx, a.user, o);
  reserve(db, guards, now);
  if (!await verifyPassword(typeof b.atual === 'string' && b.atual.length <= 500 ? b.atual : '', String(old.senha), lane(o))) return fail(403, 'senha', 'A senha atual não confere.');
  release(db, [guards[0][0], guards[1][0]], guards[2][0]);
  if (b.nova === b.atual) fail(400, 'senha', 'A nova senha precisa ser diferente da atual.');
  const hash = await hashPassword(next, lane(o));
  db.atomic(() => {
    if (!isAdminOpen(db, a) || !db.run('UPDATE central_admins SET senha = ?, senha_em = ? WHERE id = ? AND senha = ?', hash, now, a.id, String(old.senha))) fail(409, 'senha', 'A senha mudou enquanto isso. Tente de novo.');
    db.run('DELETE FROM central_sessoes WHERE admin_id = ? AND id <> ?', a.id, a.sessionId);
    record(db, ctx.vault, 'admin.senha', now, { ...from(o), admin: a.id, kind: 'admin', target: a.uid });
  });
}

// ───────────── Convites: a única porta de entrada para administradores ─────────────

/** Sem `by`, veio do painel do PC. Com `target`, refaz a senha e o autenticador de quem já existe. */
export function createAdminInvite(ctx: State, now: number, i: { by?: number; total: boolean; permissions: CentralPermission[]; target?: number }): string {
  const db = ctx.central;
  const token = newToken();
  db.run('DELETE FROM central_convites WHERE expira < ? OR admin_id = ?', now, i.target ?? null);
  db.run('INSERT INTO central_convites (chave, admin_id, por, total, permissoes, expira) VALUES (?, ?, ?, ?, ?, ?)', sha(token), i.target ?? null, i.by ?? null, i.total ? 1 : 0, JSON.stringify(i.permissions), now + (i.by ? CENTRAL.invite : CENTRAL.firstInvite));
  return `/admin/#convite=${token}`;
}
/** Convite de um Super Admin vale enquanto ele for Super Admin. O primeiro, do painel, só enquanto não houver nenhum. */
function openInvite(ctx: State, code: unknown, now: number): Row {
  const db = ctx.central;
  const i = db.get('SELECT * FROM central_convites WHERE chave = ? AND expira >= ?', sha(clean(code)), now);
  const target = i && i.admin_id !== null ? db.get('SELECT * FROM central_admins WHERE id = ? AND removida IS NULL', Number(i.admin_id)) : undefined;
  const good = i && (i.admin_id === null || target) && (i.por !== null ? db.get(`SELECT 1 FROM central_admins WHERE id = ? AND total = 1 AND ${LIVE}`, Number(i.por)) : target || !supers(db));
  return good ? { ...i, usuario: target?.usuario ?? null, uid: target?.uid ?? null } : fail(403, 'convite', 'Este convite não vale mais. Peça outro.');
}
/** O segredo do autenticador só aparece aqui, para quem tem o convite, antes de a conta existir. */
export function readInvite(ctx: State, b: Body, o: Origin, now: number) {
  const db = ctx.central;
  takeOrFail(db, `central-convite:${network(o.ip)}`, 30, HOUR, now);
  const i = openInvite(ctx, b.codigo, now);
  const label = `totp:convite:${i.chave}`;
  let secret = i.segredo === null ? '' : ctx.vault.open('central', label, i.segredo as Uint8Array);
  if (!secret) {
    secret = newSecret();
    db.run('UPDATE central_convites SET segredo = ? WHERE chave = ?', ctx.vault.seal('central', label, secret), String(i.chave));
    record(db, ctx.vault, 'convite.aberto', now, { ...from(o), admin: i.admin_id === null ? null : Number(i.admin_id) });
  }
  const url = otpauth(String(i.usuario ?? 'administrador'), secret);
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  return { usuario: i.usuario, total: !!i.total, permissoes: i.total ? [...CENTRAL_PERMISSIONS] : JSON.parse(String(i.permissoes)) as string[], segredo: secret, link: url, qr: q.createDataURL(5, 0) };
}
export async function acceptInvite(ctx: State, b: Body, o: Origin, now: number): Promise<{ token: string; codigos: string[] }> {
  const db = ctx.central;
  takeOrFail(db, `central-convite:${network(o.ip)}`, 30, HOUR, now);
  const first = openInvite(ctx, b.codigo, now);
  const user = first.usuario === null ? username(b.usuario) : String(first.usuario);
  const hash = await hashPassword(newPassword(b.senha, [user]), lane(o));
  return db.atomic(() => {
    // Conferido de novo: vale uma vez só, e outro Super Admin pode ter surgido enquanto a senha era calculada.
    const i = openInvite(ctx, b.codigo, now);
    if (i.segredo === null) return fail(400, 'convite', 'Abra o convite antes.');
    const secret = ctx.vault.open('central', `totp:convite:${i.chave}`, i.segredo as Uint8Array);
    const step = typeof b.totp === 'string' ? matchCode(secret, b.totp.replace(/\s/g, ''), 0, now) : null;
    if (step === null) return fail(400, 'codigo', 'O código do autenticador não confere. Veja se o relógio do celular está no automático.');
    const uid = i.uid === null ? randomUUID() : String(i.uid);
    const sealed = ctx.vault.seal('central', `totp:${uid}`, secret);
    let id = Number(i.admin_id);
    if (i.admin_id === null) {
      if (db.get('SELECT 1 FROM central_admins WHERE usuario = ?', user)) fail(409, 'usuario', 'Escolha outro nome de usuário.');
      db.run('INSERT INTO central_admins (uid, usuario, total, permissoes, senha, senha_em, segredo, passo, criada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', uid, user, Number(i.total), String(i.permissoes), hash, now, sealed, step, now);
      id = lastId(db);
    } else {
      db.run('UPDATE central_admins SET senha = ?, senha_em = ?, segredo = ?, passo = ? WHERE id = ?', hash, now, sealed, step, id);
      // Pelo painel do PC, quem recupera o acesso também sai do bloqueio.
      if (i.por === null) db.run('UPDATE central_admins SET bloqueada = NULL WHERE id = ?', id);
      db.run('DELETE FROM central_sessoes WHERE admin_id = ?', id);
      for (const g of guardsOf(ctx, user, o).slice(0, 2)) db.run('DELETE FROM limites WHERE chave = ?', g[0]);
    }
    db.run('DELETE FROM central_convites WHERE chave = ?', String(i.chave));
    const codigos = newCodes(db, id);
    record(db, ctx.vault, i.admin_id === null ? 'admin.criado' : 'admin.recuperado', now, { ...from(o), admin: id, kind: 'admin', target: uid, detail: i.total ? 'super admin' : 'administrador' });
    if (db.get('SELECT bloqueada FROM central_admins WHERE id = ?', id)!.bloqueada !== null) return fail(403, 'bloqueada', 'Seu acesso está bloqueado. Fale com um Super Admin.');
    return { token: openCentral(ctx, id, o, now, null), codigos };
  });
}

// ───────────── Só para Super Admin ─────────────

export function listAdmins(ctx: State, now: number) {
  const db = ctx.central;
  return {
    admins: db.all('SELECT * FROM central_admins WHERE removida IS NULL ORDER BY criada, id').map((r) => ({
      id: String(r.uid), usuario: String(r.usuario), total: !!r.total, permissoes: permissionsOf(r), criada: Number(r.criada), bloqueada: r.bloqueada !== null,
      ultima: Number(db.get("SELECT MAX(quando) AS t FROM central_auditoria WHERE admin_id = ? AND evento = 'entrada' AND resultado = 'ok'", Number(r.id))?.t ?? 0) || null,
      sessoes: db.all('SELECT id, aparelho, ip, criada, vista FROM central_sessoes WHERE admin_id = ? AND vista >= ? AND criada >= ? ORDER BY vista DESC', Number(r.id), now - CENTRAL.idle, now - CENTRAL.absolute)
        .map((s) => ({ id: String(s.id), aparelho: String(s.aparelho), ip: String(s.ip), criada: Number(s.criada), vista: Number(s.vista) })),
    })),
    convites: db.all('SELECT c.total, c.expira, a.usuario FROM central_convites c LEFT JOIN central_admins a ON a.id = c.admin_id WHERE c.expira >= ? ORDER BY c.expira', now)
      .map((r) => ({ total: !!r.total, expira: Number(r.expira), para: r.usuario === null ? null : String(r.usuario) })),
  };
}
/** Ninguém muda a si mesmo por aqui, e sempre sobra um Super Admin. */
export function otherAdmin(db: Db, a: Admin, id: unknown): Row {
  const t = typeof id === 'string' ? db.get('SELECT * FROM central_admins WHERE uid = ? AND removida IS NULL', id) : undefined;
  if (!t) return fail(404, 'admin', 'Administrador não encontrado.');
  return Number(t.id) === a.id ? fail(409, 'proprio', 'Outro Super Admin precisa fazer isso por você.') : t;
}
const keepSuper = (db: Db, t: Row) => { if (t.total && !supers(db, Number(t.id))) fail(409, 'ultimo', 'A Central não pode ficar sem Super Admin.'); };
export function inviteAdmin(ctx: State, a: Admin, b: Body, now: number) {
  const total = b.total === true;
  const permissions = total ? [] : permissionList(b.permissoes);
  if (!total && !permissions.length) fail(400, 'permissoes', 'Escolha pelo menos um módulo.');
  return { caminho: createAdminInvite(ctx, now, { by: a.id, total, permissions }) };
}
export function setPermissions(ctx: State, t: Row, b: Body): string {
  const total = b.total === true;
  const permissions = total ? [] : permissionList(b.permissoes);
  if (!total) keepSuper(ctx.central, t);
  ctx.central.run('UPDATE central_admins SET total = ?, permissoes = ? WHERE id = ?', total ? 1 : 0, JSON.stringify(permissions), Number(t.id));
  if (!total) ctx.central.run('DELETE FROM central_convites WHERE por = ?', Number(t.id));
  return total ? 'super admin' : permissions.join(', ') || 'nenhuma';
}
export function setAdminBlocked(ctx: State, t: Row, blocked: boolean, now: number): void {
  if (blocked) keepSuper(ctx.central, t);
  ctx.central.run('UPDATE central_admins SET bloqueada = ? WHERE id = ?', blocked ? now : null, Number(t.id));
  if (blocked) ctx.central.run('DELETE FROM central_sessoes WHERE admin_id = ?', Number(t.id));
}
/** O nome fica reservado e o registro permanece: a auditoria continua dizendo quem fez o quê. */
export function removeAdmin(ctx: State, t: Row, now: number): void {
  const db = ctx.central;
  keepSuper(db, t);
  db.run('UPDATE central_admins SET removida = ? WHERE id = ?', now, Number(t.id));
  for (const q of ['DELETE FROM central_sessoes WHERE admin_id = ?', 'DELETE FROM central_codigos WHERE admin_id = ?', 'DELETE FROM central_convites WHERE por = ?', 'DELETE FROM central_convites WHERE admin_id = ?', 'DELETE FROM central_avisos WHERE admin_id = ?']) db.run(q, Number(t.id));
}
