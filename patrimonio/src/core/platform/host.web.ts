import type { EmailLink } from './host';

const on = typeof document !== 'undefined';
/** A marca é posta na página pelo servidor (servidor/src/web.ts). No Netlify ela não existe, e lá o app não se conecta a servidor nenhum. */
export const host = {
  kind: 'web' as 'app' | 'web',
  hosted: on && !!document.querySelector('meta[name="patrimonio-servidor"]'),
  origin: on ? window.location.origin : '',
};

// O código do e-mail sai da barra de endereço e do histórico antes de qualquer outra coisa.
let link: EmailLink | null = null;
if (host.hosted) {
  const kind = window.location.pathname.slice(1);
  const code = window.location.hash.slice(1);
  if ((kind === 'redefinir' || kind === 'confirmar-email') && /^[\w-]{43}$/.test(code)) link = { kind, code };
  hideLink();
}
export function hideLink(): void { if (link && window.location.hash) window.history.replaceState(window.history.state, '', `/${link.kind}`); }
export const emailLink = (): EmailLink | null => link;
export const leaveLink = (): void => { link = null; window.location.replace('/'); };

const VISIT = 'patrimonio:visita';
export const sameVisit = (): boolean => { try { return sessionStorage.getItem(VISIT) === '1'; } catch { return false; } };
export const markVisit = (): void => { try { sessionStorage.setItem(VISIT, '1'); } catch { /* sem armazenamento */ } };
