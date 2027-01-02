import { host } from '../platform/host';
import { token as vault } from '../platform/token';
import type { SpaceAccess } from '../store/finance';
import type { Entry } from './records';

const TIMEOUT = 20_000;

export class ServerError extends Error {
  /** 0 quando o servidor não respondeu. */
  readonly status: number;
  /** Nome curto do motivo, dado pelo servidor. */
  readonly code: string;
  /** Segundos até poder tentar de novo. */
  readonly retry: number;
  constructor(status: number, message: string, code = '', retry = 0) {
    super(message);
    this.status = status;
    this.code = code;
    this.retry = retry;
  }
}

/** Aceita o endereço como a pessoa cola: com ou sem https, com barra no fim. */
export function serverUrl(raw: string): string {
  const host = raw.trim().toLowerCase().replace(/^https:\/\//, '').replace(/\/.*$/, '');
  if (!/^(?=.{4,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+(:\d{2,5})?$/.test(host)) throw new ServerError(400, 'Confira o endereço. Ele aparece no painel do servidor, no seu PC.');
  return `https://${host}`;
}

let device = '';
/** Nome que aparece na lista de aparelhos conectados. */
export const setDeviceName = (name: string): void => { device = encodeURIComponent(name.slice(0, 60)); };

/** No navegador quem autoriza é o cookie, que só vai para o próprio servidor; no celular, a chave no cabeçalho. */
export async function call<T>(url: string, path: string, token: string | null, body?: unknown, timeout = TIMEOUT): Promise<T> {
  const web = host.kind === 'web';
  if (web && !(host.hosted && url === host.origin)) throw new ServerError(400, 'Abra o endereço do servidor no navegador para entrar.');
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  let r: Response;
  let data: unknown;
  try {
    r = await fetch(url + path, {
      method: body === undefined ? 'GET' : 'POST', signal: abort.signal, cache: 'no-store', credentials: web ? 'same-origin' : 'omit',
      headers: { 'X-Patrimonio': host.kind, ...(device ? { 'X-Aparelho': device } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token && !web ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    data = await r.json().catch(() => null);
    const next = web ? null : r.headers.get('X-Nova-Chave');
    if (next) await vault.write(next);
  } catch {
    throw new ServerError(0, 'O servidor não respondeu. Veja se o PC está ligado e com internet.');
  } finally {
    clearTimeout(timer);
  }
  const message = (data as { mensagem?: unknown } | null)?.mensagem;
  if (r.ok && typeof data === 'object' && data !== null) return data as T;
  // Resposta sem o formato do servidor: o endereço é de outro lugar, ou o túnel está no ar sem o servidor atrás.
  if (typeof message !== 'string') throw new ServerError(0, 'Não há um servidor do Patrimônio respondendo nesse endereço agora.');
  throw new ServerError(r.status, message, String((data as { erro?: unknown }).erro ?? ''), Number(r.headers.get('Retry-After')) || 0);
}

export type Role = 'administrador' | 'gerente' | 'usuario';
/** Quem está conectado. As permissões daqui só decidem o que mostrar: quem autoriza é o servidor. */
export interface Me {
  id: string; usuario: string; papel: Role; permissoes: string[]; organizacao: string; criada: number; senhaEm: number;
  email: string | null; emailPendente: string | null; correio: boolean; epoca: string; rev: number;
  /** Ausente em um servidor anterior aos espaços compartilhados. */
  espacos?: SharedSpace[];
}
export interface SharedSpace { id: string; nome: string; acesso: SpaceAccess }
export interface SpaceMember { id: string; usuario: string; acesso: SpaceAccess; desde: number; eu: boolean }
export type SignedIn = Me & { chave?: string };
export interface Device { id: string; nome: string; ip: string; criada: number; vista: number; este: boolean }
export interface Person { id: string; usuario: string; email: string | null; papel: Role; criada: number; bloqueada: boolean; /** Impedida por quem administra o Patrimônio: a família não desfaz. */ central?: string | null; vista: number | null; sessoes: number; eu: boolean; posso: boolean }
export interface AuditItem { id: number; quando: number; evento: string; ok: boolean; quem: string | null; alvo: string | null; ip: string | null; aparelho: string | null; detalhe: string | null }
export type SyncReply = { acesso?: SpaceAccess } & (
  | { situacao: 'em-dia'; epoca: string; rev: number }
  | { situacao: 'juntar'; epoca: string; rev: number; registros: Entry[]; bases: Record<string, unknown>; autores?: Record<string, string> }
  | { situacao: 'restaurado'; epoca: string; rev: number });
