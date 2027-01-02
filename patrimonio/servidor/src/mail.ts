import nodemailer from 'nodemailer';
import type { Db } from './db.ts';
import { fail } from './errors.ts';
import { escapeHtml } from './http.ts';
import type { Vault } from './vault.ts';

export interface Message { to: string; /** Quem recebe, na saudação. */ name?: string; subject: string; lines: string[]; button?: { label: string; url: string } }
export interface MailConfig { host: string; port: number; user: string; password: string; from: string }
export type Transport = (config: MailConfig, m: Message) => Promise<void>;

const EMAIL = /^[^\s@<>"',;:\\()[\]]{1,64}@(?=.{4,190}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/i;
export const emailAddress = (v: unknown): string => (typeof v === 'string' && EMAIL.test(v.trim()) ? v.trim().toLowerCase() : fail(400, 'email', 'Confira o e-mail.'));

const FOOT = 'Mensagem automática do servidor da sua família. O Patrimônio nunca pede a sua senha por e-mail.';
const plain = (m: Message) => [...(m.name ? [`Olá, ${m.name}.`] : []), ...m.lines, ...(m.button ? [`${m.button.label}: ${m.button.url}`] : []), FOOT].join('\n\n');
/** Tabelas e estilo em cada marca: é o que Gmail, Outlook e Mail do iPhone mostram igual. As classes só escurecem onde há suporte. */
export function mailHtml(m: Message): string {
  const e = escapeHtml, url = m.button ? e(m.button.url) : '';
  const p = (t: string) => `<p class="d" style="margin:0 0 14px;color:#4a4a55">${e(t)}</p>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>${e(m.subject)}</title>
<style>@media(prefers-color-scheme:dark){.b{background:#0b0b0f!important}.c{background:#1a1a1f!important}.t{color:#f5f5f7!important}.d{color:#b4b4be!important}.k{background:#f5f5f7!important;color:#0f0f14!important}}</style></head>
<body class="b" style="margin:0;padding:0;background:#f4f4f7"><div style="display:none;max-height:0;overflow:hidden">${e(m.lines[0] ?? '')}</div>
<table role="presentation" class="b" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f7;font:16px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px"><tr><td class="t" style="padding:0 8px 16px;font-size:17px;font-weight:700;color:#101014">Patrimônio</td></tr>
<tr><td class="c" style="background:#ffffff;border-radius:24px;padding:32px 28px 18px"><h1 class="t" style="font-size:24px;line-height:1.25;margin:0 0 16px;color:#101014">${e(m.subject)}</h1>${m.name ? p(`Olá, ${m.name}.`) : ''}${m.lines.map(p).join('')}${m.button ? `
<p style="margin:26px 0"><a class="k" href="${url}" style="background:#0f0f14;color:#ffffff;text-decoration:none;font-weight:600;padding:15px 28px;border-radius:999px;display:inline-block">${e(m.button.label)}</a></p>
<p class="d" style="margin:0 0 14px;font-size:13px;color:#6b6b76">Se o botão não abrir, copie este endereço no navegador:<br><span style="word-break:break-all">${url}</span></p>` : ''}</td></tr>
<tr><td class="d" style="padding:18px 8px 0;font-size:13px;color:#6b6b76">${FOOT}</td></tr></table></td></tr></table></body></html>`;
}

/** O motivo em palavras de quem vai corrigir. */
const REASON: Record<string, string> = {
  EAUTH: 'O e-mail ou a senha de app foi recusado. Use a senha de app de 16 letras, não a senha normal. Trocar a senha da conta Google cancela as senhas de app.',
  ETIMEDOUT: 'O servidor de saída não respondeu. Confira a internet, o endereço e a porta.', EDNS: 'O servidor de saída não foi encontrado. Confira o endereço.',
};
Object.assign(REASON, { ENOAUTH: REASON.EAUTH, ECONNECTION: REASON.ETIMEDOUT, ESOCKET: REASON.ETIMEDOUT });

/** Sempre com TLS: sem criptografia, o envio falha. */
const smtp: Transport = async (c, m) => {
  const t = nodemailer.createTransport({
    host: c.host, port: c.port, secure: c.port === 465, requireTLS: true, auth: { user: c.user, pass: c.password }, tls: { minVersion: 'TLSv1.2' },
    connectionTimeout: 15_000, greetingTimeout: 15_000, socketTimeout: 30_000, disableFileAccess: true, disableUrlAccess: true,
  });
  await t.sendMail({ from: { name: 'Patrimônio', address: c.from }, to: m.to, subject: m.subject, text: plain(m), html: mailHtml(m) });
};

export interface Mail {
  ready(): boolean;
  /** Não espera nem falha: quem pediu nunca descobre, pelo tempo ou pelo erro, se o e-mail existe. */
  send(m: Message): void;
  /** Guarda a configuração só depois de um envio de teste dar certo. */
  configure(b: Record<string, unknown>): Promise<void>;
  /** Sem a senha. `problema` é o último envio que falhou, até outro dar certo. */
  summary(): (Omit<MailConfig, 'password'> & { problema: string | null }) | null;
  transport: Transport;
}

export function openMail(db: () => Db, vault: () => Vault, log: (m: string) => void): Mail {
  const read = (): MailConfig | null => {
    const v = db().get("SELECT valor FROM meta WHERE chave = 'correio'")?.valor;
    try { return v ? JSON.parse(vault().open('servidor', 'correio', Buffer.from(String(v), 'base64'))) as MailConfig : null; } catch { return null; }
  };
  const code = (e: unknown) => (e as { code?: string }).code ?? 'erro';
  const reason = (e: unknown) => REASON[code(e)] ?? `Confira o servidor, o e-mail e a senha de app (${code(e)}).`;
  let problem: string | null = null;
  const self: Mail = {
    transport: smtp,
    ready: () => read() !== null,
    send(m) {
      const c = read();
      if (!c) return;
      const attempt = (left: number): void => {
        self.transport(c, m).then(() => { problem = null; }, (e: unknown) => {
          // Endereço recusado é erro de quem digitou, não da configuração.
          if (code(e) !== 'EENVELOPE') problem = reason(e);
          log(`e-mail não enviado: ${code(e)}${left ? ', nova tentativa em 1 minuto' : ''}`);
          if (left) setTimeout(attempt, 60_000, left - 1).unref();
        });
      };
      setImmediate(attempt, 2);
    },
    async configure(b) {
      problem = null;
      if (b.host === '') { db().run("DELETE FROM meta WHERE chave = 'correio'"); return; }
      const host = typeof b.host === 'string' && /^[a-z0-9.-]{4,190}$/i.test(b.host.trim()) ? b.host.trim() : fail(400, 'correio', 'Confira o servidor de e-mail.');
      const port = b.porta === 465 || b.porta === 587 ? b.porta : fail(400, 'correio', 'Use a porta 465 ou 587.');
      const user = typeof b.usuario === 'string' && b.usuario.trim() ? b.usuario.trim().slice(0, 200) : fail(400, 'correio', 'Informe o usuário do e-mail.');
      // O Google mostra a senha de app em blocos separados por espaço.
      const password = typeof b.senha === 'string' && b.senha ? b.senha.slice(0, 500).replace(/\s/g, '') : fail(400, 'correio', 'Informe a senha de app do e-mail.');
      const c = { host, port, user, password, from: emailAddress(b.remetente || user) };
      try {
        await self.transport(c, { to: c.from, subject: 'Envio de e-mail ligado', lines: ['O servidor já envia por este endereço a confirmação das contas, os links de nova senha e os avisos de segurança.'] });
      } catch (e) {
        fail(400, 'correio', `O e-mail de teste não saiu. ${reason(e)}`);
      }
      db().run("INSERT OR REPLACE INTO meta VALUES ('correio', ?)", vault().seal('servidor', 'correio', JSON.stringify(c)).toString('base64'));
    },
    summary() {
      const c = read();
      return c && { host: c.host, port: c.port, user: c.user, from: c.from, problema: problem };
    },
  };
  return self;
}
