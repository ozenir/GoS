import type { Db } from './db.ts';
import { KEEP } from './policy.ts';

export type AuditEvent =
  | 'entrada' | 'saida' | 'identidade.confirmada'
  | 'sessao.criada' | 'sessao.encerrada' | 'sessao.reuso'
  | 'senha.pedida' | 'senha.redefinida' | 'senha.trocada' | 'email.trocado' | 'email.reenviado' | 'email.confirmado'
  | 'conta.criada' | 'conta.excluida' | 'conta.bloqueada' | 'conta.liberada' | 'convite.criado' | 'papel.alterado'
  | 'espaco.criado' | 'espaco.convite' | 'espaco.entrada' | 'espaco.acesso' | 'espaco.saida' | 'espaco.removida' | 'espaco.excluido'
  | 'familia.entrada' | 'familia.saida'
  | 'acesso.negado' | 'dados.exportados' | 'auditoria.consultada' | 'backup.restaurado' | 'correio.alterado' | 'chave.trocada';

export interface AuditEntry {
  org?: number | null; account?: number | null; target?: number | null; session?: string | null;
  ip?: string | null; device?: string | null;
  /** Texto curto escolhido pelo servidor. Nunca o que a pessoa digitou. */
  detail?: string | null;
  ok?: boolean;
}

export function audit(db: Db, event: AuditEvent, now: number, e: AuditEntry = {}): void {
  db.run('INSERT INTO auditoria (quando, evento, resultado, organizacao_id, conta_id, alvo_id, sessao, ip, aparelho, detalhe) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    now, event, e.ok === false ? 'falha' : 'ok', e.org ?? null, e.account ?? null, e.target ?? null, e.session?.slice(0, 8) ?? null, e.ip ?? null, e.device ?? null, e.detail ?? null);
}

const PAGE = 50;
/** `where` é escolhido aqui dentro, nunca vem do pedido. Nomes são buscados na hora: quem foi excluído some do registro, o evento fica. */
function page(db: Db, where: string, id: number | null, before: unknown) {
  const from = typeof before === 'number' && Number.isSafeInteger(before) && before > 0 ? before : Number.MAX_SAFE_INTEGER;
  const args = id === null ? [from] : [from, id];
  const rows = db.all(`SELECT a.id, a.quando, a.evento, a.resultado, a.ip, a.aparelho, a.detalhe, a.conta_id, a.alvo_id, c.usuario AS quem, t.usuario AS alvo
    FROM auditoria a LEFT JOIN contas c ON c.id = a.conta_id LEFT JOIN contas t ON t.id = a.alvo_id WHERE a.id < ? ${where} ORDER BY a.id DESC LIMIT ${PAGE + 1}`, ...args);
  const name = (ref: unknown, found: unknown) => (ref === null ? null : found === null ? 'conta excluída' : String(found));
  return {
    eventos: rows.slice(0, PAGE).map((r) => ({
      id: Number(r.id), quando: Number(r.quando), evento: String(r.evento), ok: r.resultado === 'ok', quem: name(r.conta_id, r.quem), alvo: name(r.alvo_id, r.alvo),
      ip: r.ip === null ? null : String(r.ip), aparelho: r.aparelho === null ? null : String(r.aparelho), detalhe: r.detalhe === null ? null : String(r.detalhe),
    })),
    mais: rows.length > PAGE,
  };
}
export const auditOfOrg = (db: Db, org: number, before: unknown) => page(db, 'AND a.organizacao_id = ?', org, before);
export const auditOfAccount = (db: Db, account: number, before: unknown) => page(db, 'AND a.conta_id = ?', account, before);
export const auditOfServer = (db: Db) => page(db, '', null, undefined);

export const pruneAudit = (db: Db, now: number): number => db.run('DELETE FROM auditoria WHERE quando < ?', now - KEEP.audit);
