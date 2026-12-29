import { argon2, randomBytes, timingSafeEqual } from 'node:crypto';
import { fail } from './errors.ts';

/** RFC 9106, segunda recomendação: acima do mínimo da OWASP (19 MiB, 2 passadas). */
const COST = { memory: 65_536, passes: 3, parallelism: 4 };
const PREFIX = `$argon2id$v=19$m=${COST.memory},t=${COST.passes},p=${COST.parallelism}$`;

let queue: Promise<unknown> = Promise.resolve();
let waiting = 0;
/** Uma senha por vez: cada conta gasta 64 MB de propósito, e uma enxurrada de tentativas não pode derrubar o servidor. */
function derive(password: string, nonce: Buffer, cost: typeof COST, tagLength: number): Promise<Buffer> {
  if (waiting >= 8) return fail(429, 'muitas-tentativas', 'Muitas tentativas ao mesmo tempo. Espere um pouco e tente de novo.');
  waiting++;
  const job = queue.then(() => new Promise<Buffer>((ok, no) => argon2('argon2id', { message: password.normalize('NFKC'), nonce, tagLength, ...cost }, (e, k) => (e ? no(e) : ok(k)))));
  queue = job.catch(() => {}).finally(() => { waiting--; });
  return job;
}
const b64 = (b: Buffer) => b.toString('base64').replace(/=+$/, '');

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `${PREFIX}${b64(salt)}$${b64(await derive(password, salt, COST, 32))}`;
}
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const m = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([^$]+)\$([^$]+)$/.exec(stored);
  if (!m) return false;
  const tag = Buffer.from(m[5], 'base64');
  return timingSafeEqual(await derive(password, Buffer.from(m[4], 'base64'), { memory: +m[1], passes: +m[2], parallelism: +m[3] }, tag.length), tag);
}
/** Custo antigo: a senha é gravada de novo na próxima entrada. */
export const isOutdated = (stored: string): boolean => !stored.startsWith(PREFIX);
/** Conferida quando o usuário não existe, para o tempo de resposta não revelar isso. */
export const DECOY = `${PREFIX}${b64(randomBytes(16))}$${b64(randomBytes(32))}`;
