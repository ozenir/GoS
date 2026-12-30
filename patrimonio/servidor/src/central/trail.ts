import type { Db, Row } from '../db.ts';
import type { Vault } from '../vault.ts';

export type CentralEvent =
  | 'entrada' | 'saida' | 'confirmacao' | 'acesso.negado' | 'convite.aberto'
  | 'admin.convidado' | 'admin.criado' | 'admin.recuperado' | 'admin.permissoes' | 'admin.bloqueado' | 'admin.liberado' | 'admin.removido' | 'admin.sessoes' | 'admin.senha' | 'admin.codigos'
  | 'usuario.consultado' | 'usuario.situacao' | 'usuario.papel' | 'usuario.sessoes' | 'usuario.senha' | 'usuario.exclusao' | 'usuario.excluido'
  | 'familia.consultada' | 'familia.criada' | 'familia.nome' | 'familia.convite' | 'familia.responsavel' | 'familia.situacao' | 'familia.entrada' | 'familia.retirada'
  | 'sessoes.consultadas' | 'sessao.encerrada' | 'seguranca.consultada' | 'auditoria.consultada' | 'sistema.backup' | 'backup.restaurado'
  | 'chave.trocada' | 'usuario.exportado' | 'auditoria.exportada' | 'alerta.visto' | 'admin.avisos'
  | 'ia.consultada' | 'ia.ajustada' | 'ia.liberada';
export interface TrailEntry {
  admin?: number | null; kind?: 'usuario' | 'familia' | 'admin' | null; target?: string | null; ip?: string | null; device?: string | null;
  /** Número do pedido, o mesmo que a tela mostra quando algo falha. */
  request?: string | null;
  /** Texto escolhido pelo servidor, ou o motivo que o administrador escreveu. Nunca senha, código ou chave. */
  detail?: string | null; ok?: boolean;
}

const FIELDS = ['id', 'quando', 'evento', 'resultado', 'admin_id', 'alvo_tipo', 'alvo', 'ip', 'aparelho', 'pedido', 'detalhe'] as const;
const link = (v: Vault, before: string, r: Row) => v.sign(JSON.stringify([before, ...FIELDS.map((f) => r[f])]));
const top = (v: Vault, id: number, seal: string) => JSON.stringify([id, v.sign(`topo:${id}:${seal}`)]);
const setTop = (db: Db, v: Vault, id: number, seal: string) => db.run("INSERT OR REPLACE INTO meta VALUES ('central:topo', ?)", top(v, id, seal));

/** Cada registro leva uma assinatura que inclui a do anterior. A chave dela não fica no banco. */
export function record(db: Db, v: Vault, event: CentralEvent, now: number, e: TrailEntry = {}): void {
  const last = db.get('SELECT id, elo FROM central_auditoria ORDER BY id DESC LIMIT 1');
  const r: Row = {
    id: Number(last?.id ?? 0) + 1, quando: now, evento: event, resultado: e.ok === false ? 'falha' : 'ok', admin_id: e.admin ?? null, alvo_tipo: e.kind ?? null, alvo: e.target ?? null,
    ip: e.ip ?? null, aparelho: e.device ?? null, pedido: e.request ?? null, detalhe: e.detail ?? null,
  };
  const seal = link(v, String(last?.elo ?? ''), r);
  db.run(`INSERT INTO central_auditoria (${FIELDS.join(', ')}, elo) VALUES (${FIELDS.map(() => '?').join(', ')}, ?)`, ...FIELDS.map((f) => r[f] as string | number | null), seal);
  setTop(db, v, Number(r.id), seal);
}

/** Refaz as contas de toda a sequência. `quebra` é o primeiro registro que não confere, ou o que falta no fim. */
export function verify(db: Db, v: Vault): { total: number; integra: boolean; quebra: number | null } {
  const rows = db.all(`SELECT ${FIELDS.join(', ')}, elo FROM central_auditoria ORDER BY id`);
  let before = '';
  for (const [i, r] of rows.entries()) {
    if (Number(r.id) !== i + 1 || link(v, before, r) !== r.elo) return { total: rows.length, integra: false, quebra: i + 1 };
    before = String(r.elo);
  }
  const end = db.get("SELECT valor FROM meta WHERE chave = 'central:topo'")?.valor;
  const fine = rows.length ? end === top(v, rows.length, before) : end === undefined;
  return { total: rows.length, integra: fine, quebra: fine ? null : rows.length + 1 };
}

/** Leva a sequência para outro banco, com a chave dele. Só assina de novo o que está inteiro: uma quebra continua aparecendo. */
export function moveTrail(from: Db, oldVault: Vault, to: Db, newVault: Vault): void {
  const whole = verify(from, oldVault).integra;
  let before = '';
  let id = 0;
  for (const r of from.all(`SELECT ${FIELDS.join(', ')}, elo FROM central_auditoria ORDER BY id`)) {
    before = whole ? link(newVault, before, r) : String(r.elo);
    id = Number(r.id);
    to.run(`INSERT INTO central_auditoria (${FIELDS.join(', ')}, elo) VALUES (${FIELDS.map(() => '?').join(', ')}, ?)`, ...FIELDS.map((f) => r[f] as string | number | null), before);
  }
  if (id && whole) setTop(to, newVault, id, before);
}

const PAGE = 50;
export interface TrailFilter { antes?: number; admin?: string; alvo?: string; evento?: string; falhas?: boolean; /** Início e fim, em milissegundos. */ de?: number; ate?: number }
export function rowsOfTrail(db: Db, f: TrailFilter, limit: number) {
  const where = ['a.id < ?'];
  const args: (string | number)[] = [f.antes && f.antes > 0 ? f.antes : Number.MAX_SAFE_INTEGER];
  if (f.admin) { where.push('q.uid = ?'); args.push(f.admin); }
  if (f.alvo) { where.push('a.alvo = ?'); args.push(f.alvo); }
  if (f.evento) { where.push("a.evento LIKE ? || '%'"); args.push(f.evento.replace(/[%_]/g, '')); }
  if (f.falhas) where.push("a.resultado = 'falha'");
  if (f.de) { where.push('a.quando >= ?'); args.push(f.de); }
  if (f.ate) { where.push('a.quando < ?'); args.push(f.ate); }
  const rows = db.all(`SELECT a.*, q.usuario AS quem, COALESCE(u.usuario, o.nome, t.usuario) AS nome FROM central_auditoria a LEFT JOIN central_admins q ON q.id = a.admin_id
    LEFT JOIN contas u ON a.alvo_tipo = 'usuario' AND u.uid = a.alvo LEFT JOIN organizacoes o ON a.alvo_tipo = 'familia' AND o.uid = a.alvo LEFT JOIN central_admins t ON a.alvo_tipo = 'admin' AND t.uid = a.alvo
    WHERE ${where.join(' AND ')} ORDER BY a.id DESC LIMIT ?`, ...args, limit);
  const text = (x: unknown) => (x === null ? null : String(x));
  return rows.map((r) => ({
    id: Number(r.id), quando: Number(r.quando), evento: String(r.evento), ok: r.resultado === 'ok', quem: text(r.quem), tipo: text(r.alvo_tipo), alvo: text(r.alvo), nome: text(r.nome),
    ip: text(r.ip), aparelho: text(r.aparelho), pedido: text(r.pedido), detalhe: text(r.detalhe),
  }));
}
export function readTrail(db: Db, f: TrailFilter) {
  const rows = rowsOfTrail(db, f, PAGE + 1);
  return { eventos: rows.slice(0, PAGE), mais: rows.length > PAGE };
}
