import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

/** Cifra o que é sensível antes de ir para o banco: AES-256-GCM, com uma chave por espaço, tirada da chave-mestra. */
export interface Vault {
  /** `label` amarra o conteúdo ao lugar dele: um registro copiado para outra pessoa ou outro nome não abre. */
  seal(scope: string, label: string, text: string): Buffer;
  open(scope: string, label: string, data: Uint8Array): string;
  /** Impressão de um texto, que só este servidor sabe calcular. */
  tag(text: string): string;
  /** Assinatura da auditoria da Central. */
  sign(text: string): string;
  readonly master: Buffer;
}

export function openVault(master: Buffer): Vault {
  if (master.length !== 32) throw new Error('chave-mestra inválida');
  const keys = new Map<string, Buffer>();
  const key = (scope: string) => {
    let k = keys.get(scope);
    if (!k) {
      if (keys.size > 1000) keys.clear();
      keys.set(scope, k = Buffer.from(hkdfSync('sha256', master, 'patrimonio', scope, 32)));
    }
    return k;
  };
  return {
    master,
    seal(scope, label, text) {
      const iv = randomBytes(12);
      const c = createCipheriv('aes-256-gcm', key(scope), iv).setAAD(Buffer.from(label));
      const body = Buffer.concat([c.update(text, 'utf8'), c.final()]);
      return Buffer.concat([iv, c.getAuthTag(), body]);
    },
    open(scope, label, data) {
      const b = Buffer.from(data);
      const d = createDecipheriv('aes-256-gcm', key(scope), b.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(label));
      d.setAuthTag(b.subarray(12, 28));
      return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8');
    },
    sign: (text) => createHmac('sha256', key('auditoria-central')).update(text).digest('hex'),
    tag: (text) => createHmac('sha256', key('impressao')).update(text).digest('hex').slice(0, 24),
  };
}

export const readMaster = (file: string): Buffer => Buffer.from(readFileSync(file, 'utf8').trim(), 'base64');
export const writeMaster = (file: string, key: Buffer): void => writeFileSync(file, `${key.toString('base64')}\n`, { mode: 0o600 });
export function loadVault(file: string): Vault {
  if (!existsSync(file)) writeMaster(file, randomBytes(32));
  return openVault(readMaster(file));
}
