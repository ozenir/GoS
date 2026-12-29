import nodemailer from 'nodemailer';
import type { Db } from './db.ts';
import { fail } from './errors.ts';
import { escapeHtml } from './http.ts';
import type { Vault } from './vault.ts';

export interface Message { to: string; subject: string; lines: string[]; button?: { label: string; url: string } }
export interface MailConfig { host: string; port: number; user: string; password: string; from: string }
export type Transport = (config: MailConfig, m: Message) => Promise<void>;

const EMAIL = /^[^\s@<>"',;:\\()[\]]{1,64}@(?=.{4,190}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
export const emailAddress = (v: unknown): string => (typeof v === 'string' && EMAIL.test(v.trim()) ? v.trim().toLowerCase() : fail(400, 'email', 'Confira o e-mail.'));

const html = (m: Message) => `<div style="font:16px/1.5 -apple-system,'Segoe UI',sans-serif;color:#101014;max-width:520px;margin:0 auto;padding:24px">
<h1 style="font-size:22px;margin:0 0 16px">${escapeHtml(m.subject)}</h1>${m.lines.map((l) => `<p style="margin:0 0 14px">${escapeHtml(l)}</p>`).join('')}
${m.button ? `<p style="margin:24px 0"><a href="${escapeHtml(m.button.url)}" style="background:#0f0f14;color:#fff;text-decoration:none;font-weight:600;padding:14px 24px;border-radius:999px;display:inline-block">${escapeHtml(m.button.label)}</a></p>` : ''}</div>`;

/** Sempre com TLS: sem criptografia, o envio falha. */
const smtp: Transport = async (c, m) => {
  const t = nodemailer.createTransport({
    host: c.host, port: c.port, secure: c.port === 465, requireTLS: true, auth: { user: c.user, pass: c.password }, tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000, disableFileAccess: true, disableUrlAccess: true,
  });
  await t.sendMail({ from: { name: 'Patrimônio', address: c.from }, to: m.to, subject: m.subject, text: [...m.lines, ...(m.button ? [`${m.button.label}: ${m.button.url}`] : [])].join('\n\n'), html: html(m) });
};

export interface Mail {
  ready(): boolean;
  /** Não espera nem falha: quem pediu nunca descobre, pelo tempo ou pelo erro, se o e-mail existe. */
  send(m: Message): void;
  /** Guarda a configuração só depois de um envio de teste dar certo. */
  configure(b: Record<string, unknown>): Promise<void>;
  /** Sem a senha. */
  summary(): Omit<MailConfig, 'password'> | null;
  transport: Transport;
}

export function openMail(db: () => Db, vault: () => Vault, log: (m: string) => void): Mail {
  const read = (): MailConfig | null => {
    const v = db().get("SELECT valor FROM meta WHERE chave = 'correio'")?.valor;
    try { return v ? JSON.parse(vault().open('servidor', 'correio', Buffer.from(String(v), 'base64'))) as MailConfig : null; } catch { return null; }
  };
  const code = (e: unknown) => (e as { code?: string }).code ?? 'erro';
  const self: Mail = {
    transport: smtp,
    ready: () => read() !== null,
    send(m) {
      const c = read();
      if (!c) return;
      const attempt = (left: number): void => {
        self.transport(c, m).catch((e: unknown) => {
          log(`e-mail não enviado: ${code(e)}${left ? ', nova tentativa em 1 minuto' : ''}`);
          if (left) setTimeout(attempt, 60_000, left - 1).unref();
        });
      };
      setImmediate(attempt, 2);
    },
    async configure(b) {
      if (b.host === '') { db().run("DELETE FROM meta WHERE chave = 'correio'"); return; }
      const host = typeof b.host === 'string' && /^[a-z0-9.-]{4,190}$/i.test(b.host.trim()) ? b.host.trim() : fail(400, 'correio', 'Confira o servidor de e-mail.');
      const port = b.porta === 465 || b.porta === 587 ? b.porta : fail(400, 'correio', 'Use a porta 465 ou 587.');
      const user = typeof b.usuario === 'string' && b.usuario.trim() ? b.usuario.trim().slice(0, 200) : fail(400, 'correio', 'Informe o usuário do e-mail.');
      // O Google mostra a senha de app em blocos separados por espaço.
      const password = typeof b.senha === 'string' && b.senha ? b.senha.slice(0, 500).replace(/\s/g, '') : fail(400, 'correio', 'Informe a senha de app do e-mail.');
      const c = { host, port, user, password, from: emailAddress(b.remetente || user) };
      try {
        await self.transport(c, { to: c.from, subject: 'E-mail do servidor configurado', lines: ['O servidor do Patrimônio já pode enviar mensagens por este endereço.'] });
      } catch (e) {
        fail(400, 'correio', `O e-mail de teste não saiu (${code(e)}). Confira o servidor, o usuário e a senha de app.`);
      }
      db().run("INSERT OR REPLACE INTO meta VALUES ('correio', ?)", vault().seal('servidor', 'correio', JSON.stringify(c)).toString('base64'));
    },
    summary() {
      const c = read();
      return c && { host: c.host, port: c.port, user: c.user, from: c.from };
    },
  };
  return self;
}
