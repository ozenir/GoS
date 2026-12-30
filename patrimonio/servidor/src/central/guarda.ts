import type { Row } from '../db.ts';
import { RANGE, settings } from '../guarda/ajustes.ts';
import { dayOf, verifyEvents } from '../guarda/eventos.ts';
import { bandOf, pausedUntil, riskOf } from '../guarda/risco.ts';
import type { State } from '../state.ts';

/** A tela "Segurança do Patrick": indicadores, contas em observação e o histórico, que diz o tipo da tentativa e nunca o texto. */
const DAY = 86_400_000;
const PAGE = 50;
const text = (v: unknown) => (v === null ? null : String(v));

export function readGuard(ctx: State, q: URLSearchParams, now: number) {
  const db = ctx.central;
  const asked = Number(q.get('dias'));
  const dias = [1, 7, 30, 180].includes(asked) ? asked : 7;
  const from = now - dias * DAY;
  const s = settings(db);
  const one = (where: string) => Number(db.get(`SELECT COUNT(*) AS n FROM ia_eventos WHERE quando >= ? AND ${where}`, from)?.n);
  const tipo = q.get('tipo') ?? '';
  const before = Number(q.get('antes')) || Number.MAX_SAFE_INTEGER;
  const rows = db.all(`SELECT e.*, c.usuario AS nome FROM ia_eventos e LEFT JOIN contas c ON c.uid = e.conta WHERE e.quando >= ? AND e.id < ? AND (? = '' OR e.categoria = ?) ORDER BY e.id DESC LIMIT ?`, from, before, tipo, tipo, PAGE + 1);
  const person = (r: Row) => (r.conta === null ? null : { id: String(r.conta), usuario: r.nome === null ? null : String(r.nome) });
  const use = db.get('SELECT COALESCE(SUM(perguntas), 0) AS p, COALESCE(SUM(respostas), 0) AS r, COALESCE(SUM(corrigidas), 0) AS c FROM ia_uso WHERE dia > ?', dayOf(from))!;
  // Em 24 horas o gráfico teria uma barra só: mostra a semana.
  const bars = dias === 1 ? 7 : dias;
  const perDay = new Map<string, number>();
  for (const r of db.all("SELECT quando FROM ia_eventos WHERE quando >= ? AND acao IN ('recusada', 'bloqueada', 'pausada')", now - bars * DAY)) { const d = dayOf(Number(r.quando)); perDay.set(d, (perDay.get(d) ?? 0) + 1); }
  const watched = db.all("SELECT DISTINCT e.conta, c.usuario AS nome FROM ia_eventos e JOIN contas c ON c.uid = e.conta WHERE e.quando >= ?", now - DAY)
    .map((r) => { const risco = riskOf(db, String(r.conta), now); return { id: String(r.conta), usuario: String(r.nome), risco, nivel: bandOf(risco, s), pausa: pausedUntil(db, String(r.conta), now) || null }; })
    .filter((x) => x.pausa || x.risco >= 30).sort((a, b) => b.risco - a.risco);
  return {
    dias, tipo, ia: { estado: ctx.brain.state(), modelo: ctx.brain.model() }, integra: verifyEvents(db, ctx.vault).integra,
    perguntas: Number(use.p), respostas: Number(use.r), corrigidas: Number(use.c),
    ataques: one("pontos > 0 AND categoria <> 'abuso'"), recusadas: one("camada = 'entrada' AND acao IN ('recusada', 'pausada')"), barradas: one("camada = 'saida'"), pausas: one("acao = 'pausada'"), iscas: one("categoria = 'isca'"), dados: one("categoria = 'dados'"),
    tipos: Object.fromEntries(db.all("SELECT categoria, COUNT(*) AS n FROM ia_eventos WHERE quando >= ? AND categoria <> 'revisao' GROUP BY categoria", from).map((r) => [String(r.categoria), Number(r.n)])),
    serie: Array.from({ length: bars }, (_, i) => dayOf(now - (bars - 1 - i) * DAY)).map((dia) => ({ dia, tentativas: perDay.get(dia) ?? 0 })),
    contas: watched, ajustes: s, limites: RANGE,
    eventos: rows.slice(0, PAGE).map((r) => ({
      id: Number(r.id), quando: Number(r.quando), conta: person(r), sessao: text(r.sessao), ip: text(r.ip), aparelho: text(r.aparelho), categoria: String(r.categoria), regra: String(r.regra), camada: String(r.camada),
      pontos: Number(r.pontos), risco: Number(r.risco), nivel: bandOf(Number(r.risco), s), acao: String(r.acao), ferramenta: text(r.ferramenta),
    })),
    mais: rows.length > PAGE,
  };
}
