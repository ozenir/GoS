import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { audit } from './audit.ts';
import type { Db, Row } from './db.ts';
import { fail } from './errors.ts';
import { KEEP, type Role, SESSION } from './policy.ts';
import { barred, seen } from './standing.ts';

export const sha = (s: string): string => createHash('sha256').update(s).digest('hex');
export const newToken = (): string => randomBytes(32).toString('base64url');

/** De onde vem o pedido. */
export interface Client { ip: string; device: string; kind: 'web' | 'app'; long: boolean }
export interface Session {
  id: string; accountId: number; uid: string; spaceId: number; orgId: number; user: string; role: Role;
  long: boolean; confirmed: number;
  /** Chave nova a entregar nesta resposta. */
  renewed?: string;
}
/** 'removida': alguém desconectou este aparelho de propósito, e o app apaga a cópia dos dados. */
type Motive = 'saida' | 'removida' | 'senha' | 'expirada' | 'reuso' | 'bloqueio' | 'limite';

const life = (long: unknown) => (long ? SESSION.long : SESSION.short);

/** Sempre uma chave nova: uma chave plantada antes de entrar não vira sessão. */
export function openSession(db: Db, accountId: number, c: Client, now: number): { id: string; token: string } {
  const token = newToken();
  const id = randomUUID();
  db.run('INSERT INTO sessoes (id, conta_id, chave, tipo, longa, aparelho, ip, criada, trocada, vista, confirmada) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    id, accountId, sha(token), c.kind, c.long ? 1 : 0, c.device, c.ip, now, now, now, now);
  seen(db, accountId, now);
  audit(db, 'sessao.criada', now, { org: orgOf(db, accountId), account: accountId, session: id, ip: c.ip, device: c.device });
  const extra = db.all('SELECT id FROM sessoes WHERE conta_id = ? AND encerrada IS NULL ORDER BY vista DESC, rowid DESC LIMIT -1 OFFSET ?', accountId, SESSION.max);
  for (const s of extra) closeSession(db, String(s.id), 'limite', now);
  return { id, token };
}
const orgOf = (db: Db, accountId: number) => Number(db.get('SELECT organizacao_id FROM contas WHERE id = ?', accountId)?.organizacao_id);

/** Quem encerrou, quando não foi a própria sessão. Conta null: a Central. */
interface By { account: number | null; ip: string | null }
/** A linha fica por um tempo, para o aparelho saber por que perdeu o acesso. */
export function closeSession(db: Db, id: string, motive: Motive, now: number, by?: By): boolean {
  const s = db.get('SELECT conta_id, aparelho, ip FROM sessoes WHERE id = ? AND encerrada IS NULL', id);
  if (!s) return false;
  db.run('UPDATE sessoes SET encerrada = ?, motivo = ?, proxima = NULL WHERE id = ?', now, motive, id);
  const owner = Number(s.conta_id);
  audit(db, 'sessao.encerrada', now, { org: orgOf(db, owner), account: by ? by.account : owner, target: by && by.account !== owner ? owner : null, session: id, ip: by ? by.ip : String(s.ip), device: String(s.aparelho), detail: motive });
  return true;
}
export function closeAll(db: Db, accountId: number, motive: Motive, now: number, except = '', by?: By): number {
  const ids = db.all('SELECT id FROM sessoes WHERE conta_id = ? AND encerrada IS NULL AND id <> ?', accountId, except);
  for (const s of ids) closeSession(db, String(s.id), motive, now, by);
  return ids.length;
}

function renew(db: Db, id: string, now: number): string {
  const token = newToken();
  db.run('UPDATE sessoes SET proxima = ?, proxima_em = ? WHERE id = ?', sha(token), now, id);
  return token;
}

export const expired = (r: Row, now: number) => now - Number(r.vista) > life(r.longa).idle || now - Number(r.criada) > life(r.longa).absolute;

/**
 * A chave troca de tempos em tempos. A nova só substitui a antiga quando o aparelho a usa: se a resposta se perdeu
 * no caminho, a antiga continua valendo. Depois disso, a antiga reaparecer significa que alguém a copiou: a sessão acaba.
 */
export function authenticate(db: Db, token: string, c: Pick<Client, 'ip' | 'kind'>, now: number): Session {
  const h = /^[\w-]{43}$/.test(token) ? sha(token) : '';
  const r = h ? db.get(`SELECT s.*, a.uid, a.espaco_id, a.organizacao_id, a.usuario, a.papel, a.bloqueada FROM sessoes s JOIN contas a ON a.id = s.conta_id
    WHERE (s.chave = ? OR s.proxima = ? OR s.anterior = ?) AND s.tipo = ?`, h, h, h, c.kind) : undefined;
  const again = () => fail(401, 'sessao', 'Entre novamente para continuar.');
  if (!r) return again();
  const id = String(r.id);
  if (r.encerrada !== null) return r.motivo === 'removida' ? fail(401, 'removida', 'Este aparelho foi desconectado da sua conta.') : again();
  if (r.bloqueada !== null || barred(db, Number(r.conta_id), now)) { closeSession(db, id, 'bloqueio', now); return again(); }
  if (expired(r, now)) { closeSession(db, id, 'expirada', now); return again(); }
  if (r.anterior === h && now > Number(r.anterior_ate)) {
    audit(db, 'sessao.reuso', now, { org: Number(r.organizacao_id), account: Number(r.conta_id), session: id, ip: c.ip, ok: false });
    closeSession(db, id, 'reuso', now);
    return again();
  }
  let renewed: string | undefined;
  if (r.proxima === h) {
    db.run('UPDATE sessoes SET anterior = chave, anterior_ate = ?, chave = proxima, proxima = NULL, trocada = ? WHERE id = ?', now + SESSION.grace, now, id);
  } else if (r.chave === h && now - Number(r.trocada) > life(r.longa).rotate && (r.proxima === null || now - Number(r.proxima_em) > SESSION.grace)) {
    renewed = renew(db, id, now);
  }
  if (now - Number(r.vista) > 60_000 || r.ip !== c.ip) {
    db.run('UPDATE sessoes SET vista = ?, ip = ? WHERE id = ?', now, c.ip, id);
    seen(db, Number(r.conta_id), now);
  }
  return {
    id, accountId: Number(r.conta_id), uid: String(r.uid), spaceId: Number(r.espaco_id), orgId: Number(r.organizacao_id), user: String(r.usuario), role: String(r.papel) as Role,
    long: !!r.longa, confirmed: Number(r.confirmada), renewed,
  };
}
/** Ainda vale? Conferido de novo depois de esperas, como o envio do corpo ou o cálculo da senha. */
export const isOpen = (db: Db, id: string): boolean => !!db.get('SELECT 1 FROM sessoes WHERE id = ? AND encerrada IS NULL', id);

/** Senha confirmada agora: libera as ações sensíveis e troca a chave. */
export function confirmSession(db: Db, s: Session, now: number): void {
  db.run('UPDATE sessoes SET confirmada = ? WHERE id = ?', now, s.id);
  s.confirmed = now;
  s.renewed = renew(db, s.id, now);
}

export const listSessions = (db: Db, accountId: number, now: number, current?: string) =>
  db.all('SELECT * FROM sessoes WHERE conta_id = ? AND encerrada IS NULL ORDER BY vista DESC', accountId).filter((r) => !expired(r, now))
    .map((r) => ({ id: String(r.id), nome: String(r.aparelho), ip: String(r.ip), criada: Number(r.criada), vista: Number(r.vista), este: r.id === current }));

export function pruneSessions(db: Db, now: number): number {
  for (const r of db.all('SELECT * FROM sessoes WHERE encerrada IS NULL')) if (expired(r, now)) closeSession(db, String(r.id), 'expirada', now);
  return db.run('DELETE FROM sessoes WHERE encerrada < ?', now - KEEP.closedSession);
}
