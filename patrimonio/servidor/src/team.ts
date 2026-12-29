import { audit } from './audit.ts';
import { assertNotLastAdmin, createInvite, removeAccount } from './accounts.ts';
import type { Row } from './db.ts';
import { fail } from './errors.ts';
import { takeOrFail } from './limits.ts';
import { barred } from './standing.ts';
import { can, isRole, outranks, type Role } from './policy.ts';
import { type Client, closeAll, type Session } from './sessions.ts';
import type { State } from './state.ts';

type Body = Record<string, unknown>;

/** Pessoas da mesma organização. Nada das finanças delas. */
export const people = (ctx: State, s: Session) => ctx.db.all(`SELECT c.id, c.uid, c.usuario, c.email, c.email_em, c.papel, c.criada, c.bloqueada,
    (SELECT MAX(vista) FROM sessoes WHERE conta_id = c.id) AS vista, (SELECT COUNT(*) FROM sessoes WHERE conta_id = c.id AND encerrada IS NULL) AS sessoes
  FROM contas c WHERE c.organizacao_id = ? ORDER BY c.usuario`, s.orgId).map((r) => ({
  id: String(r.uid), usuario: String(r.usuario), email: r.email_em === null ? null : String(r.email), papel: String(r.papel) as Role, criada: Number(r.criada),
  bloqueada: r.bloqueada !== null, central: barred(ctx.db, Number(r.id), Date.now())?.why ?? null, vista: r.vista === null ? null : Number(r.vista), sessoes: Number(r.sessoes), eu: r.uid === s.uid, posso: r.uid !== s.uid && outranks(s.role, String(r.papel) as Role),
}));

/** Só gente da mesma organização e de função que o autor pode administrar. Fora disso a resposta é igual à de alguém que não existe. */
function target(ctx: State, s: Session, id: unknown, c: Client, now: number): Row {
  const t = typeof id === 'string' ? ctx.db.get('SELECT * FROM contas WHERE uid = ? AND organizacao_id = ?', id, s.orgId) : undefined;
  if (!t) return fail(404, 'conta', 'Pessoa não encontrada.');
  if (Number(t.id) === s.accountId) return fail(409, 'propria', 'Para mudar a sua conta, use Conta e segurança.');
  if (!outranks(s.role, String(t.papel) as Role)) {
    audit(ctx.db, 'acesso.negado', now, { org: s.orgId, account: s.accountId, target: Number(t.id), session: s.id, ip: c.ip, device: c.device, ok: false, detail: 'função acima da sua' });
    return fail(403, 'permissao', 'Sua função não permite mudar esta conta.');
  }
  return t;
}
const note = (s: Session, t: Row, c: Client) => ({ org: s.orgId, account: s.accountId, target: Number(t.id), session: s.id, ip: c.ip, device: c.device });

export function invite(ctx: State, s: Session, b: Body, c: Client, now: number) {
  const role = isRole(b.papel) ? b.papel : fail(400, 'papel', 'Escolha uma função.');
  // Convidar para uma função é o mesmo que concedê-la.
  if (role !== 'usuario' && !can(s.role, 'papeis:alterar')) {
    audit(ctx.db, 'acesso.negado', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device, ok: false, detail: `convite de ${role}` });
    return fail(403, 'permissao', 'Só quem administra pode convidar para esta função.');
  }
  takeOrFail(ctx.db, `convidar:${s.accountId}`, 30, 3_600_000, now);
  const codigo = createInvite(ctx.db, s.orgId, role, now);
  audit(ctx.db, 'convite.criado', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device, detail: role });
  return { codigo };
}
export function setRole(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const role = isRole(b.papel) ? b.papel : fail(400, 'papel', 'Escolha uma função.');
  const t = target(ctx, s, b.id, c, now);
  if (t.papel === role) return;
  assertNotLastAdmin(ctx.db, Number(t.id), s.orgId);
  ctx.db.run('UPDATE contas SET papel = ? WHERE id = ?', role, Number(t.id));
  audit(ctx.db, 'papel.alterado', now, { ...note(s, t, c), detail: `${t.papel} para ${role}` });
}
export function setBlocked(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  if (typeof b.bloqueada !== 'boolean') return fail(400, 'pedido', 'Pedido inválido.');
  const t = target(ctx, s, b.id, c, now);
  if ((t.bloqueada !== null) === b.bloqueada) return;
  if (b.bloqueada) assertNotLastAdmin(ctx.db, Number(t.id), s.orgId);
  ctx.db.atomic(() => {
    ctx.db.run('UPDATE contas SET bloqueada = ? WHERE id = ?', b.bloqueada ? now : null, Number(t.id));
    ctx.db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'senha'", Number(t.id));
    if (b.bloqueada) closeAll(ctx.db, Number(t.id), 'bloqueio', now, '', { account: s.accountId, ip: c.ip });
    audit(ctx.db, b.bloqueada ? 'conta.bloqueada' : 'conta.liberada', now, note(s, t, c));
  });
}
export function disconnect(ctx: State, s: Session, b: Body, c: Client, now: number): { encerradas: number } {
  const t = target(ctx, s, b.id, c, now);
  return { encerradas: closeAll(ctx.db, Number(t.id), 'senha', now, '', { account: s.accountId, ip: c.ip }) };
}
export function removePerson(ctx: State, s: Session, b: Body, c: Client, now: number): void {
  const t = target(ctx, s, b.id, c, now);
  removeAccount(ctx, s, Number(t.id), String(t.uid), c, now);
}
