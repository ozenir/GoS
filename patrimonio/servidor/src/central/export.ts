import type { Db } from '../db.ts';
import { day } from '../backup.ts';
import { exportUsers } from './people.ts';
import { rowsOfTrail, type TrailFilter } from './trail.ts';

export interface Sheet { nome: string; conteudo: string; linhas: number; /** Havia mais do que cabe em um arquivo. */ cortado: boolean }
type Cell = string | number | null;
/** O Excel executa o que começa com estes sinais. O apóstrofo faz ele mostrar o texto. */
const cell = (v: Cell) => { const s = v === null ? '' : String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`; };
/** Ponto e vírgula e marca de UTF-8: é o que o Excel em português abre certo com dois cliques. */
export const csv = (head: string[], rows: Cell[][]): string => `\uFEFF${[head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`;
const moment = (t: number | null) => (t === null ? null : new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }).replace(',', ''));

const LIMIT = 20_000;
const sheet = (name: string, now: number, head: string[], rows: Cell[][]): Sheet => ({ nome: `${name}-${day(now)}.csv`, conteudo: csv(head, rows.slice(0, LIMIT)), linhas: Math.min(rows.length, LIMIT), cortado: rows.length > LIMIT });

export const usersSheet = (db: Db, q: URLSearchParams, now: number): Sheet => sheet('usuarios', now,
  ['Usuário', 'E-mail', 'E-mail confirmado', 'Família', 'Função', 'Situação', 'Até', 'Cadastro', 'Último acesso', 'Identificador'],
  exportUsers(db, q, now, LIMIT + 1).map((u) => [u.usuario, u.email, u.email === null ? null : u.emailConfirmado ? 'sim' : 'não', u.familia.nome, u.papel, u.situacao, moment(u.ate), moment(u.criada), moment(u.vista), u.id]));
export const trailSheet = (db: Db, f: TrailFilter, now: number): Sheet => sheet('auditoria', now,
  ['Registro', 'Quando', 'Evento', 'Resultado', 'Quem', 'Sobre', 'Identificador', 'Detalhe', 'Endereço de rede', 'Aparelho', 'Pedido'],
  rowsOfTrail(db, f, LIMIT + 1).map((e) => [e.id, moment(e.quando), e.evento, e.ok ? 'feito' : 'recusado', e.quem ?? 'Servidor', e.nome, e.alvo, e.detalhe, e.ip, e.aparelho, e.pedido]));
