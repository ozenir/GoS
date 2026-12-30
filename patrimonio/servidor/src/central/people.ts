import { day } from '../backup.ts';
import type { Db, Row } from '../db.ts';
import { fail } from '../errors.ts';
import { expired } from '../sessions.ts';
import { readTrail } from './trail.ts';

const DAY = 86_400_000;
type Arg = string | number;
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const text = (v: unknown) => (v === null || v === undefined ? null : String(v));
const like = (q: string) => `%${q.trim().toLowerCase().slice(0, 100).replace(/[\\%_]/g, '\\$&')}%`;

export const STATES = ['ativa', 'suspensa', 'desativada', 'bloqueada', 'bloqueada-familia', 'familia-suspensa', 'exclusao'] as const;
export type AccountState = (typeof STATES)[number];
/** A situação que vale agora. O parâmetro é a hora: uma suspensão vencida já conta como ativa. */
const STATE = `CASE WHEN s.situacao IN ('exclusao', 'bloqueada', 'desativada') THEN s.situacao WHEN s.situacao = 'suspensa' AND s.ate > ? THEN 'suspensa'
  WHEN f.suspensa IS NOT NULL THEN 'familia-suspensa' WHEN c.bloqueada IS NOT NULL THEN 'bloqueada-familia' ELSE 'ativa' END`;
const FROM = 'FROM contas c JOIN organizacoes o ON o.id = c.organizacao_id LEFT JOIN central_situacoes s ON s.conta_id = c.id LEFT JOIN central_familias f ON f.organizacao_id = c.organizacao_id';
const SEEN = '(SELECT MAX(vista) FROM acessos WHERE conta_id = c.id)';
/** Sessões que ainda valem, sem contar as vencidas que a limpeza não recolheu. */
const openSessions = (db: Db, now: number) => db.all('SELECT s.*, c.uid AS conta, c.usuario FROM sessoes s JOIN contas c ON c.id = s.conta_id WHERE s.encerrada IS NULL ORDER BY s.vista DESC').filter((r) => !expired(r, now));
const session = (r: Row) => ({ id: String(r.id), aparelho: String(r.aparelho), tipo: String(r.tipo), ip: String(r.ip), criada: Number(r.criada), vista: Number(r.vista) });

const page = (v: unknown) => { const n = Number(v ?? 1); return Number.isSafeInteger(n) && n > 0 && n < 1e6 ? n : 1; };
const days = (v: unknown, fallback: number) => { const n = Number(v ?? fallback); return Number.isSafeInteger(n) && n >= 1 && n <= 365 ? n : fallback; };
const PER_PAGE = 25;

// ───────────── Visão geral ─────────────

export function overview(db: Db, q: URLSearchParams, now: number) {
  const period = days(q.get('dias'), 30);
  const people = db.all(`SELECT c.criada, ${STATE} AS situacao, ${SEEN} AS vista ${FROM}`, now);
  const since = (from: number) => people.filter((p) => Number(p.criada) >= from).length;
  const today = new Date(now).setHours(0, 0, 0, 0);
  const sessions = openSessions(db, now);
  const active = people.filter((p) => p.vista !== null && Number(p.vista) >= now - period * DAY).length;
  const states = Object.fromEntries(STATES.map((s) => [s, people.filter((p) => p.situacao === s).length])) as Record<AccountState, number>;
  // Meio-dia: somar dias não tropeça em mudança de horário.
  const noon = new Date(now).setHours(12, 0, 0, 0);
  const labels = Array.from({ length: period }, (_, i) => day(noon - (period - 1 - i) * DAY));
  const used = new Map(db.all('SELECT dia, COUNT(*) AS n FROM acessos WHERE dia >= ? GROUP BY dia', labels[0]).map((r) => [String(r.dia), Number(r.n)]));
  const born = people.map((p) => day(Number(p.criada)));
  const start = text(db.get('SELECT MIN(dia) AS d FROM acessos')?.d);
  return {
    dias: period, total: people.length, ativos: active, inativos: people.length - active, conectados: new Set(sessions.map((s) => s.conta)).size, sessoes: sessions.length,
    impedidos: people.length - states.ativa, situacoes: states, novos: { hoje: since(today), semana: since(now - 7 * DAY), mes: since(now - 30 * DAY) },
    familias: Number(db.get('SELECT COUNT(*) AS n FROM organizacoes')?.n), familiasSuspensas: Number(db.get('SELECT COUNT(*) AS n FROM central_familias WHERE suspensa IS NOT NULL')?.n),
    administradores: Number(db.get('SELECT COUNT(*) AS n FROM central_admins WHERE removida IS NULL AND bloqueada IS NULL')?.n),
    medidoDesde: start,
    serie: labels.map((dia) => ({ dia, contas: born.filter((b) => b <= dia).length, novas: born.filter((b) => b === dia).length, ativos: start && dia >= start ? used.get(dia) ?? 0 : null })),
  };
}

// ───────────── Usuários ─────────────

const user = (r: Row) => ({
  id: String(r.uid), usuario: String(r.usuario), email: text(r.email), emailConfirmado: r.email_em !== null, papel: String(r.papel), criada: Number(r.criada), vista: num(r.vista),
  situacao: String(r.situacao) as AccountState, ate: num(r.ate), motivo: text(r.motivo), familia: { id: String(r.familia), nome: String(r.familia_nome) },
});
const USER = `c.id, c.uid, c.usuario, c.email, c.email_em, c.papel, c.criada, s.ate, s.motivo, o.uid AS familia, o.nome AS familia_nome, ${SEEN} AS vista`;
const ALL = `(SELECT ${USER}, ${STATE} AS situacao ${FROM})`;
const SORT: Record<string, string> = { nome: 'usuario', recentes: 'criada DESC, id DESC', acesso: 'vista DESC, usuario' };

function findUsers(q: URLSearchParams, now: number) {
  const where = ['1'];
  const args: Arg[] = [now];
  const search = q.get('busca')?.trim();
  if (search) {
    where.push("(LOWER(usuario) LIKE ? ESCAPE '\\' OR LOWER(COALESCE(email, '')) LIKE ? ESCAPE '\\' OR uid = ?)");
    args.push(like(search), like(search), search);
  }
  if (q.get('familia')) { where.push('familia = ?'); args.push(q.get('familia')!); }
  if (q.get('situacao')) { where.push('situacao = ?'); args.push(q.get('situacao')!); }
  if (q.get('uso') === 'recente') { where.push('vista >= ?'); args.push(now - 30 * DAY); }
  if (q.get('uso') === 'parado') { where.push('(vista IS NULL OR vista < ?)'); args.push(now - 30 * DAY); }
  return { cut: `FROM ${ALL} WHERE ${where.join(' AND ')}`, args, order: SORT[Object.hasOwn(SORT, q.get('ordem') ?? '') ? q.get('ordem')! : 'nome'] };
}
/** Os mesmos filtros da lista, sem páginas. */
export function exportUsers(db: Db, q: URLSearchParams, now: number, limit: number) {
  const { cut, args, order } = findUsers(q, now);
  return db.all(`SELECT * ${cut} ORDER BY ${order} LIMIT ?`, ...args, limit).map(user);
}
export function listUsers(db: Db, q: URLSearchParams, now: number) {
  const { cut, args, order } = findUsers(q, now);
  const n = page(q.get('pagina'));
  return {
    total: Number(db.get(`SELECT COUNT(*) AS n ${cut}`, ...args)?.n), pagina: n, porPagina: PER_PAGE,
    usuarios: db.all(`SELECT * ${cut} ORDER BY ${order} LIMIT ${PER_PAGE} OFFSET ?`, ...args, (n - 1) * PER_PAGE).map(user),
  };
}
/** Só identidade e acesso. `espacos` é quantos, não quais. */
export function readUser(db: Db, id: string, now: number) {
  const r = db.get(`SELECT ${USER}, ${STATE} AS situacao ${FROM} WHERE c.uid = ?`, now, id);
  if (!r) return fail(404, 'conta', 'Usuário não encontrado.');
  return {
    ...user(r), sessoes: openSessions(db, now).filter((s) => s.conta === r.uid).map(session),
    espacos: Number(db.get('SELECT COUNT(*) AS n FROM membros WHERE conta_id = ?', Number(r.id))?.n),
    responsavel: responsible(db, r.familia) === r.uid,
    atividade: events(db, 'a.conta_id = ? OR a.alvo_id = ?', [Number(r.id), Number(r.id)], 30), historico: readTrail(db, { alvo: id }).eventos.filter((e) => e.evento !== 'usuario.consultado').slice(0, 20),
  };
}

// ───────────── Famílias ─────────────

/** Quem a Central escolheu ou, sem escolha, quem administra há mais tempo. */
const RESPONSIBLE = `COALESCE((SELECT r.uid FROM contas r WHERE r.id = f.responsavel_id AND r.organizacao_id = o.id),
  (SELECT r.uid FROM contas r WHERE r.organizacao_id = o.id AND r.papel = 'administrador' ORDER BY r.criada, r.id LIMIT 1))`;
const FAMILY = `o.id, o.uid, o.nome, o.criada, f.suspensa, f.motivo, ${RESPONSIBLE} AS responsavel, (SELECT COUNT(*) FROM contas WHERE organizacao_id = o.id) AS pessoas
  FROM organizacoes o LEFT JOIN central_familias f ON f.organizacao_id = o.id`;
export const responsible = (db: Db, familyId: unknown) => text(db.get(`SELECT ${FAMILY} WHERE o.uid = ?`, String(familyId))?.responsavel);
const family = (db: Db, r: Row) => {
  const boss = r.responsavel === null ? undefined : db.get('SELECT uid, usuario FROM contas WHERE uid = ?', String(r.responsavel));
  return {
    id: String(r.uid), nome: String(r.nome), criada: Number(r.criada), pessoas: Number(r.pessoas), suspensa: num(r.suspensa), motivo: text(r.motivo),
    responsavel: boss ? { id: String(boss.uid), usuario: String(boss.usuario) } : null,
  };
};
export function listFamilies(db: Db, q: URLSearchParams) {
  const where: string[] = [];
  const args: Arg[] = [];
  const search = q.get('busca')?.trim();
  if (search) {
    where.push("(LOWER(o.nome) LIKE ? ESCAPE '\\' OR o.uid = ? OR EXISTS (SELECT 1 FROM contas m WHERE m.organizacao_id = o.id AND LOWER(m.usuario) LIKE ? ESCAPE '\\'))");
    args.push(like(search), search, like(search));
  }
  if (q.get('situacao') === 'ativa') where.push('f.suspensa IS NULL');
  if (q.get('situacao') === 'suspensa') where.push('f.suspensa IS NOT NULL');
  const cut = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const n = page(q.get('pagina'));
  return {
    total: Number(db.get(`SELECT COUNT(*) AS n FROM organizacoes o LEFT JOIN central_familias f ON f.organizacao_id = o.id ${cut}`, ...args)?.n), pagina: n, porPagina: PER_PAGE,
    familias: db.all(`SELECT ${FAMILY} ${cut} ORDER BY o.nome COLLATE NOCASE, o.id LIMIT ${PER_PAGE} OFFSET ?`, ...args, (n - 1) * PER_PAGE).map((r) => family(db, r)),
  };
}
export function readFamily(db: Db, id: string, now: number) {
  const r = db.get(`SELECT ${FAMILY} WHERE o.uid = ?`, id);
  if (!r) return fail(404, 'familia', 'Família não encontrada.');
  return {
    ...family(db, r), membros: db.all(`SELECT ${USER}, ${STATE} AS situacao ${FROM} WHERE o.uid = ? ORDER BY c.usuario`, now, id).map(user),
    atividade: events(db, "a.organizacao_id = ? AND a.evento NOT IN ('entrada', 'sessao.criada', 'sessao.encerrada', 'identidade.confirmada', 'saida')", [Number(r.id)], 30),
    historico: readTrail(db, { alvo: id }).eventos.filter((e) => e.evento !== 'familia.consultada').slice(0, 20),
  };
}

// ───────────── Sessões e segurança ─────────────

export function listAllSessions(db: Db, q: URLSearchParams, now: number) {
  const s = q.get('busca')?.trim().toLowerCase() ?? '';
  const all = openSessions(db, now).filter((r) => !s || [r.usuario, r.aparelho, r.ip].some((v) => String(v).toLowerCase().includes(s)));
  const n = page(q.get('pagina'));
  return { total: all.length, pagina: n, porPagina: PER_PAGE, sessoes: all.slice((n - 1) * PER_PAGE, n * PER_PAGE).map((r) => ({ ...session(r), conta: { id: String(r.conta), usuario: String(r.usuario) } })) };
}

/** `where` é escolhido neste arquivo, nunca vem do pedido. */
function events(db: Db, where: string, args: Arg[], limit: number, before = Number.MAX_SAFE_INTEGER) {
  const name = (ref: unknown, uid: unknown, found: unknown) => (ref === null ? null : { id: text(uid), usuario: found === null ? 'conta excluída' : String(found) });
  return db.all(`SELECT a.id, a.quando, a.evento, a.resultado, a.ip, a.aparelho, a.detalhe, a.conta_id, a.alvo_id, c.uid AS quem_uid, c.usuario AS quem, t.uid AS alvo_uid, t.usuario AS alvo
    FROM auditoria a LEFT JOIN contas c ON c.id = a.conta_id LEFT JOIN contas t ON t.id = a.alvo_id WHERE (${where}) AND a.id < ? ORDER BY a.id DESC LIMIT ?`, ...args, before, limit)
    .map((r) => ({
      id: Number(r.id), quando: Number(r.quando), evento: String(r.evento), ok: r.resultado === 'ok', quem: name(r.conta_id, r.quem_uid, r.quem), alvo: name(r.alvo_id, r.alvo_uid, r.alvo),
      ip: text(r.ip), aparelho: text(r.aparelho), detalhe: text(r.detalhe),
    }));
}
const KINDS = {
  entradas: "a.evento = 'entrada' AND a.resultado = 'ok'",
  falhas: "a.evento = 'entrada' AND a.resultado = 'falha'",
  senhas: "a.evento IN ('senha.pedida', 'senha.redefinida')",
  credenciais: "a.evento IN ('senha.trocada', 'senha.redefinida', 'email.trocado', 'email.reenviado', 'email.confirmado')",
  bloqueios: "a.evento IN ('conta.bloqueada', 'conta.liberada')",
  suspeitos: "a.evento IN ('sessao.reuso', 'acesso.negado') OR (a.evento = 'entrada' AND a.detalhe = 'tentativas demais')",
} as const;
const EVENTS_PAGE = 50;
export function security(db: Db, q: URLSearchParams, now: number) {
  const period = days(q.get('dias'), 7);
  const from = now - period * DAY;
  const kind = (Object.hasOwn(KINDS, q.get('tipo') ?? '') ? q.get('tipo') : 'suspeitos') as keyof typeof KINDS;
  const before = Number(q.get('antes'));
  const list = events(db, `(${KINDS[kind]}) AND a.quando >= ?`, [from], EVENTS_PAGE + 1, before > 0 ? before : undefined);
  return {
    dias: period, tipo: kind,
    contagem: Object.fromEntries(Object.entries(KINDS).map(([k, w]) => [k, Number(db.get(`SELECT COUNT(*) AS n FROM auditoria a WHERE (${w}) AND a.quando >= ?`, from)?.n)])),
    /** Cinco erros ou mais contra a mesma conta, ou do mesmo endereço. */
    alvos: db.all("SELECT c.uid, c.usuario, COUNT(*) AS n, COUNT(DISTINCT a.ip) AS redes, MAX(a.quando) AS ultima FROM auditoria a JOIN contas c ON c.id = a.conta_id WHERE a.evento = 'entrada' AND a.resultado = 'falha' AND a.quando >= ? GROUP BY c.id HAVING n >= 5 ORDER BY n DESC LIMIT 10", from)
      .map((r) => ({ id: String(r.uid), usuario: String(r.usuario), falhas: Number(r.n), redes: Number(r.redes), ultima: Number(r.ultima) })),
    origens: db.all("SELECT ip, COUNT(*) AS n, COUNT(DISTINCT conta_id) AS contas, MAX(quando) AS ultima FROM auditoria WHERE evento = 'entrada' AND resultado = 'falha' AND ip IS NOT NULL AND quando >= ? GROUP BY ip HAVING n >= 5 ORDER BY n DESC LIMIT 10", from)
      .map((r) => ({ ip: String(r.ip), falhas: Number(r.n), contas: Number(r.contas), ultima: Number(r.ultima) })),
    bloqueadas: db.all(`SELECT ${USER}, ${STATE} AS situacao ${FROM} WHERE (${STATE}) <> 'ativa' ORDER BY c.usuario LIMIT 50`, now, now).map(user),
    eventos: list.slice(0, EVENTS_PAGE), mais: list.length > EVENTS_PAGE,
  };
}
