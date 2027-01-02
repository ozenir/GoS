import type { Db } from './db.ts';
import { ApiError } from './errors.ts';
import { FLOOD, type Lock } from './policy.ts';

const tooMany = (until: number, now: number) => {
  const min = Math.max(1, Math.ceil((until - now) / 60_000));
  return new ApiError(429, 'muitas-tentativas', `Muitas tentativas. Espere ${min === 1 ? '1 minuto' : `${min} minutos`} e tente de novo.`, Math.ceil((until - now) / 1000));
};

export type Guard = readonly [key: string, rule: Lock];

/** Conta a tentativa antes de conferir a senha: cem pedidos ao mesmo tempo não passam pela porta juntos. Fica no banco: reiniciar não zera. */
export function reserve(db: Db, guards: readonly Guard[], now: number): void {
  db.atomic(() => {
    const rows = guards.map(([key]) => db.get('SELECT n, ate, quando FROM limites WHERE chave = ?', key));
    const until = Math.max(...rows.map((r) => Number(r?.ate ?? 0)));
    if (until > now) throw tooMany(until, now);
    guards.forEach(([key, rule], i) => {
      const old = rows[i];
      const n = old && now - Number(old.quando) < rule.forget ? Number(old.n) + 1 : 1;
      const wait = n < rule.free ? 0 : Math.min(rule.max, 2 ** Math.min(20, n - rule.free) * 60_000);
      db.run('INSERT OR REPLACE INTO limites VALUES (?, ?, ?, ?)', key, n, wait ? now + wait : 0, now);
    });
  });
}
/** Deu certo: a conta zera. O endereço de rede só devolve a tentativa, para uma senha certa não apagar os erros contra outras contas. */
export function release(db: Db, cleared: readonly string[], refunded: string): void {
  for (const k of cleared) db.run('DELETE FROM limites WHERE chave = ?', k);
  db.run('UPDATE limites SET n = MAX(0, n - 1), ate = 0 WHERE chave = ?', refunded);
}

/** Cota simples: até `max` por janela. Devolve false quando acabou. */
export function take(db: Db, key: string, max: number, window: number, now: number): boolean {
  const r = db.get('SELECT n, quando FROM limites WHERE chave = ?', key);
  const fresh = !r || now - Number(r.quando) >= window;
  if (!fresh && Number(r.n) >= max) return false;
  db.run('INSERT OR REPLACE INTO limites VALUES (?, ?, 0, ?)', key, fresh ? 1 : Number(r.n) + 1, fresh ? now : Number(r.quando));
  return true;
}
export function takeOrFail(db: Db, key: string, max: number, window: number, now: number): void {
  if (!take(db, key, max, window, now)) throw tooMany(Number(db.get('SELECT quando FROM limites WHERE chave = ?', key)?.quando) + window, now);
}

/** Enxurrada de pedidos: na memória, antes de tocar no banco. */
export function floodGate(): (ip: string, now: number) => void {
  let start = 0;
  const seen = new Map<string, number>();
  return (ip, now) => {
    if (now - start >= 60_000) { start = now; seen.clear(); }
    const n = (seen.get(ip) ?? 0) + 1;
    seen.set(ip, n);
    if (n > FLOOD) throw tooMany(start + 60_000, now);
  };
}
export const pruneLimits = (db: Db, now: number): number => db.run('DELETE FROM limites WHERE quando < ? AND ate < ?', now - 2 * 86_400_000, now);
