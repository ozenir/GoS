import { existsSync, statfsSync, statSync } from 'node:fs';
import { cpus, freemem, totalmem } from 'node:os';
import { join } from 'node:path';
import { listBackups } from '../backup.ts';
import type { Row } from '../db.ts';
import type { State } from '../state.ts';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
export const HEALTH = {
  /** De quanto em quanto tempo se mede, e a partir de que intervalo sem medir o servidor é dado como parado. */
  every: 5 * MIN, gap: 12 * MIN,
  keep: 35 * DAY,
  diskLow: 5e9, diskCritical: 1e9, memoryLow: 0.05,
  backupLate: 2 * DAY,
} as const;

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
type Cpu = { idle: number; all: number };
const cpuNow = (): Cpu => cpus().reduce((s, c) => ({ idle: s.idle + c.times.idle, all: s.all + Object.values(c.times).reduce((a, b) => a + b, 0) }), { idle: 0, all: 0 });
const size = (f: string) => (existsSync(f) ? statSync(f).size : 0);
const disk = (dir: string) => { const s = statfsSync(dir); return { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; };

/** O uso do processador só existe entre duas leituras: por isso quem mede guarda a anterior. */
export function sampler(ctx: State): (now: number, address: boolean | null) => void {
  let before = cpuNow();
  return (now, address) => {
    const cpu = cpuNow();
    const busy = cpu.all > before.all ? 100 * (1 - (cpu.idle - before.idle) / (cpu.all - before.all)) : null;
    before = cpu;
    const d = disk(ctx.dir), m = ctx.meter.take(), db = join(ctx.dir, 'patrimonio.db');
    // O relógio do PC pode ter voltado: uma medição do futuro esconderia as próximas.
    ctx.central.run('DELETE FROM central_saude WHERE quando > ? OR quando < ?', now, now - HEALTH.keep);
    ctx.central.run('INSERT OR REPLACE INTO central_saude VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', now, busy, freemem(), totalmem(), process.memoryUsage().rss, d.free, d.total, size(db) + size(`${db}-wal`),
      m.hits, m.errors, m.slow, address === null ? null : Number(address));
  };
}

const PERIODS: Record<string, { span: number; step: number }> = { 1: { span: DAY, step: HOUR }, 7: { span: 7 * DAY, step: 6 * HOUR }, 30: { span: 30 * DAY, step: DAY } };
/** Intervalos sem medição: o PC estava desligado, suspenso, ou o servidor parado. */
export const outages = (times: readonly number[]): { de: number; ate: number }[] => times.slice(1).flatMap((t, i) => (t - times[i] > HEALTH.gap ? [{ de: times[i], ate: t }] : []));

export function readHealth(ctx: State, q: URLSearchParams, now: number) {
  const days = Object.hasOwn(PERIODS, q.get('dias') ?? '') ? q.get('dias')! : '1';
  const { span, step } = PERIODS[days];
  const from = now - span;
  const db = ctx.central;
  const rows = db.all('SELECT * FROM central_saude WHERE quando BETWEEN ? AND ? ORDER BY quando', from, now);
  // A última medição de antes do período: sem ela, uma queda que o atravessa sumiria.
  const earlier = num(db.get('SELECT MAX(quando) AS t FROM central_saude WHERE quando < ?', from)?.t);
  const downs = outages([...(earlier === null ? [] : [earlier]), ...rows.map((r) => Number(r.quando))]);
  const start = earlier === null ? Number(rows[0]?.quando ?? now) : from;
  const lost = downs.reduce((s, d) => s + d.ate - Math.max(d.de, from), 0);
  const of = (list: Row[], f: string) => list.map((r) => num(r[f])).filter((v) => v !== null);
  const mean = (v: number[]) => (v.length ? v.reduce((a, b) => a + b, 0) / v.length : null);
  const last = rows.at(-1) ?? null;
  return {
    dias: Number(days), agora: now, no_ar_desde: now - Math.round(process.uptime() * 1000), medido_desde: num(db.get('SELECT MIN(quando) AS t FROM central_saude')?.t),
    disponivel: now - start > HOUR ? 100 * (1 - lost / (now - start)) : null, quedas: downs.reverse().slice(0, 20),
    ultima: last && {
      quando: Number(last.quando), cpu: num(last.cpu), memoria: Number(last.memoria), memoriaTotal: Number(last.memoria_total), processo: Number(last.processo), disco: Number(last.disco), discoTotal: Number(last.disco_total), banco: Number(last.banco),
    },
    pedidos: of(rows, 'pedidos').reduce((a, b) => a + b, 0), erros: of(rows, 'erros').reduce((a, b) => a + b, 0), demora: Math.max(0, ...of(rows, 'demora')) || null,
    serie: Array.from({ length: span / step }, (_, i) => {
      const a = from + i * step;
      const list = rows.filter((r) => Number(r.quando) > a && Number(r.quando) <= a + step);
      const free = of(list, 'disco');
      return {
        quando: a, cpu: mean(of(list, 'cpu')), memoria: mean(list.map((r) => 100 * (1 - Number(r.memoria) / Number(r.memoria_total)))), disco: free.length ? Math.min(...free) : null,
        pedidos: list.length ? of(list, 'pedidos').reduce((x, y) => x + y, 0) : null, erros: list.length ? of(list, 'erros').reduce((x, y) => x + y, 0) : null, demora: list.length ? Math.max(0, ...of(list, 'demora')) : null,
      };
    }),
    verificacoes: checks(ctx, last, now),
  };
}

type Check = { nome: string; estado: 'good' | 'warn' | 'bad' | 'mute'; texto: string };
function checks(ctx: State, last: Row | null, now: number): Check[] {
  const open = new Set(ctx.central.all('SELECT chave FROM central_alertas WHERE resolvido IS NULL').map((r) => String(r.chave)));
  const mail = ctx.mail.summary();
  const copies = listBackups(ctx.backupDir);
  const readers = Number(ctx.central.get('SELECT COUNT(*) AS n FROM central_avisos v JOIN central_admins a ON a.id = v.admin_id WHERE v.email IS NOT NULL AND a.bloqueada IS NULL AND a.removida IS NULL')?.n);
  const address = last === null || last.endereco === null ? null : !!last.endereco;
  const late = !copies.length || now - Math.max(...copies.map((b) => b.quando)) > HEALTH.backupLate;
  return [
    { nome: 'Backup diário', ...(ctx.lastProblem ? { estado: 'bad', texto: ctx.lastProblem } : late ? { estado: 'warn', texto: 'Nenhum nos últimos dois dias.' } : { estado: 'good', texto: 'Em dia, conferido depois de gravado.' }) },
    { nome: 'Cópia em outro disco', ...(ctx.mirrorDir() ? { estado: ctx.lastProblem ? 'warn' : 'good', texto: ctx.lastProblem ? 'Pode estar atrasada: o último backup falhou.' : 'Ligada.' } : { estado: 'warn', texto: 'Desligada. Escolha uma segunda pasta no painel do PC.' }) },
    { nome: 'Espaço em disco', ...(open.has('disco-critico') ? { estado: 'bad', texto: 'Quase acabando.' } : open.has('disco') ? { estado: 'warn', texto: 'Está baixo.' } : { estado: last ? 'good' : 'mute', texto: last ? 'Suficiente.' : 'Ainda sem medição.' }) },
    { nome: 'Endereço do app', ...(!ctx.address() ? { estado: 'warn', texto: 'Ainda não configurado. Rode o instalador de novo.' } : address === null ? { estado: 'mute', texto: 'Ainda sem medição.' } : address ? { estado: 'good', texto: 'Responde. O teste sai deste PC, não de fora da sua rede.' } : { estado: 'bad', texto: 'Não respondeu ao último teste. Confira o Tailscale neste PC.' }) },
    { nome: 'Envio de e-mail', ...(!mail ? { estado: 'warn', texto: 'Desligado. Sem ele, os alertas só aparecem aqui.' } : mail.problema ? { estado: 'bad', texto: mail.problema } : { estado: 'good', texto: 'Ligado.' }) },
    { nome: 'Quem recebe os alertas', ...(readers ? { estado: 'good', texto: readers === 1 ? 'Uma pessoa, por e-mail.' : `${readers} pessoas, por e-mail.` } : { estado: 'warn', texto: 'Ninguém. Cadastre um e-mail em Minha conta.' }) },
    { nome: 'Auditoria', ...(open.has('auditoria') ? { estado: 'bad', texto: 'A sequência de registros foi alterada.' } : { estado: 'good', texto: 'Sequência conferida uma vez por dia.' }) },
  ] as Check[];
}
