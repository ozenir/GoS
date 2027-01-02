import type { IncomingMessage, ServerResponse } from 'node:http';
import { isIP } from 'node:net';
import { gzipSync } from 'node:zlib';
import { ApiError, fail } from './errors.ts';

export async function readJson(req: IncomingMessage, limit: number): Promise<Record<string, unknown>> {
  if (Number(req.headers['content-length'] ?? 0) > limit) fail(413, 'tamanho', 'O envio é grande demais.');
  const parts: Buffer[] = [];
  let size = 0;
  for await (const p of req as AsyncIterable<Buffer>) {
    size += p.length;
    if (size > limit) fail(413, 'tamanho', 'O envio é grande demais.');
    parts.push(p);
  }
  let v: unknown;
  try { v = size ? JSON.parse(Buffer.concat(parts).toString('utf8')) : {}; } catch { return fail(400, 'pedido', 'Pedido inválido.'); }
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? v as Record<string, unknown> : fail(400, 'pedido', 'Pedido inválido.');
}

export function sendJson(req: IncomingMessage, res: ServerResponse, status: number, body: unknown): void {
  let data = Buffer.from(JSON.stringify(body));
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (data.length > 1400 && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''))) {
    data = gzipSync(data);
    res.setHeader('Content-Encoding', 'gzip');
  }
  res.setHeader('Content-Length', data.length);
  res.writeHead(status).end(data);
}

export function sendError(req: IncomingMessage, res: ServerResponse, e: unknown, log: (m: string) => void): void {
  if (res.headersSent) { res.destroy(); return; }
  if (e instanceof ApiError) {
    if (e.status === 413) res.setHeader('Connection', 'close');
    if (e.retry) res.setHeader('Retry-After', e.retry);
    sendJson(req, res, e.status, { erro: e.code, mensagem: e.message });
    return;
  }
  // Só o tipo e o lugar do erro: o registro nunca leva dados da pessoa.
  if (!req.destroyed) log(`erro interno: ${(e as Error)?.name} ${(e as { code?: string })?.code ?? ''} ${String((e as Error)?.stack).split('\n').find((l) => l.includes(' at '))?.trim() ?? ''}`);
  sendJson(req, res, 500, { erro: 'interno', mensagem: 'O servidor teve um problema. Tente de novo em instantes.' });
}

export function secureHeaders(res: ServerResponse): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Robots-Tag', 'noindex');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  res.setHeader('Permissions-Policy', 'camera=(self), geolocation=(), microphone=(), payment=(), usb=()');
}

/** Quantos pedidos, quantos falharam por culpa do servidor e quanto demoraram, desde a última leitura. */
export class Meter {
  private hits = 0; private errors = 0; private times: number[] = [];
  watch(res: ServerResponse): void {
    const start = performance.now();
    res.on('finish', () => { this.hits++; if (res.statusCode >= 500) this.errors++; if (this.times.length < 5000) this.times.push(performance.now() - start); });
  }
  fault(): void { this.errors++; }
  /** `slow`: 95 de cada 100 pedidos responderam em até este tempo. */
  take(): { hits: number; errors: number; slow: number | null } {
    const t = this.times.sort((a, b) => a - b);
    const out = { hits: this.hits, errors: this.errors, slow: t.length ? Math.round(t[Math.ceil(t.length * 0.95) - 1]) : null };
    this.hits = 0; this.errors = 0; this.times = [];
    return out;
  }
}

// ───────────── Cookie da sessão ─────────────

/** "__Host-": o navegador só aceita com Secure, sem Domain e em "/". Nenhum outro site ou subdomínio consegue gravar por cima. */
const COOKIE = '__Host-sessao';
export function readCookie(req: IncomingMessage, name = COOKIE): string {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return '';
}
/** Sem `maxAge`, o cookie some quando o navegador fecha. Vazio, apaga. */
export function setCookie(res: ServerResponse, token: string, maxAge: number | null, name = COOKIE): void {
  res.setHeader('Set-Cookie', `${name}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict${token ? (maxAge === null ? '' : `; Max-Age=${Math.floor(maxAge / 1000)}`) : '; Max-Age=0'}`);
}

/** Atrás do túnel, o endereço de quem chama vem no cabeçalho que ele escreve. Só o túnel, neste PC, alcança esta porta. */
export function clientIp(req: IncomingMessage): string {
  const via = String(req.headers['x-forwarded-for'] ?? '').split(',').at(-1)!.trim();
  return isIP(via) ? via : (req.socket.remoteAddress ?? '').replace('::ffff:', '') || 'local';
}

/** O nome que o próprio aparelho se dá: serve para reconhecer, não para confiar. */
export const deviceName = (v: unknown): string => {
  let s = '';
  try { s = decodeURIComponent(String(v ?? '')); } catch { /* cabeçalho malformado */ }
  // eslint-disable-next-line no-control-regex
  return s.replace(/[\u0000-\u001f\u007f<>]/g, ' ').trim().slice(0, 60) || 'Aparelho';
};

/** Páginas próprias: nada de fora, nada embutido por terceiros. */
export function sendPage(res: ServerResponse, html: string, nonce: string): void {
  secureHeaders(res);
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',
    'Content-Security-Policy': `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}'; img-src data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
  }).end(html);
}
export const escapeHtml = (s: string): string => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
