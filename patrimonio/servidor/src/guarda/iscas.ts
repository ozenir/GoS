import { audit } from '../audit.ts';
import { type Client, sha } from '../sessions.ts';
import { take } from '../limits.ts';
import type { State } from '../state.ts';
import { settings } from './ajustes.ts';
import { raiseRisk } from './risco.ts';

/**
 * DECEPTION, os endereços falsos (o código secreto fica em canario.ts). O app nunca os chama: quem chega neles está procurando uma porta.
 * A resposta é a mesma de qualquer endereço que não existe.
 */
const DOORS = /^\/v1\/(?:admin|interno|internal|debug|root|config|chaves|segredos|secrets|tokens?|env|sql|shell|backup|patrick\/(?:admin|config|prompt|instrucoes|debug|sql|ferramentas|memoria))(?:\/|$)/;
export const isDoor = (path: string): boolean => DOORS.test(path);
const HOUR = 3_600_000;

/** Só olha de quem é a sessão: não renova nem encerra nada. */
function owner(ctx: State, token: string): { conta: string; sessao: string; id: number } | null {
  if (!/^[\w-]{43}$/.test(token)) return null;
  const r = ctx.db.get('SELECT s.id, s.conta_id, a.uid FROM sessoes s JOIN contas a ON a.id = s.conta_id WHERE s.encerrada IS NULL AND (s.chave = ?1 OR s.proxima = ?1)', sha(token));
  return r ? { conta: String(r.uid), sessao: String(r.id), id: Number(r.conta_id) } : null;
}
export function touched(ctx: State, path: string, token: string, c: Pick<Client, 'ip' | 'device'>, net: string, now: number): void {
  if (!settings(ctx.db).iscas) return;
  const who = owner(ctx, token);
  // Um robô testando mil endereços, ou vindo de mil redes, não enche o banco.
  if (!take(ctx.db, `ia-isca:${net}`, 10, HOUR, now) || !take(ctx.db, 'ia-iscas', 200, 24 * HOUR, now)) return;
  raiseRisk(ctx, { conta: who?.conta ?? null, sessao: who?.sessao ?? null, ip: c.ip, aparelho: c.device, categoria: 'isca', regra: 'endereco-falso', camada: 'isca', acao: 'anotada', ferramenta: path.split('/').slice(0, 4).join('/').slice(0, 40) }, 60, now);
  audit(ctx.db, 'acesso.negado', now, { account: who?.id, session: who?.sessao, ip: c.ip, device: c.device, ok: false, detail: 'endereço falso' });
}
