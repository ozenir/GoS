import { createHmac, randomBytes } from 'node:crypto';

/** Código de 6 dígitos que muda a cada 30 segundos (RFC 6238), o padrão dos aplicativos autenticadores. */
const STEP = 30_000;
const A32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const newSecret = (): string => Array.from(randomBytes(32), (b) => A32[b & 31]).join('');
function bytes(secret: string): Buffer {
  let bits = '';
  for (const c of secret) bits += A32.indexOf(c).toString(2).padStart(5, '0');
  return Buffer.from(bits.match(/.{8}/g)!.map((b) => parseInt(b, 2)));
}
export function codeAt(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', bytes(secret)).update(counter).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}
export const stepOf = (now: number): number => Math.floor(now / STEP);
/** O passo do código, ou null. Aceita o anterior e o próximo, por causa do relógio do celular, e nunca um já usado. */
export function matchCode(secret: string, code: string, last: number, now: number): number | null {
  for (const s of [0, -1, 1].map((d) => stepOf(now) + d)) if (s > last && codeAt(secret, s) === code) return s;
  return null;
}
export const otpauth = (user: string, secret: string): string => `otpauth://totp/${encodeURIComponent(`Patrimônio Central:${user}`)}?secret=${secret}&issuer=${encodeURIComponent('Patrimônio Central')}`;
