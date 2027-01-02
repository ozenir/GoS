import { randomUUID } from 'node:crypto';
import { createInvite, inviteTicket } from './accounts.ts';
import { audit } from './audit.ts';
import { type Db, lastId } from './db.ts';
import { fail } from './errors.ts';
import { takeOrFail } from './limits.ts';
import { can } from './policy.ts';
import type { Client, Session } from './sessions.ts';
import type { State } from './state.ts';

/** Um espaço compartilhado, como a Casa. O espaço pessoal de cada conta não aparece aqui e não tem participantes. */
export type Access = 'dono' | 'editar' | 'ver';
const isAccess = (v: unknown): v is Access => v === 'dono' || v === 'editar' || v === 'ver';
export const canWrite = (a: Access): boolean => a !== 'ver';

const HOUR = 3_600_000;
const MAX_SPACES = 10;
const MAX_PEOPLE = 20;
type Body = Record<string, unknown>;

/** Quem não participa recebe a mesma resposta de um espaço que não existe, seja qual for a função na organização. */
export function openShared(db: Db, s: Session, id: unknown): { spaceId: number; access: Access } {
  const r = typeof id === 'string' ? db.get('SELECT e.id, m.acesso FROM espacos e JOIN membros m ON m.espaco_id = e.id WHERE e.uid = ? AND m.conta_id = ? AND e.organizacao_id = ?', id, s.accountId, s.orgId) : undefined;
  return r ? { spaceId: Number(r.id), access: String(r.acesso) as Access } : fail(404, 'espaco', 'Você não participa deste espaço.');
}
function owned(ctx: State, s: Session, id: unknown, c: Client, now: number): number {
  const { spaceId, access } = openShared(ctx.db, s, id);
  if (access === 'dono') return spaceId;
  audit(ctx.db, 'acesso.negado', now, { ...note(s, c), ok: false, detail: 'administrar espaço' });
  return fail(403, 'permissao', 'Só quem é responsável pelo espaço pode fazer isso.');
}
const note = (s: Session, c: Client) => ({ org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device });
const owners = (db: Db, spaceId: number, except: number) => Number(db.get("SELECT COUNT(*) AS n FROM membros WHERE espaco_id = ? AND acesso = 'dono' AND conta_id <> ?", spaceId, except)?.n);
const people = (db: Db, spaceId: number) => Number(db.get('SELECT COUNT(*) AS n FROM membros WHERE espaco_id = ?', spaceId)?.n);
/** Um convite só vale enquanto quem o criou continua dono. */
const dropInvites = (db: Db, spaceId: number, accountId: number) => db.run('DELETE FROM fichas WHERE espaco_id = ? AND conta_id = ?', spaceId, accountId);

function spaceName(v: unknown): string {
  // eslint-disable-next-line no-control-regex
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return s && s.length <= 30 ? s : fail(400, 'nome', 'Dê um nome de até 30 letras ao espaço.');
}

export const mySpaces = (db: Db, accountId: number) => db.all('SELECT e.uid, e.nome, m.acesso FROM membros m JOIN espacos e ON e.id = m.espaco_id WHERE m.conta_id = ? ORDER BY m.desde, e.id', accountId)
  .map((r) => ({ id: String(r.uid), nome: String(r.nome), acesso: String(r.acesso) as Access }));

/** Com as pessoas de cada um. Do que é delas fora do espaço, nada. */
export const listSpaces = ({ db }: State, s: Session) => ({
  espacos: mySpaces(db, s.accountId).map((e) => ({
    ...e,
    pessoas: db.all('SELECT c.uid, c.usuario, m.acesso, m.desde FROM membros m JOIN contas c ON c.id = m.conta_id JOIN espacos e ON e.id = m.espaco_id WHERE e.uid = ? ORDER BY m.desde, c.usuario', e.id)
      .map((r) => ({ id: String(r.uid), usuario: String(r.usuario), acesso: String(r.acesso) as Access, desde: Number(r.desde), eu: r.uid === s.uid })),
  })),
});

export function createSpace({ db }: State, s: Session, b: Body, c: Client, now: number) {
  const nome = spaceName(b.nome);
  if (mySpaces(db, s.accountId).length >= MAX_SPACES) fail(409, 'limite', `Cada pessoa participa de até ${MAX_SPACES} espaços.`);
  takeOrFail(db, `espaco:${s.accountId}`, 20, HOUR, now);
  return db.atomic(() => {
    const id = randomUUID();
    db.run('INSERT INTO espacos (criado, uid, nome, organizacao_id) VALUES (?, ?, ?, ?)', now, id, nome, s.orgId);
    db.run("INSERT INTO membros VALUES (?, ?, 'dono', ?)", lastId(db), s.accountId, now);
    audit(db, 'espaco.criado', now, note(s, c));
    return { id, nome, acesso: 'dono' as Access };
  });
}
export function renameSpace(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const nome = spaceName(b.nome);
  ctx.db.run('UPDATE espacos SET nome = ? WHERE id = ?', nome, owned(ctx, s, b.id, c, now));
}

/** O mesmo código serve a quem já tem conta e, se quem convida pode convidar para o servidor, a quem ainda vai criar a sua. */
export function inviteToSpace(ctx: State, s: Session, b: Body, c: Client, now: number) {
  const access = b.acesso === 'editar' || b.acesso === 'ver' ? b.acesso : fail(400, 'acesso', 'Escolha o que a pessoa pode fazer.');
  const spaceId = owned(ctx, s, b.id, c, now);
  if (people(ctx.db, spaceId) >= MAX_PEOPLE) fail(409, 'limite', `Um espaço tem até ${MAX_PEOPLE} pessoas.`);
  takeOrFail(ctx.db, `convidar:${s.accountId}`, 30, HOUR, now);
  const contaNova = can(s.role, 'usuarios:convidar');
  const codigo = createInvite(ctx.db, s.orgId, contaNova ? 'usuario' : null, now, { id: spaceId, access, by: s.accountId });
  audit(ctx.db, 'espaco.convite', now, { ...note(s, c), detail: access });
  return { codigo, contaNova };
}

/** Coloca no espaço quem trouxe o código. Usado também ao criar a conta. */
export function joinWith(db: Db, ticket: { espaco_id?: unknown; acesso?: unknown }, accountId: number, now: number): void {
  const spaceId = Number(ticket.espaco_id);
  if (people(db, spaceId) >= MAX_PEOPLE) fail(409, 'limite', `Este espaço já tem ${MAX_PEOPLE} pessoas.`);
  db.run('INSERT INTO membros VALUES (?, ?, ?, ?)', spaceId, accountId, String(ticket.acesso), now);
}
export function joinSpace({ db }: State, s: Session, b: Body, c: Client, now: number) {
  takeOrFail(db, `entrar-espaco:${s.accountId}`, 20, HOUR, now);
  return db.atomic(() => {
    const t = inviteTicket(db, b.codigo, now);
    // Código de outra organização: a mesma resposta de um que não existe.
    if (!t || Number(t.organizacao_id) !== s.orgId) return fail(403, 'codigo', 'Código inválido ou vencido. Peça outro a quem convidou você.');
    if (t.espaco_id === null) return fail(409, 'codigo', 'Este código serve para criar uma conta nova. Peça um convite do espaço.');
    const e = db.get('SELECT uid, nome FROM espacos WHERE id = ?', Number(t.espaco_id))!;
    if (db.get('SELECT 1 FROM membros WHERE espaco_id = ? AND conta_id = ?', Number(t.espaco_id), s.accountId)) fail(409, 'participa', 'Você já participa deste espaço.');
    if (mySpaces(db, s.accountId).length >= MAX_SPACES) fail(409, 'limite', `Cada pessoa participa de até ${MAX_SPACES} espaços.`);
    joinWith(db, t, s.accountId, now);
    db.run('DELETE FROM fichas WHERE chave = ?', String(t.chave));
    audit(db, 'espaco.entrada', now, { ...note(s, c), detail: String(t.acesso) });
    return { id: String(e.uid), nome: String(e.nome), acesso: String(t.acesso) as Access };
  });
}

function member(db: Db, spaceId: number, id: unknown): { accountId: number; access: Access } {
  const r = typeof id === 'string' ? db.get('SELECT c.id, m.acesso FROM membros m JOIN contas c ON c.id = m.conta_id WHERE m.espaco_id = ? AND c.uid = ?', spaceId, id) : undefined;
  return r ? { accountId: Number(r.id), access: String(r.acesso) as Access } : fail(404, 'pessoa', 'Esta pessoa não participa do espaço.');
}
const keepOwner = (db: Db, spaceId: number, leaving: number) => { if (!owners(db, spaceId, leaving)) fail(409, 'dono', 'Torne outra pessoa responsável antes. O espaço não pode ficar sem ninguém para cuidar dele.'); };

export function setAccess(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const access = isAccess(b.acesso) ? b.acesso : fail(400, 'acesso', 'Escolha o que a pessoa pode fazer.');
  const spaceId = owned(ctx, s, b.id, c, now);
  const m = member(ctx.db, spaceId, b.pessoa);
  if (m.access === access) return;
  if (m.access === 'dono') keepOwner(ctx.db, spaceId, m.accountId);
  ctx.db.atomic(() => {
    ctx.db.run('UPDATE membros SET acesso = ? WHERE espaco_id = ? AND conta_id = ?', access, spaceId, m.accountId);
    if (access !== 'dono') dropInvites(ctx.db, spaceId, m.accountId);
    audit(ctx.db, 'espaco.acesso', now, { ...note(s, c), target: m.accountId === s.accountId ? null : m.accountId, detail: `${m.access} para ${access}` });
  });
}
export function removeMember(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const spaceId = owned(ctx, s, b.id, c, now);
  const m = member(ctx.db, spaceId, b.pessoa);
  if (m.accountId === s.accountId) fail(409, 'propria', 'Para deixar o espaço, use Sair do espaço.');
  ctx.db.atomic(() => {
    drop(ctx.db, spaceId, m.accountId);
    audit(ctx.db, 'espaco.removida', now, { ...note(s, c), target: m.accountId });
  });
}
function drop(db: Db, spaceId: number, accountId: number): void {
  db.run('DELETE FROM membros WHERE espaco_id = ? AND conta_id = ?', spaceId, accountId);
  dropInvites(db, spaceId, accountId);
}
/** O último a sair leva o espaço junto: dados que ninguém mais pode abrir não ficam guardados. */
export function leaveSpace({ db }: State, s: Session, b: Body, c: Client, now: number): void {
  const { spaceId, access } = openShared(db, s, b.id);
  const last = people(db, spaceId) === 1;
  if (!last && access === 'dono') keepOwner(db, spaceId, s.accountId);
  db.atomic(() => {
    if (last) eraseSpace(db, spaceId); else drop(db, spaceId, s.accountId);
    audit(db, last ? 'espaco.excluido' : 'espaco.saida', now, note(s, c));
  });
}
export function removeSpace(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const spaceId = owned(ctx, s, b.id, c, now);
  ctx.db.atomic(() => { eraseSpace(ctx.db, spaceId); audit(ctx.db, 'espaco.excluido', now, note(s, c)); });
}
/** Registros, histórico, participantes e convites vão junto. */
export function eraseSpace(db: Db, spaceId: number): void {
  db.run('DELETE FROM espacos WHERE id = ?', spaceId);
  db.run('DELETE FROM meta WHERE chave = ?', `esquema:${spaceId}`);
}

/** Antes de `accountId` sair: se só ela cuidava do espaço, passa a alguém. Devolve false quando não há mais ninguém. */
function passOn(db: Db, spaceId: number, accountId: number, now: number): boolean {
  if (owners(db, spaceId, accountId)) return true;
  const heir = db.get("SELECT m.conta_id, m.acesso, c.organizacao_id FROM membros m JOIN contas c ON c.id = m.conta_id WHERE m.espaco_id = ? AND m.conta_id <> ? ORDER BY c.bloqueada IS NULL DESC, m.acesso = 'editar' DESC, m.desde, m.conta_id LIMIT 1", spaceId, accountId);
  if (!heir) return false;
  db.run("UPDATE membros SET acesso = 'dono' WHERE espaco_id = ? AND conta_id = ?", spaceId, Number(heir.conta_id));
  audit(db, 'espaco.acesso', now, { org: Number(heir.organizacao_id), target: Number(heir.conta_id), detail: `${heir.acesso} para dono` });
  return true;
}
/** A pessoa muda de família: deixa os espaços em que há mais gente e leva os que eram só dela. */
export function depart(db: Db, accountId: number, toOrg: number, now: number): void {
  for (const r of db.all('SELECT espaco_id FROM membros WHERE conta_id = ?', accountId)) {
    const spaceId = Number(r.espaco_id);
    if (passOn(db, spaceId, accountId, now)) { drop(db, spaceId, accountId); continue; }
    db.run('UPDATE espacos SET organizacao_id = ? WHERE id = ?', toOrg, spaceId);
    dropInvites(db, spaceId, accountId);
  }
}

/** Antes de apagar uma conta: o que era só dela some, e o que é de mais gente ganha outro dono. */
export function handOver(db: Db, accountId: number, now: number): void {
  for (const r of db.all("SELECT espaco_id FROM membros WHERE conta_id = ? AND acesso = 'dono'", accountId)) {
    if (!passOn(db, Number(r.espaco_id), accountId, now)) eraseSpace(db, Number(r.espaco_id));
  }
}

/** Um backup restaurado não devolve o acesso de quem foi retirado, nem aumenta o de quem teve o acesso reduzido. */
export function keepMembership(from: Db, to: Db): void {
  for (const e of to.all('SELECT id, uid FROM espacos WHERE uid IS NOT NULL')) {
    if (!from.get('SELECT 1 FROM espacos WHERE uid = ?', String(e.uid))) continue;
    for (const m of to.all('SELECT m.conta_id, c.uid FROM membros m JOIN contas c ON c.id = m.conta_id WHERE m.espaco_id = ?', Number(e.id))) {
      const now = from.get('SELECT m.acesso FROM membros m JOIN contas c ON c.id = m.conta_id JOIN espacos e ON e.id = m.espaco_id WHERE e.uid = ? AND c.uid = ?', String(e.uid), String(m.uid));
      if (now) to.run('UPDATE membros SET acesso = ? WHERE espaco_id = ? AND conta_id = ?', String(now.acesso), Number(e.id), Number(m.conta_id));
      else to.run('DELETE FROM membros WHERE espaco_id = ? AND conta_id = ?', Number(e.id), Number(m.conta_id));
    }
    // Quem é dono hoje pode ter entrado depois do backup: aí o espaço precisa de outro.
    if (!people(to, Number(e.id))) eraseSpace(to, Number(e.id));
    else if (!owners(to, Number(e.id), 0)) {
      to.run("UPDATE membros SET acesso = 'dono' WHERE espaco_id = ? AND conta_id = (SELECT conta_id FROM membros WHERE espaco_id = ? ORDER BY acesso = 'editar' DESC, desde, conta_id LIMIT 1)", Number(e.id), Number(e.id));
    }
  }
}
