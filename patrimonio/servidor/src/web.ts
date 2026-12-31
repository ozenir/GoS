import type { IncomingMessage, ServerResponse } from 'node:http';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { secureHeaders } from './http.ts';

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.txt': 'text/plain; charset=utf-8',
};
/** 'unsafe-inline' só em estilos, que o React Native Web cria enquanto roda. Script, só os arquivos deste servidor. */
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' data: blob: https://api.bcb.gov.br https://olinda.bcb.gov.br; frame-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/** A Central não usa nada de fora nem estilo embutido. */
export const CENTRAL_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

interface File { body: Buffer; gzip: Buffer | null; type: string; etag: string; cache: string }
export interface Site { serve(req: IncomingMessage, res: ServerResponse, path: string): void }

/** Só existe o que foi lido na abertura: um caminho inventado não alcança nenhum outro arquivo do PC. */
export function openSite(dir: string, csp = CSP): Site {
  const files = new Map<string, File>();
  for (const f of readdirSync(dir, { recursive: true }) as string[]) {
    const full = join(dir, f);
    const type = TYPES[extname(f)];
    if (!type || !statSync(full).isFile()) continue;
    const path = `/${f.split('\\').join('/')}`;
    let body = readFileSync(full);
    // O app reconhece por esta marca que está no endereço do servidor, e aí pede a conta na entrada.
    if (path === '/index.html') body = Buffer.from(body.toString('utf8').replace('<head>', '<head><meta name="patrimonio-servidor" content="1">'));
    files.set(path, {
      body, type, etag: `"${createHash('sha256').update(body).digest('hex').slice(0, 24)}"`,
      gzip: /^(text|application|font)/.test(type) ? gzipSync(body, { level: 9 }) : null,
      cache: /^\/(_expo|assets)\//.test(path) ? 'public, max-age=31536000, immutable' : 'no-cache',
    });
  }
  return {
    serve(req, res, path) {
      secureHeaders(res);
      res.setHeader('Content-Security-Policy', csp);
      const known = files.get(path);
      // As telas do app não são arquivos: todas abrem a mesma página.
      const f = known ?? (extname(path) || /^\/(_expo|assets|v1)\//.test(path) ? undefined : files.get('/index.html'));
      if (!f) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }).end('Não encontrado'); return; }
      res.setHeader('ETag', f.etag);
      res.setHeader('Cache-Control', f.cache);
      res.setHeader('Vary', 'Accept-Encoding');
      if (req.headers['if-none-match'] === f.etag) { res.writeHead(304).end(); return; }
      const zip = f.gzip && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
      if (zip) res.setHeader('Content-Encoding', 'gzip');
      const body = zip ? f.gzip! : f.body;
      res.writeHead(200, { 'Content-Type': f.type, 'Content-Length': body.length }).end(req.method === 'HEAD' ? undefined : body);
    },
  };
}
