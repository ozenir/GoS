import { day } from './backup.ts';
import type { Db } from './db.ts';

/** O que a Central decide sobre uma conta. O bloqueio feito pela família fica à parte, e um não desfaz o outro. */
export type Standing = 'desativada' | 'suspensa' | 'bloqueada' | 'exclusao';

const CALL = 'Fale com quem administra o Patrimônio.';
/** Por que a conta não entra agora, ou null. Uma suspensão vencida deixa de valer sozinha. */
export function barred(db: Db, accountId: number, now: number): { why: Standing | 'familia'; text: string } | null {
  const r = db.get('SELECT s.situacao, s.ate, f.suspensa FROM contas c LEFT JOIN central_situacoes s ON s.conta_id = c.id LEFT JOIN central_familias f ON f.organizacao_id = c.organizacao_id WHERE c.id = ?', accountId);
  if (!r) return null;
  if (r.suspensa !== null) return { why: 'familia', text: `O acesso da sua família está suspenso. ${CALL}` };
  switch (r.situacao) {
    case 'desativada': return { why: 'desativada', text: `Esta conta está desativada. ${CALL}` };
    case 'bloqueada': return { why: 'bloqueada', text: `Esta conta está bloqueada. ${CALL}` };
    case 'exclusao': return { why: 'exclusao', text: `Esta conta está marcada para exclusão. ${CALL}` };
    case 'suspensa': return Number(r.ate) > now ? { why: 'suspensa', text: `Esta conta está suspensa até ${new Date(Number(r.ate)).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. ${CALL}` } : null;
    default: return null;
  }
}

/** O último acesso e os dias de uso. Só a data: nada do que a pessoa fez. */
export const seen = (db: Db, accountId: number, now: number): number =>
  db.run('INSERT INTO acessos VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET vista = MAX(vista, excluded.vista)', accountId, day(now), now);

const KEEP_DAYS = 400;
/** O último acesso de cada conta fica, por mais antigo que seja. */
export const pruneSeen = (db: Db, now: number): number =>
  db.run('DELETE FROM acessos WHERE dia < ? AND EXISTS (SELECT 1 FROM acessos a WHERE a.conta_id = acessos.conta_id AND a.dia > acessos.dia)', day(now - KEEP_DAYS * 86_400_000));
