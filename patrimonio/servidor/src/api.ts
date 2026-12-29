import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server } from 'node:http';
import * as auth from './auth.ts';
import { ApiError, fail } from './errors.ts';
import { readJson, sendError, sendJson, sendPage } from './http.ts';
import { welcomePage } from './pages.ts';
import type { State } from './state.ts';
import { spaceRev, sync } from './sync.ts';

const SMALL = 8_000;
const LARGE = 24_000_000;

type Handler = (ctx: State, req: IncomingMessage) => Promise<unknown>;

const signIn = (ctx: State, r: { token: string; user: string }) => {
  const s = auth.authenticate(ctx.db, `Bearer ${r.token}`, Date.now());
  return { chave: r.token, usuario: r.user, epoca: ctx.db.epoch(), rev: spaceRev(ctx.db, s.spaceId) };
};
const session = (ctx: State, req: IncomingMessage) => auth.authenticate(ctx.db, req.headers.authorization, Date.now());

const ROUTES: Record<string, Handler> = {
  'GET /v1/saude': async (ctx) => ({ app: 'patrimonio', versao: ctx.version }),
  'POST /v1/conta': async (ctx, req) => signIn(ctx, await auth.register(ctx.db, await readJson(req, SMALL), Date.now())),
  'POST /v1/entrar': async (ctx, req) => signIn(ctx, await auth.login(ctx.db, await readJson(req, SMALL), Date.now())),
  'POST /v1/recuperar': async (ctx, req) => signIn(ctx, await auth.recover(ctx.db, await readJson(req, SMALL), Date.now())),
  'POST /v1/sair': async (ctx, req) => { ctx.db.run('DELETE FROM sessoes WHERE id = ?', session(ctx, req).id); return {}; },
  'POST /v1/senha': async (ctx, req) => { const s = session(ctx, req); await auth.changePassword(ctx.db, s, await readJson(req, SMALL), Date.now()); return {}; },
  'POST /v1/conta/apagar': async (ctx, req) => { const s = session(ctx, req); await auth.removeAccount(ctx.db, s, await readJson(req, SMALL), Date.now()); return {}; },
  'GET /v1/aparelhos': async (ctx, req) => { const s = session(ctx, req); return { aparelhos: auth.devices(ctx.db, s.accountId, s.id) }; },
  'POST /v1/aparelhos/remover': async (ctx, req) => {
    const s = session(ctx, req);
    const b = await readJson(req, SMALL);
    if (typeof b.id !== 'string' || !ctx.db.run('DELETE FROM sessoes WHERE id = ? AND conta_id = ?', b.id, s.accountId)) fail(404, 'aparelho', 'Este aparelho já não está conectado.');
    return {};
  },
  'POST /v1/sincronizar': async (ctx, req) => {
    session(ctx, req); // antes de ler o corpo: quem não entrou não ocupa memória
    const body = await readJson(req, LARGE);
    // De novo depois da espera: o aparelho pode ter sido removido, ou o banco restaurado, no meio do envio.
    return sync(ctx.db, session(ctx, req).spaceId, body, Date.now());
  },
};

/** Porta que o túnel publica na internet. Escuta só no próprio PC: ninguém chega a ela pela rede de casa. */
export function createApi(ctx: State): Server {
  const server = createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    // Sem cookies: quem autoriza é a chave no cabeçalho, então qualquer origem pode chamar sem ganhar nada com isso.
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, {
        'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'authorization, content-type',
        'Access-Control-Allow-Private-Network': 'true', 'Access-Control-Max-Age': '600',
      }).end();
      return;
    }
    if (req.method === 'GET' && path === '/') {
      const nonce = randomBytes(16).toString('base64');
      sendPage(res, welcomePage(ctx.address(), nonce), nonce);
      return;
    }
    const run = ROUTES[`${req.method} ${path}`];
    (run ? run(ctx, req) : Promise.reject(new ApiError(404, 'rota', 'Endereço não encontrado.')))
      .then((body) => sendJson(req, res, 200, body))
      .catch((e: unknown) => sendError(req, res, e, ctx.log));
  });
  server.headersTimeout = 15_000;
  server.requestTimeout = 120_000;
  server.maxConnections = 200;
  return server;
}
