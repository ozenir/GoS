import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { fail } from './errors.ts';

/** RFC 9106, segunda recomendação: acima do mínimo da OWASP (19 MiB, 2 passadas). */
const COST = { memory: 65_536, passes: 3, parallelism: 4 };
const PREFIX = `$argon2id$v=19$m=${COST.memory},t=${COST.passes},p=${COST.parallelism}$`;

/** Filas separadas: uma enxurrada na entrada do app não tranca a da Central. */
const lanes = { app: { last: Promise.resolve() as Promise<unknown>, waiting: 0, by: new Map<string, number>() }, central: { last: Promise.resolve() as Promise<unknown>, waiting: 0, by: new Map<string, number>() } };
export interface Origin { lane: keyof typeof lanes; from: string }
const LOCAL: Origin = { lane: 'app', from: '' };
/** Uma senha por vez: cada conta gasta 64 MB de propósito, e uma enxurrada de tentativas não pode derrubar o servidor. */
function derive(password: string, nonce: Buffer, cost: typeof COST, tagLength: number, o: Origin): Promise<Buffer> {
  const q = lanes[o.lane];
  const mine = q.by.get(o.from) ?? 0;
  // Um só endereço ocupa no máximo três lugares, e sobra fila para os outros.
  if (q.waiting >= 24 || (o.from && mine >= 3)) return fail(429, 'muitas-tentativas', 'Muitas tentativas ao mesmo tempo. Espere um pouco e tente de novo.');
  q.waiting++;
  q.by.set(o.from, mine + 1);
  const job = q.last.then(() => new Promise<Buffer>((ok, no) => argon2('argon2id', { message: password.normalize('NFKC'), nonce, tagLength, ...cost }, (e, k) => (e ? no(e) : ok(k)))));
  q.last = job.catch(() => {}).finally(() => { q.waiting--; const n = q.by.get(o.from)! - 1; if (n) q.by.set(o.from, n); else q.by.delete(o.from); });
  return job;
}
const b64 = (b: Buffer) => b.toString('base64').replace(/=+$/, '');

export async function hashPassword(password: string, o = LOCAL): Promise<string> {
  const salt = randomBytes(16);
  return `${PREFIX}${b64(salt)}$${b64(await derive(password, salt, COST, 32, o))}`;
}
export async function verifyPassword(password: string, stored: string, o = LOCAL): Promise<boolean> {
  const m = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([^$]+)\$([^$]+)$/.exec(stored);
  if (!m) return false;
  const tag = Buffer.from(m[5], 'base64');
  return timingSafeEqual(await derive(password, Buffer.from(m[4], 'base64'), { memory: +m[1], passes: +m[2], parallelism: +m[3] }, tag.length, o), tag);
}
/** Custo antigo: a senha é gravada de novo na próxima entrada. */
export const isOutdated = (stored: string): boolean => !stored.startsWith(PREFIX);
/** Conferida quando o usuário não existe, para o tempo de resposta não revelar isso. */
export const DECOY = `${PREFIX}${b64(randomBytes(16))}$${b64(randomBytes(32))}`;
