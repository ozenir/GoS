import type { Entry } from './records';

const TIMEOUT = 20_000;

export class ServerError extends Error {
  /** 0 quando o servidor não respondeu. */
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Aceita o endereço como a pessoa cola: com ou sem https, com barra no fim. */
export function serverUrl(raw: string): string {
  const host = raw.trim().toLowerCase().replace(/^https:\/\//, '').replace(/\/.*$/, '');
  if (!/^(?=.{4,253}$)[a-z0-9-]+(\.[a-z0-9-]+)+(:\d{2,5})?$/.test(host)) throw new ServerError(400, 'Confira o endereço. Ele aparece no painel do servidor, no seu PC.');
  return `https://${host}`;
}

export async function call<T>(url: string, path: string, token: string | null, body?: unknown): Promise<T> {
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), TIMEOUT);
  let r: Response;
  let data: unknown;
  try {
    r = await fetch(url + path, {
      method: body === undefined ? 'GET' : 'POST', signal: abort.signal, cache: 'no-store', credentials: 'omit',
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    data = await r.json().catch(() => null);
  } catch {
    throw new ServerError(0, 'O servidor não respondeu. Veja se o PC está ligado e com internet.');
  } finally {
    clearTimeout(timer);
  }
  const message = (data as { mensagem?: unknown } | null)?.mensagem;
  if (r.ok && typeof data === 'object' && data !== null) return data as T;
  // Resposta sem o formato do servidor: o endereço é de outro lugar, ou o túnel está no ar sem o servidor atrás.
  if (typeof message !== 'string') throw new ServerError(0, 'Não há um servidor do Patrimônio respondendo nesse endereço agora.');
  throw new ServerError(r.status, message);
}

export interface SignedIn { chave: string; usuario: string; epoca: string; rev: number }
export interface Device { id: string; nome: string; criada: number; vista: number; este: boolean }
export type SyncReply =
  | { situacao: 'em-dia'; epoca: string; rev: number }
  | { situacao: 'juntar'; epoca: string; rev: number; registros: Entry[]; bases: Record<string, unknown> }
  | { situacao: 'restaurado'; epoca: string; rev: number };
