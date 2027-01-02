import { randomInt, randomUUID } from 'node:crypto';
import { audit, auditOfAccount } from './audit.ts';
import { type Db, lastId } from './db.ts';
import { ApiError, fail } from './errors.ts';
import { DECOY, hashPassword, isOutdated, verifyPassword } from './hash.ts';
import { type Guard, release, reserve, take, takeOrFail } from './limits.ts';
import { emailAddress } from './mail.ts';
import { passwordProblem } from './password.ts';
import { can, LOCK, PERMISSIONS, type Role, SESSION, TICKET } from './policy.ts';
import { type Client, closeAll, confirmSession, isOpen, listSessions, newToken, openSession, type Session, sha } from './sessions.ts';
import { type Access, eraseSpace, handOver, joinWith, mySpaces, openShared } from './spaces.ts';
import { barred } from './standing.ts';
import type { State } from './state.ts';
import { exportSpace, spaceRev } from './sync.ts';

const HOUR = 3_600_000;
type Body = Record<string, unknown>;

// ───────────── Entradas ─────────────

export function username(v: unknown): string {
  const s = typeof v === 'string' ? v.trim().toLowerCase() : '';
  return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(s) ? s : fail(400, 'usuario', 'O usuário precisa ter de 3 a 30 letras sem acento, números, ponto ou hífen.');
}
export function newPassword(v: unknown, own: readonly string[]): string {
  const problem = typeof v === 'string' ? passwordProblem(v, own) : 'Informe a senha.';
  return problem ? fail(400, 'senha', problem) : v as string;
}
const identifier = (v: unknown) => (typeof v === 'string' ? v.trim().toLowerCase().slice(0, 260) : '');
const findAccount = (db: Db, ident: string) =>
  db.get('SELECT * FROM contas WHERE usuario = ?', ident) ?? db.get('SELECT * FROM contas WHERE email = ? AND email_em IS NOT NULL', ident);
const ownWords = (user: string, email?: unknown) => [user, ...(typeof email === 'string' ? [email.split('@')[0]] : [])];

// ───────────── Fichas: convite, nova senha e e-mail ─────────────

const ALPHABET = 'ABCDEFGHJKMNPQRSTVWXYZ23456789'; // sem letras que se confundem
/** Curto, para digitar. Vale uma vez, por um dia, e as tentativas são limitadas. */
export function shortCode(): { shown: string; raw: string } {
  const raw = Array.from({ length: 12 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return { raw, shown: raw.match(/.{4}/g)!.join('-') };
}
export const clean = (v: unknown) => (typeof v !== 'string' ? '' : /^[\w-]{43}$/.test(v) ? v : v.toUpperCase().replace(/[^A-Z0-9]/g, ''));
const ticket = (db: Db, kind: 'convite' | 'senha' | 'email', v: unknown, now: number) =>
  db.get('SELECT * FROM fichas WHERE chave = ? AND tipo = ? AND expira >= ?', sha(clean(v)), kind, now);
const burn = (db: Db, key: unknown) => { if (!db.run('DELETE FROM fichas WHERE chave = ?', String(key))) fail(403, 'codigo', 'Este código já foi usado.'); };

/** Com `space`, quem usa o código também entra no espaço. Sem `role`, o código não cria conta. */
export function createInvite(db: Db, org: number, role: Role | null, now: number, space?: { id: number; access: Access; by: number }): string {
  const c = shortCode();
  db.run("INSERT INTO fichas (chave, tipo, organizacao_id, papel, expira, espaco_id, acesso, conta_id) VALUES (?, 'convite', ?, ?, ?, ?, ?, ?)",
    sha(c.raw), org, role, now + TICKET.convite, space?.id ?? null, space?.access ?? null, space?.by ?? null);
  return c.shown;
}
/** Um convite de espaço vale enquanto quem o criou for dono e, para criar conta, puder convidar. */
export function inviteTicket(db: Db, code: unknown, now: number, newAccount = false) {
  const t = ticket(db, 'convite', code, now);
  if (!t || (db.get('SELECT suspensa FROM central_familias WHERE organizacao_id = ?', Number(t.organizacao_id))?.suspensa ?? null) !== null) return undefined;
  if (t.espaco_id === null) return t;
  const by = db.get("SELECT c.papel FROM membros m JOIN contas c ON c.id = m.conta_id WHERE m.espaco_id = ? AND m.conta_id = ? AND m.acesso = 'dono' AND c.bloqueada IS NULL", Number(t.espaco_id), Number(t.conta_id));
  return by && !barred(db, Number(t.conta_id), now) && (!newAccount || (t.papel !== null && can(String(by.papel) as Role, 'usuarios:convidar'))) ? t : undefined;
}
/** Pedir outro cancela o anterior. */
export function createResetCode(db: Db, accountId: number, now: number): string {
  const c = shortCode();
  resetTicket(db, accountId, c.raw, now + TICKET.codigo);
  return c.shown;
}
function resetTicket(db: Db, accountId: number, raw: string, expires: number): void {
  db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'senha'", accountId);
  db.run("INSERT INTO fichas (chave, tipo, conta_id, expira) VALUES (?, 'senha', ?, ?)", sha(raw), accountId, expires);
}

/** Depois do "#": o navegador não envia essa parte ao servidor, então ela não cai em registros nem em cabeçalhos. */
const link = (ctx: State, path: string, token: string) => `${ctx.address()}/${path}#${token}`;

export const canMail = (ctx: State) => ctx.mail.ready() && ctx.address() !== '';
/** Avisa a pessoa no e-mail confirmado dela, se houver. */
export function notify(ctx: State, accountId: number, subject: string, lines: string[]): void {
  const a = ctx.db.get('SELECT usuario, email FROM contas WHERE id = ? AND email_em IS NOT NULL', accountId);
  if (a) ctx.mail.send({ to: String(a.email), name: String(a.usuario), subject, lines });
}
const NOT_YOU = 'Se não foi você, use "Esqueci minha senha" na tela de entrada agora mesmo.';
const at = (now: number, c: Client) => `Quando: ${new Date(now).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. Aparelho: ${c.device}. Endereço de rede: ${c.ip}.`;

/** O endereço que ainda espera confirmação: o do último link ou, se ele venceu, o que ficou na conta. */
const waitingEmail = (db: Db, accountId: number): string | null => {
  const v = db.get("SELECT email FROM fichas WHERE conta_id = ? AND tipo = 'email'", accountId)?.email ?? db.get('SELECT email FROM contas WHERE id = ? AND email_em IS NULL', accountId)?.email;
  return v ? String(v) : null;
};
/** Sem e-mail confirmado, a conta guarda o endereço: o link vence, o pedido não. */
function askEmailConfirmation(ctx: State, accountId: number, email: string, now: number, welcome = false): void {
  const token = newToken();
  ctx.db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'email'", accountId);
  ctx.db.run("INSERT INTO fichas (chave, tipo, conta_id, email, expira) VALUES (?, 'email', ?, ?, ?)", sha(token), accountId, email, now + TICKET.email);
  ctx.db.run('UPDATE contas SET email = ? WHERE id = ? AND email_em IS NULL', email, accountId);
  if (!canMail(ctx)) return;
  ctx.mail.send({
    to: email, name: String(ctx.db.get('SELECT usuario FROM contas WHERE id = ?', accountId)?.usuario), subject: welcome ? 'Confirme sua conta' : 'Confirme seu e-mail',
    lines: [`${welcome ? 'Sua conta foi criada. Falta confirmar que este e-mail é seu.' : 'Falta confirmar que este e-mail é seu.'} Depois disso, ele serve para entrar e para recuperar a senha.`, 'O link vale por 24 horas. Se você não pediu, ignore esta mensagem.'],
    button: { label: welcome ? 'Confirmar conta' : 'Confirmar e-mail', url: link(ctx, 'confirmar-email', token) },
  });
}

// ───────────── Entrar ─────────────

const WRONG = 'E-mail, usuário ou senha incorretos.';
export const network = (ip: string) => (ip.includes(':') ? `${ip.split(':').slice(0, 4).join(':')}::` : ip);

/** Confere a senha. A resposta e o tempo são os mesmos para conta que não existe. */
async function check(ctx: State, ident: string, password: unknown, c: Client, now: number, wrong = WRONG) {
  const { db } = ctx;
  const row = findAccount(db, ident);
  // Usuário e e-mail da mesma conta dividem a mesma contagem.
  const who = ctx.vault.tag(row ? `conta:${row.id}` : ident);
  const guards: Guard[] = [[`par:${who}:${network(c.ip)}`, LOCK.pair], [`conta:${who}`, LOCK.account], [`rede:${network(c.ip)}`, LOCK.ip]];
  const refused = (detail: string) => audit(db, 'entrada', now, { org: row ? Number(row.organizacao_id) : null, account: row ? Number(row.id) : null, ip: c.ip, device: c.device, ok: false, detail });
  try { reserve(db, guards, now); } catch (e) { refused('tentativas demais'); throw e; }
  const text = typeof password === 'string' && password.length <= 500 ? password : '';
  const right = await verifyPassword(text, row ? String(row.senha) : DECOY, { lane: 'app', from: network(c.ip) });
  // A senha pode ter mudado, ou a conta ter sido apagada, enquanto o cálculo rodava.
  const same = row && db.get('SELECT senha FROM contas WHERE id = ?', Number(row.id))?.senha === row.senha;
  if (!row || !right || !same) { refused(row ? 'senha incorreta' : 'conta inexistente'); return fail(401, 'senha', wrong); }
  release(db, [guards[0][0], guards[1][0]], guards[2][0]);
  if (isOutdated(String(row.senha))) db.run('UPDATE contas SET senha = ? WHERE id = ?', await hashPassword(text), Number(row.id));
  return row;
}

/** O que o app precisa saber de quem entrou. */
export function me(ctx: State, s: Session) {
  const a = ctx.db.get('SELECT c.email, c.email_em, c.criada, c.senha_em, o.nome FROM contas c JOIN organizacoes o ON o.id = c.organizacao_id WHERE c.id = ?', s.accountId)!;
  return {
    id: s.uid, usuario: s.user, papel: s.role, permissoes: PERMISSIONS[s.role], organizacao: String(a.nome), criada: Number(a.criada), senhaEm: Number(a.senha_em),
    email: a.email_em === null ? null : String(a.email), emailPendente: waitingEmail(ctx.db, s.accountId), correio: canMail(ctx),
    epoca: ctx.db.epoch(), rev: spaceRev(ctx.db, s.spaceId), espacos: mySpaces(ctx.db, s.accountId),
  };
}

export async function login(ctx: State, b: Body, c: Client, now: number): Promise<{ id: string; token: string }> {
  const row = await check(ctx, identifier(b.usuario), b.senha, c, now);
  const id = Number(row.id);
  const entry = { org: Number(row.organizacao_id), account: id, ip: c.ip, device: c.device };
  // Só quem acertou a senha fica sabendo do bloqueio.
  if (row.bloqueada !== null) { audit(ctx.db, 'entrada', now, { ...entry, ok: false, detail: 'conta bloqueada' }); return fail(403, 'bloqueada', 'Esta conta está bloqueada. Fale com quem administra o servidor.'); }
  const stop = barred(ctx.db, id, now);
  if (stop) { audit(ctx.db, 'entrada', now, { ...entry, ok: false, detail: `conta ${stop.why === 'familia' ? 'de família suspensa' : stop.why}` }); return fail(403, 'bloqueada', stop.text); }
  // O nome do aparelho é ele mesmo quem diz: só conta como conhecido se já esteve nesta rede.
  const known = ctx.db.all('SELECT ip FROM sessoes WHERE conta_id = ? AND aparelho = ?', id, c.device).some((r) => network(String(r.ip)) === network(c.ip));
  audit(ctx.db, 'entrada', now, entry);
  const s = ctx.db.atomic(() => openSession(ctx.db, id, c, now));
  if (!known) notify(ctx, id, 'Novo acesso à sua conta', [`Sua conta foi aberta em um aparelho ou em uma rede que ela ainda não tinha usado. ${at(now, c)}`, NOT_YOU]);
  return s;
}

export async function register(ctx: State, b: Body, c: Client, now: number): Promise<{ id: string; token: string }> {
  const { db } = ctx;
  takeOrFail(db, `convite:${network(c.ip)}`, 20, HOUR, now);
  const invalid = () => fail(403, 'codigo', 'Código inválido ou vencido. Peça outro a quem administra o servidor.');
  if (!inviteTicket(db, b.codigo, now, true)) return invalid();
  const user = username(b.usuario);
  const blank = b.email === undefined || b.email === '';
  // Com o envio ligado, toda conta nasce com um e-mail para confirmar.
  if (blank && canMail(ctx)) fail(400, 'email', 'Informe seu e-mail. É por ele que você confirma a conta e recupera a senha.');
  const email = blank ? null : emailAddress(b.email);
  const hash = await hashPassword(newPassword(b.senha, ownWords(user, email)));
  return db.atomic(() => {
    // Conferido de novo: o código vale uma vez só, mesmo com dois pedidos ao mesmo tempo.
    const t = inviteTicket(db, b.codigo, now, true) ?? invalid();
    if (db.get('SELECT 1 FROM contas WHERE usuario = ?', user)) fail(409, 'usuario', 'Escolha outro nome de usuário.');
    burn(db, t.chave);
    db.run('INSERT INTO espacos (criado) VALUES (?)', now);
    const space = lastId(db);
    db.run('INSERT INTO contas (uid, organizacao_id, espaco_id, usuario, senha, senha_em, papel, criada) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', randomUUID(), Number(t.organizacao_id), space, user, hash, now, String(t.papel), now);
    const id = lastId(db);
    audit(db, 'conta.criada', now, { org: Number(t.organizacao_id), account: id, ip: c.ip, device: c.device, detail: String(t.papel) });
    if (t.espaco_id !== null) {
      joinWith(db, t, id, now);
      audit(db, 'espaco.entrada', now, { org: Number(t.organizacao_id), account: id, ip: c.ip, device: c.device, detail: String(t.acesso) });
    }
    if (email) askEmailConfirmation(ctx, id, email, now, true);
    return openSession(db, id, c, now);
  });
}

/** Senha pedida de novo antes de uma ação sensível. */
export async function confirmIdentity(ctx: State, s: Session, password: unknown, c: Client, now: number): Promise<void> {
  await check(ctx, s.user, password, c, now, 'Senha incorreta.');
  if (!isOpen(ctx.db, s.id)) fail(401, 'sessao', 'Entre novamente para continuar.');
  confirmSession(ctx.db, s, now);
  audit(ctx.db, 'identidade.confirmada', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device });
}
export const isFresh = (s: Session, now: number): boolean => now - s.confirmed <= SESSION.fresh;

// ───────────── Senha e e-mail ─────────────

/** Troca a senha, encerra as outras sessões e renova a chave desta. */
export async function changePassword(ctx: State, s: Session, b: Body, c: Client, now: number): Promise<void> {
  const { db } = ctx;
  const next = newPassword(b.nova, ownWords(s.user, db.get('SELECT email FROM contas WHERE id = ?', s.accountId)?.email));
  await confirmIdentity(ctx, s, b.atual, c, now);
  if (b.nova === b.atual) fail(400, 'senha', 'A nova senha precisa ser diferente da atual.');
  const hash = await hashPassword(next);
  db.atomic(() => {
    setPassword(db, s.accountId, hash, now);
    closeAll(db, s.accountId, 'senha', now, s.id, { account: s.accountId, ip: c.ip });
    audit(db, 'senha.trocada', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device });
  });
  notify(ctx, s.accountId, 'Sua senha foi trocada', [`A senha da sua conta mudou e os outros aparelhos foram desconectados. ${at(now, c)}`, NOT_YOU]);
}
function setPassword(db: Db, accountId: number, hash: string, now: number): void {
  db.run('UPDATE contas SET senha = ?, senha_em = ? WHERE id = ?', hash, now, accountId);
  db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'senha'", accountId);
}

/** O link vai só para o e-mail confirmado da pessoa: quem administra pede, mas nunca vê o código. */
export function sendReset(ctx: State, db: Db, accountId: number, email: string, reason: string, now: number): void {
  const token = newToken();
  resetTicket(db, accountId, token, now + TICKET.senha);
  ctx.mail.send({ to: email, name: String(db.get('SELECT usuario FROM contas WHERE id = ?', accountId)?.usuario), subject: 'Escolha uma nova senha', lines: [reason, 'O link vale por 30 minutos e só pode ser usado uma vez. Se você não pediu, ignore: sua senha continua a mesma.'], button: { label: 'Escolher nova senha', url: link(ctx, 'redefinir', token) } });
}
/** Responde igual para qualquer texto. O trabalho acontece depois da resposta. */
export function forgotPassword(ctx: State, b: Body, c: Client, now: number): void {
  const ident = identifier(b.usuario);
  const { db } = ctx;
  takeOrFail(db, `esqueci:${network(c.ip)}`, 10, HOUR, now);
  setImmediate(() => {
    try {
      const a = findAccount(db, ident);
      if (!a || a.email_em === null || a.bloqueada !== null || barred(db, Number(a.id), now) || !canMail(ctx) || !take(db, `esqueci:${ctx.vault.tag(`conta:${a.id}`)}`, 3, HOUR, now)) {
        audit(db, 'senha.pedida', now, { org: a ? Number(a.organizacao_id) : null, account: a ? Number(a.id) : null, ip: c.ip, device: c.device, ok: false });
        return;
      }
      audit(db, 'senha.pedida', now, { org: Number(a.organizacao_id), account: Number(a.id), ip: c.ip, device: c.device });
      sendReset(ctx, db, Number(a.id), String(a.email), 'Recebemos um pedido para trocar a senha da sua conta.', now);
    } catch (e) { ctx.log(`pedido de senha: ${(e as Error).name}`); }
  });
}

/** Com o link do e-mail ou com o código do painel. Não entra sozinho: a pessoa usa a senha nova. */
export async function resetPassword(ctx: State, b: Body, c: Client, now: number): Promise<{ usuario: string }> {
  const { db } = ctx;
  takeOrFail(db, `redefinir:${network(c.ip)}`, 20, HOUR, now);
  const find = () => ticket(db, 'senha', b.codigo, now) ?? fail(403, 'codigo', 'Este link ou código não vale mais. Peça outro.');
  const a = db.get('SELECT * FROM contas WHERE id = ?', Number(find().conta_id))!;
  const id = Number(a.id);
  const hash = await hashPassword(newPassword(b.nova, ownWords(String(a.usuario), a.email)));
  db.atomic(() => {
    burn(db, find().chave);
    setPassword(db, id, hash, now);
    closeAll(db, id, 'senha', now, '', { account: id, ip: c.ip });
    const who = ctx.vault.tag(`conta:${id}`);
    db.run('DELETE FROM limites WHERE chave = ? OR chave = ?', `conta:${who}`, `par:${who}:${network(c.ip)}`);
    audit(db, 'senha.redefinida', now, { org: Number(a.organizacao_id), account: id, ip: c.ip, device: c.device });
  });
  notify(ctx, id, 'Sua senha foi redefinida', [`A senha da sua conta foi trocada pela recuperação e todos os aparelhos foram desconectados. ${at(now, c)}`, NOT_YOU]);
  return { usuario: String(a.usuario) };
}

const NO_MAIL = 'O servidor ainda não envia e-mails. Quem administra liga o envio no painel, no PC.';
/** O endereço novo só passa a valer depois de confirmado; o antigo recebe um aviso. */
export async function changeEmail(ctx: State, s: Session, b: Body, c: Client, now: number): Promise<void> {
  const { db } = ctx;
  // Mudar o e-mail de recuperação pede a senha, como trocar a senha ou excluir a conta: uma sessão roubada não basta.
  await confirmIdentity(ctx, s, b.senha, c, now);
  const remove = b.email === '';
  const email = remove ? '' : emailAddress(b.email);
  if (!remove && !canMail(ctx)) fail(409, 'correio', NO_MAIL);
  takeOrFail(db, `email:${s.accountId}`, 5, HOUR, now);
  audit(db, 'email.trocado', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device, detail: remove ? 'removido' : 'aguardando confirmação' });
  notify(ctx, s.accountId, 'E-mail da sua conta', [`${remove ? 'Este e-mail foi retirado da sua conta.' : 'Pediram para trocar o e-mail da sua conta por outro.'} ${at(now, c)}`, NOT_YOU]);
  if (remove) {
    db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo IN ('email', 'senha')", s.accountId);
    db.run('UPDATE contas SET email = NULL, email_em = NULL WHERE id = ?', s.accountId);
  } else askEmailConfirmation(ctx, s.accountId, email, now);
}
/** Outro link para o endereço que já esperava. O anterior deixa de valer. */
export function resendEmail(ctx: State, s: Session, c: Client, now: number): { email: string } {
  const { db } = ctx;
  const email = waitingEmail(db, s.accountId) ?? fail(409, 'email', 'Não há e-mail esperando confirmação.');
  if (!canMail(ctx)) fail(409, 'correio', NO_MAIL);
  takeOrFail(db, `email:${s.accountId}`, 5, HOUR, now);
  audit(db, 'email.reenviado', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device });
  askEmailConfirmation(ctx, s.accountId, email, now);
  return { email };
}
export function confirmEmail(ctx: State, b: Body, c: Client, now: number): void {
  const { db } = ctx;
  takeOrFail(db, `redefinir:${network(c.ip)}`, 20, HOUR, now);
  db.atomic(() => {
    const t = ticket(db, 'email', b.codigo, now) ?? fail(403, 'codigo', 'Este link não vale mais. Peça outro em Conta e segurança.');
    if (db.get('SELECT 1 FROM contas WHERE email = ? AND email_em IS NOT NULL AND id <> ?', String(t.email), Number(t.conta_id))) fail(409, 'email', 'Não foi possível usar este e-mail.');
    burn(db, t.chave);
    // Um link de senha enviado ao endereço antigo deixa de valer.
    db.run("DELETE FROM fichas WHERE conta_id = ? AND tipo = 'senha'", Number(t.conta_id));
    db.run('UPDATE contas SET email = ?, email_em = ? WHERE id = ?', String(t.email), now, Number(t.conta_id));
    audit(db, 'email.confirmado', now, { org: Number(db.get('SELECT organizacao_id FROM contas WHERE id = ?', Number(t.conta_id))?.organizacao_id), account: Number(t.conta_id), ip: c.ip, device: c.device });
  });
}

// ───────────── Direitos sobre os dados (LGPD) ─────────────

/** Tudo o que o servidor guarda sobre a pessoa. */
export function exportMine(ctx: State, s: Session, c: Client, now: number) {
  const { id, usuario, papel, organizacao, criada, senhaEm, email, emailPendente } = me(ctx, s);
  audit(ctx.db, 'dados.exportados', now, { org: s.orgId, account: s.accountId, session: s.id, ip: c.ip, device: c.device });
  return { geradoEm: new Date(now).toISOString(), conta: { id, usuario, papel, organizacao, criada, senhaEm, email, emailPendente }, sessoes: listSessions(ctx.db, s.accountId, now, s.id), atividade: allActivity(ctx.db, s.accountId), registros: exportSpace(ctx, s.spaceId),
    espacos: mySpaces(ctx.db, s.accountId).map(({ id: e, nome, acesso }) => ({ nome, acesso, registros: exportSpace(ctx, openShared(ctx.db, s, e).spaceId) })) };
}
function allActivity(db: Db, id: number) {
  const out: ReturnType<typeof auditOfAccount>['eventos'] = [];
  for (let before: number | undefined; ;) {
    const p = auditOfAccount(db, id, before);
    out.push(...p.eventos);
    if (!p.mais) return out;
    before = p.eventos.at(-1)!.id;
  }
}

/** O último administrador não some enquanto houver mais gente na organização. */
export function assertNotLastAdmin(db: Db, accountId: number, orgId: number): void {
  const a = db.get('SELECT papel, bloqueada FROM contas WHERE id = ?', accountId);
  if (a?.papel !== 'administrador') return;
  const others = db.get("SELECT COUNT(*) AS n, COUNT(CASE WHEN papel = 'administrador' AND bloqueada IS NULL THEN 1 END) AS adm FROM contas WHERE organizacao_id = ? AND id <> ?", orgId, accountId)!;
  if (Number(others.n) && !Number(others.adm)) fail(409, 'administrador', 'Escolha outra pessoa para administrar antes. O servidor não pode ficar sem administrador.');
}
/** Apaga a conta, as sessões e as finanças. Na auditoria fica só um número, sem nome. */
export function eraseAccount(db: Db, uid: string): boolean {
  const a = db.get('SELECT id, espaco_id, organizacao_id FROM contas WHERE uid = ?', uid);
  if (!a) return false;
  handOver(db, Number(a.id), Date.now());
  db.run('DELETE FROM contas WHERE id = ?', Number(a.id));
  eraseSpace(db, Number(a.espaco_id));
  db.run('DELETE FROM organizacoes WHERE id = ? AND NOT EXISTS (SELECT 1 FROM contas WHERE organizacao_id = ?)', Number(a.organizacao_id), Number(a.organizacao_id));
  return true;
}
export async function removeOwnAccount(ctx: State, s: Session, b: Body, c: Client, now: number): Promise<void> {
  await check(ctx, s.user, b.senha, c, now, 'Senha incorreta.');
  removeAccount(ctx, s, s.accountId, s.uid, c, now);
}
export function removeAccount(ctx: State, s: Session, targetId: number, uid: string, c: Client, now: number): void {
  assertNotLastAdmin(ctx.db, targetId, s.orgId);
  notify(ctx, targetId, 'Sua conta foi excluída', [`A conta e os dados dela saíram do servidor. ${at(now, c)}`, 'Os backups antigos, criptografados, são descartados no prazo da política de retenção.']);
  ctx.db.atomic(() => {
    audit(ctx.db, 'conta.excluida', now, { org: s.orgId, account: s.accountId, target: targetId === s.accountId ? null : targetId, session: s.id, ip: c.ip, device: c.device });
    if (!eraseAccount(ctx.db, uid)) throw new ApiError(404, 'conta', 'Conta não encontrada.');
  });
  // Um backup antigo restaurado depois não traz a conta de volta.
  ctx.rememberErased(uid);
}
