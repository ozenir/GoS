import { randomUUID } from 'node:crypto';
import { assertNotLastAdmin, canMail, createInvite, eraseAccount, notify, sendReset } from '../accounts.ts';
import { audit, type AuditEvent } from '../audit.ts';
import { type Db, lastId, type Row } from '../db.ts';
import { fail } from '../errors.ts';
import { take } from '../limits.ts';
import { isRole } from '../policy.ts';
import { closeAll, closeSession } from '../sessions.ts';
import { depart } from '../spaces.ts';
import type { State } from '../state.ts';
import type { Body } from './admins.ts';
import { CENTRAL } from './policy.ts';
import { responsible } from './people.ts';
import { record } from './trail.ts';

/** O que cada ação devolve para a auditoria da Central, além do que vai para a tela. */
export interface Done { kind: 'usuario' | 'familia' | 'admin' | null; target: string | null; detail?: string | null; out?: unknown }

/** Encerrada pela Central: sem conta e sem endereço, para não mostrar à família de onde a Central trabalha. */
const BY = { account: null, ip: null };
const words = (v: unknown, max: number, what: string): string => {
  // eslint-disable-next-line no-control-regex
  const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim() : '';
  return s && s.length <= max ? s : fail(400, 'texto', `Escreva ${what}, com até ${max} letras.`);
};
const reason = (v: unknown) => words(v, 200, 'o motivo');
const account = (db: Db, id: unknown): Row =>
  (typeof id === 'string' ? db.get('SELECT id, uid, usuario, email, email_em, papel, bloqueada, organizacao_id FROM contas WHERE uid = ?', id) : undefined) ?? fail(404, 'conta', 'Usuário não encontrado.');
const familyOf = (db: Db, id: unknown): Row => (typeof id === 'string' ? db.get('SELECT * FROM organizacoes WHERE uid = ?', id) : undefined) ?? fail(404, 'familia', 'Família não encontrada.');
/** Aparece também na atividade da família, sem dizer quem é o administrador da Central. */
const tell = (db: Db, event: AuditEvent, a: Row, now: number, detail: string, org = Number(a.organizacao_id)) => audit(db, event, now, { org, target: Number(a.id), detail: `pela Central: ${detail}` });
const when = (t: number) => new Date(t).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const ASK = 'Se tiver dúvidas, fale com quem administra o Patrimônio.';

// ───────────── Usuários ─────────────

export function setStanding(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const a = account(db, b.id);
  const id = Number(a.id);
  const to = b.para;
  if (to === 'ativa') {
    const before = db.get('SELECT situacao FROM central_situacoes WHERE conta_id = ?', id)?.situacao;
    if (!before && a.bloqueada === null) return fail(409, 'situacao', 'Esta conta já está liberada.');
    db.run('DELETE FROM central_situacoes WHERE conta_id = ?', id);
    db.run('UPDATE contas SET bloqueada = NULL WHERE id = ?', id);
    tell(db, 'conta.liberada', a, now, 'conta ativa');
    notify(ctx, id, 'Sua conta foi liberada', ['Você já pode entrar de novo no app.']);
    return { kind: 'usuario', target: String(a.uid), detail: `ativa, antes ${before === 'exclusao' ? 'em exclusão' : before ?? 'bloqueada pela família'}` };
  }
  if (to !== 'desativada' && to !== 'suspensa' && to !== 'bloqueada') return fail(400, 'situacao', 'Escolha a nova situação.');
  const why = reason(b.motivo);
  const until = to === 'suspensa' ? Number(b.ate) : null;
  if (until !== null && !(Number.isSafeInteger(until) && until > now + 60_000 && until <= now + CENTRAL.maxSuspension)) return fail(400, 'ate', 'Escolha uma data de retorno, em até um ano.');
  stop(db, id, to, until, why, now);
  tell(db, 'conta.bloqueada', a, now, to);
  notify(ctx, id, { desativada: 'Sua conta foi desativada', suspensa: 'Sua conta foi suspensa', bloqueada: 'Sua conta foi bloqueada' }[to], [`Os aparelhos foram desconectados${until ? ` e o acesso volta em ${when(until)}` : ''}. Seus dados continuam guardados.`, ASK]);
  return { kind: 'usuario', target: String(a.uid), detail: `${to}${until ? ` até ${when(until)}` : ''}: ${why}` };
}
function stop(db: Db, id: number, state: string, until: number | null, why: string, now: number): void {
  db.run('INSERT OR REPLACE INTO central_situacoes VALUES (?, ?, ?, ?, ?)', id, state, until, why, now);
  // Um código de senha pedido antes não serve de porta dos fundos.
  db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'senha'", id);
  closeAll(db, id, 'bloqueio', now, '', BY);
}
/** Marca agora e apaga depois do prazo. Até lá, voltar para "ativa" desfaz tudo. */
export function scheduleErasure(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const a = account(db, b.id);
  if (b.confirmar !== a.usuario) fail(400, 'confirmar', 'Digite o nome de usuário para confirmar.');
  assertNotLastAdmin(db, Number(a.id), Number(a.organizacao_id));
  const until = now + CENTRAL.regret;
  const why = reason(b.motivo);
  stop(db, Number(a.id), 'exclusao', until, why, now);
  tell(db, 'conta.bloqueada', a, now, 'exclusão marcada');
  notify(ctx, Number(a.id), 'Sua conta será excluída', [`A conta e os dados dela serão apagados em ${when(until)}. Até lá, dá para desistir.`, ASK]);
  return { kind: 'usuario', target: String(a.uid), detail: `para ${when(until)}: ${why}` };
}
export function setUserRole(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const a = account(db, b.id);
  const role = isRole(b.papel) ? b.papel : fail(400, 'papel', 'Escolha uma função.');
  if (a.papel === role) fail(409, 'papel', 'A pessoa já tem esta função.');
  assertNotLastAdmin(db, Number(a.id), Number(a.organizacao_id));
  db.run('UPDATE contas SET papel = ? WHERE id = ?', role, Number(a.id));
  if (role !== 'administrador') db.run('UPDATE central_familias SET responsavel_id = NULL WHERE responsavel_id = ?', Number(a.id));
  tell(db, 'papel.alterado', a, now, `${a.papel} para ${role}`);
  return { kind: 'usuario', target: String(a.uid), detail: `${a.papel} para ${role}` };
}
export function endUserSessions(ctx: State, b: Body, now: number): Done {
  const a = account(ctx.central, b.id);
  const n = closeAll(ctx.central, Number(a.id), 'senha', now, '', BY);
  return { kind: 'usuario', target: String(a.uid), detail: `${n} encerradas`, out: { encerradas: n } };
}
export function endSession(ctx: State, b: Body, now: number): Done {
  const s = typeof b.sessao === 'string' ? ctx.central.get('SELECT c.uid, s.aparelho FROM sessoes s JOIN contas c ON c.id = s.conta_id WHERE s.id = ?', b.sessao) : undefined;
  if (!s || !closeSession(ctx.central, String(b.sessao), 'senha', now, BY)) return fail(404, 'sessao', 'Esta sessão já terminou.');
  return { kind: 'usuario', target: String(s.uid), detail: String(s.aparelho) };
}
/** O link vai para a pessoa. A Central não vê o link nem a senha nova. */
export function requestReset(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const a = account(db, b.id);
  if (!canMail(ctx)) return fail(409, 'correio', 'O servidor não está enviando e-mails. Gere um código no painel do PC e entregue à pessoa.');
  if (a.email_em === null) return fail(409, 'email', 'A pessoa não tem e-mail confirmado. Gere um código no painel do PC e entregue a ela.');
  if (db.get('SELECT 1 FROM central_situacoes WHERE conta_id = ? AND (ate IS NULL OR ate > ?)', Number(a.id), now) || a.bloqueada !== null) return fail(409, 'situacao', 'Libere a conta antes de pedir uma nova senha.');
  if (!take(db, `central-senha:${a.id}`, 3, 3_600_000, now)) return fail(429, 'muitas-tentativas', 'Já foram três pedidos nesta hora. Espere um pouco.');
  sendReset(ctx, db, Number(a.id), String(a.email), 'Quem administra o Patrimônio pediu que você escolha uma nova senha.', now);
  audit(db, 'senha.pedida', now, { org: Number(a.organizacao_id), target: Number(a.id), detail: 'pela Central' });
  return { kind: 'usuario', target: String(a.uid) };
}

// ───────────── Famílias ─────────────

const newFamily = (db: Db, name: string, now: number): Row => {
  db.run('INSERT INTO organizacoes (uid, nome, criada) VALUES (?, ?, ?)', randomUUID(), name, now);
  return db.get('SELECT * FROM organizacoes WHERE id = ?', lastId(db))!;
};
const settings = (db: Db, id: number) => db.run('INSERT OR IGNORE INTO central_familias (organizacao_id) VALUES (?)', id);

export function createFamily(ctx: State, b: Body, now: number): Done {
  const o = newFamily(ctx.central, words(b.nome, 60, 'o nome da família'), now);
  audit(ctx.central, 'convite.criado', now, { org: Number(o.id), detail: 'administrador, pela Central' });
  return { kind: 'familia', target: String(o.uid), out: { id: String(o.uid), codigo: createInvite(ctx.central, Number(o.id), 'administrador', now) } };
}
export function inviteToFamily(ctx: State, b: Body, now: number): Done {
  const o = familyOf(ctx.central, b.id);
  if ((ctx.central.get('SELECT suspensa FROM central_familias WHERE organizacao_id = ?', Number(o.id))?.suspensa ?? null) !== null) fail(409, 'suspensa', 'Reative a família antes de convidar.');
  const role = ctx.central.get("SELECT 1 FROM contas WHERE organizacao_id = ? AND papel = 'administrador'", Number(o.id)) ? 'usuario' : 'administrador';
  audit(ctx.central, 'convite.criado', now, { org: Number(o.id), detail: `${role}, pela Central` });
  return { kind: 'familia', target: String(o.uid), detail: role, out: { codigo: createInvite(ctx.central, Number(o.id), role, now) } };
}
export function renameFamily(ctx: State, b: Body): Done {
  const o = familyOf(ctx.central, b.id);
  ctx.central.run('UPDATE organizacoes SET nome = ? WHERE id = ?', words(b.nome, 60, 'o nome da família'), Number(o.id));
  return { kind: 'familia', target: String(o.uid) };
}
/** Quem passa a responder pela família também a administra no app. */
export function setResponsible(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const o = familyOf(db, b.id);
  const a = account(db, b.conta);
  if (a.organizacao_id !== o.id) return fail(409, 'familia', 'Esta pessoa não é da família.');
  if (responsible(db, o.uid) === a.uid) return fail(409, 'responsavel', 'Esta pessoa já é a responsável.');
  settings(db, Number(o.id));
  db.run('UPDATE central_familias SET responsavel_id = ? WHERE organizacao_id = ?', Number(a.id), Number(o.id));
  if (a.papel !== 'administrador') {
    db.run("UPDATE contas SET papel = 'administrador' WHERE id = ?", Number(a.id));
    tell(db, 'papel.alterado', a, now, `${a.papel} para administrador`);
  }
  notify(ctx, Number(a.id), 'Você agora é responsável pela família', [`Você passou a administrar "${o.nome}" no app: convites, funções e aparelhos das pessoas. As finanças de cada um continuam privadas.`]);
  return { kind: 'familia', target: String(o.uid), detail: String(a.usuario) };
}
export function setFamilyStanding(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const o = familyOf(db, b.id);
  if (typeof b.suspensa !== 'boolean') return fail(400, 'pedido', 'Pedido inválido.');
  settings(db, Number(o.id));
  const why = b.suspensa ? reason(b.motivo) : null;
  if (!db.run(`UPDATE central_familias SET suspensa = ?, motivo = ? WHERE organizacao_id = ? AND suspensa IS ${b.suspensa ? '' : 'NOT '}NULL`, b.suspensa ? now : null, why, Number(o.id))) return fail(409, 'situacao', b.suspensa ? 'Esta família já está suspensa.' : 'Esta família já está ativa.');
  for (const m of db.all('SELECT id FROM contas WHERE organizacao_id = ?', Number(o.id))) {
    if (b.suspensa) closeAll(db, Number(m.id), 'bloqueio', now, '', BY);
    notify(ctx, Number(m.id), b.suspensa ? 'O acesso da sua família foi suspenso' : 'O acesso da sua família voltou', [b.suspensa ? `Os aparelhos foram desconectados. Os dados continuam guardados. ${ASK}` : 'Você já pode entrar de novo no app.']);
  }
  audit(db, b.suspensa ? 'conta.bloqueada' : 'conta.liberada', now, { org: Number(o.id), detail: 'pela Central: família inteira' });
  return { kind: 'familia', target: String(o.uid), detail: b.suspensa ? `suspensa: ${why}` : 'ativa' };
}

/** Leva a pessoa e as finanças só dela. O que era compartilhado com a família antiga fica com a família antiga. */
function move(ctx: State, a: Row, to: Row, role: 'usuario' | 'administrador', now: number): void {
  const db = ctx.central;
  const id = Number(a.id);
  const old = Number(a.organizacao_id);
  assertNotLastAdmin(db, id, old);
  depart(db, id, Number(to.id), now);
  db.run('UPDATE contas SET organizacao_id = ?, papel = ? WHERE id = ?', Number(to.id), role, id);
  db.run('UPDATE central_familias SET responsavel_id = NULL WHERE responsavel_id = ?', id);
  tell(db, 'familia.saida', a, now, 'mudou de família', old);
  tell(db, 'familia.entrada', a, now, role, Number(to.id));
  if (!db.get('SELECT 1 FROM contas WHERE organizacao_id = ?', old)) db.run('DELETE FROM organizacoes WHERE id = ?', old);
}
export function addToFamily(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const o = familyOf(db, b.id);
  // Pelo nome exato: a Central encontra quem existe, sem oferecer uma lista de sugestões.
  const a = typeof b.usuario === 'string' ? account(db, db.get('SELECT uid FROM contas WHERE usuario = ?', b.usuario.trim().toLowerCase())?.uid) : account(db, b.conta);
  if (a.organizacao_id === o.id) return fail(409, 'familia', 'Esta pessoa já é da família.');
  const empty = !db.get('SELECT 1 FROM contas WHERE organizacao_id = ?', Number(o.id));
  move(ctx, a, o, empty ? 'administrador' : 'usuario', now);
  notify(ctx, Number(a.id), 'Você mudou de família', [`Sua conta agora faz parte de "${o.nome}". Suas finanças pessoais continuam só suas, e os espaços da família anterior saíram do app.`, ASK]);
  return { kind: 'familia', target: String(o.uid), detail: String(a.usuario) };
}
/** Nada é apagado: a pessoa passa a ter uma família só dela. */
export function removeFromFamily(ctx: State, b: Body, now: number): Done {
  const db = ctx.central;
  const o = familyOf(db, b.id);
  const a = account(db, b.conta);
  if (a.organizacao_id !== o.id) return fail(409, 'familia', 'Esta pessoa não é da família.');
  if (Number(db.get('SELECT COUNT(*) AS n FROM contas WHERE organizacao_id = ?', Number(o.id))?.n) === 1) return fail(409, 'unica', 'É a única pessoa da família. Suspenda a família ou exclua a conta.');
  move(ctx, a, newFamily(db, `Família de ${a.usuario}`, now), 'administrador', now);
  notify(ctx, Number(a.id), 'Você saiu da família', [`Sua conta saiu de "${o.nome}". Suas finanças pessoais continuam intactas, e os espaços compartilhados saíram do app.`, ASK]);
  return { kind: 'familia', target: String(o.uid), detail: String(a.usuario) };
}

// ───────────── Exclusões vencidas ─────────────

/** Roda com a conexão do servidor: a da Central não consegue apagar finanças. */
export function eraseDue(ctx: State, now: number): number {
  const { db } = ctx;
  const due = db.all("SELECT c.id, c.uid, c.organizacao_id, c.email, c.email_em FROM central_situacoes s JOIN contas c ON c.id = s.conta_id WHERE s.situacao = 'exclusao' AND s.ate <= ?", now);
  for (const a of due) {
    db.atomic(() => {
      audit(db, 'conta.excluida', now, { org: Number(a.organizacao_id), target: Number(a.id), detail: 'pela Central' });
      record(db, ctx.vault, 'usuario.excluido', now, { kind: 'usuario', target: String(a.uid), detail: 'prazo de desistência vencido' });
      eraseAccount(db, String(a.uid));
    });
    ctx.rememberErased(String(a.uid));
    if (a.email_em !== null) ctx.mail.send({ to: String(a.email), subject: 'Sua conta foi excluída', lines: ['A conta e os dados dela saíram do servidor.', 'Os backups antigos, criptografados, são descartados no prazo da política de retenção.'] });
  }
  return due.length;
}
