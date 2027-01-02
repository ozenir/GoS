import { randomBytes } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import * as accounts from './accounts.ts';
import { audit, auditOfAccount, auditOfOrg } from './audit.ts';
import { fail } from './errors.ts';
import { isDoor, touched } from './guarda/iscas.ts';
import { clientIp, deviceName, readCookie, readJson, secureHeaders, sendError, sendJson, sendPage, setCookie } from './http.ts';
import { floodGate } from './limits.ts';
import { welcomePage } from './pages.ts';
import { can, type Permission, SESSION } from './policy.ts';
import { authenticate, type Client, closeAll, closeSession, isOpen, listSessions, type Session } from './sessions.ts';
import * as spaces from './spaces.ts';
import { PATRICK_LIMIT, plan, reply, wakeUp } from './patrick.ts';
import type { State } from './state.ts';
import { sync } from './sync.ts';
import * as team from './team.ts';

const SMALL = 8_000;
const LARGE = 24_000_000;

interface Call { ctx: State; body: Record<string, unknown>; query: URLSearchParams; client: Client; now: number }
interface SignedCall extends Call { s: Session }
type Opened = { id: string; token: string };
/** Toda rota diz quem pode chamá-la: aberta a qualquer um, ou com uma permissão. Sem isso o TypeScript não aceita a rota. */
type Route =
  | { need: 'aberta'; run(c: Call): unknown }
  /** Cria a sessão e a entrega no cookie (navegador) ou na resposta (app do celular). */
  | { need: 'entrada'; signIn(c: Call): Promise<Opened> }
  /** `fresh`: a senha precisa ter sido confirmada há pouco. */
  | { need: Permission; fresh?: true; limit?: number; run(c: SignedCall): unknown };

const health = (ctx: State) => ({ app: 'patrimonio', versao: ctx.version, correio: accounts.canMail(ctx) });
const before = (q: URLSearchParams) => Number(q.get('antes') ?? NaN);

export const ROUTES: Record<string, Route> = {
  'GET /v1/saude': { need: 'aberta', run: ({ ctx }) => health(ctx) },
  'POST /v1/entrar': { need: 'entrada', signIn: ({ ctx, body, client, now }) => accounts.login(ctx, body, client, now) },
  'POST /v1/conta': { need: 'entrada', signIn: ({ ctx, body, client, now }) => accounts.register(ctx, body, client, now) },
  'POST /v1/senha/esqueci': { need: 'aberta', run: ({ ctx, body, client, now }) => accounts.forgotPassword(ctx, body, client, now) },
  'POST /v1/senha/redefinir': { need: 'aberta', run: ({ ctx, body, client, now }) => accounts.resetPassword(ctx, body, client, now) },
  'POST /v1/email/confirmar': { need: 'aberta', run: ({ ctx, body, client, now }) => accounts.confirmEmail(ctx, body, client, now) },

  'GET /v1/sessao': { need: 'conta:propria', run: ({ ctx, s }) => accounts.me(ctx, s) },
  'POST /v1/sair': {
    need: 'conta:propria', run: ({ ctx, s, client, now }) => {
      audit(ctx.db, 'saida', now, { org: s.orgId, account: s.accountId, session: s.id, ip: client.ip, device: client.device });
      closeSession(ctx.db, s.id, 'saida', now);
    },
  },
  'POST /v1/confirmar': { need: 'conta:propria', run: ({ ctx, s, body, client, now }) => accounts.confirmIdentity(ctx, s, body.senha, client, now) },
  'POST /v1/senha': { need: 'conta:propria', run: ({ ctx, s, body, client, now }) => accounts.changePassword(ctx, s, body, client, now) },
  'POST /v1/email': { need: 'conta:propria', run: ({ ctx, s, body, client, now }) => accounts.changeEmail(ctx, s, body, client, now) },
  'POST /v1/email/reenviar': { need: 'conta:propria', run: ({ ctx, s, client, now }) => accounts.resendEmail(ctx, s, client, now) },
  'GET /v1/sessoes': { need: 'conta:propria', run: ({ ctx, s, now }) => ({ sessoes: listSessions(ctx.db, s.accountId, now, s.id) }) },
  'POST /v1/sessoes/encerrar': {
    need: 'conta:propria', fresh: true, run: ({ ctx, s, body, client, now }) => {
      const mine = typeof body.id === 'string' && ctx.db.get('SELECT 1 FROM sessoes WHERE id = ? AND conta_id = ?', body.id, s.accountId);
      if (!mine || !closeSession(ctx.db, String(body.id), 'removida', now, { account: s.accountId, ip: client.ip })) fail(404, 'aparelho', 'Este aparelho já não está conectado.');
    },
  },
  'POST /v1/sessoes/encerrar-outras': { need: 'conta:propria', fresh: true, run: ({ ctx, s, client, now }) => ({ encerradas: closeAll(ctx.db, s.accountId, 'removida', now, s.id, { account: s.accountId, ip: client.ip }) }) },
  'GET /v1/atividade': { need: 'conta:propria', run: ({ ctx, s, query }) => auditOfAccount(ctx.db, s.accountId, before(query)) },
  'POST /v1/meus-dados': { need: 'conta:propria', fresh: true, run: ({ ctx, s, client, now }) => accounts.exportMine(ctx, s, client, now) },
  'POST /v1/conta/excluir': { need: 'conta:propria', run: ({ ctx, s, body, client, now }) => accounts.removeOwnAccount(ctx, s, body, client, now) },
  'POST /v1/sincronizar': {
    need: 'dados:proprios', limit: LARGE, run: ({ ctx, s, body, now }) => {
      if (body.espaco === undefined) return sync(ctx, s.spaceId, body, now);
      const { spaceId, access } = spaces.openShared(ctx.db, s, body.espaco);
      return sync(ctx, spaceId, body, now, { access, author: s.accountId });
    },
  },

  'GET /v1/mercado': { need: 'dados:proprios', run: async ({ ctx, now }) => ({ tesouro: await ctx.market.treasury(now) }) },

  'POST /v1/patrick/acordar': { need: 'dados:proprios', run: wakeUp },
  'POST /v1/patrick/plano': { need: 'dados:proprios', limit: PATRICK_LIMIT, run: plan },
  'POST /v1/patrick/resposta': { need: 'dados:proprios', limit: PATRICK_LIMIT, run: reply },

  // Quem participa e com que acesso é conferido em spaces.ts, a cada pedido. A função na organização não conta.
  'GET /v1/espacos': { need: 'dados:proprios', run: ({ ctx, s }) => spaces.listSpaces(ctx, s) },
  'POST /v1/espacos/criar': { need: 'dados:proprios', run: ({ ctx, s, body, client, now }) => spaces.createSpace(ctx, s, body, client, now) },
  'POST /v1/espacos/entrar': { need: 'dados:proprios', run: ({ ctx, s, body, client, now }) => spaces.joinSpace(ctx, s, body, client, now) },
  'POST /v1/espacos/sair': { need: 'dados:proprios', run: ({ ctx, s, body, client, now }) => spaces.leaveSpace(ctx, s, body, client, now) },
  'POST /v1/espacos/renomear': { need: 'dados:proprios', run: ({ ctx, s, body, client, now }) => spaces.renameSpace(ctx, s, body, client, now) },
  'POST /v1/espacos/convidar': { need: 'dados:proprios', fresh: true, run: ({ ctx, s, body, client, now }) => spaces.inviteToSpace(ctx, s, body, client, now) },
  'POST /v1/espacos/acesso': { need: 'dados:proprios', fresh: true, run: ({ ctx, s, body, client, now }) => spaces.setAccess(ctx, s, body, client, now) },
  'POST /v1/espacos/remover': { need: 'dados:proprios', fresh: true, run: ({ ctx, s, body, client, now }) => spaces.removeMember(ctx, s, body, client, now) },
  'POST /v1/espacos/excluir': { need: 'dados:proprios', fresh: true, run: ({ ctx, s, body, client, now }) => spaces.removeSpace(ctx, s, body, client, now) },

  'GET /v1/usuarios': { need: 'usuarios:ver', run: ({ ctx, s }) => ({ usuarios: team.people(ctx, s) }) },
  'POST /v1/usuarios/convidar': { need: 'usuarios:convidar', fresh: true, run: ({ ctx, s, body, client, now }) => team.invite(ctx, s, body, client, now) },
  'POST /v1/usuarios/papel': { need: 'papeis:alterar', fresh: true, run: ({ ctx, s, body, client, now }) => team.setRole(ctx, s, body, client, now) },
  'POST /v1/usuarios/bloquear': { need: 'usuarios:bloquear', fresh: true, run: ({ ctx, s, body, client, now }) => team.setBlocked(ctx, s, body, client, now) },
  'POST /v1/usuarios/desconectar': { need: 'usuarios:desconectar', fresh: true, run: ({ ctx, s, body, client, now }) => team.disconnect(ctx, s, body, client, now) },
  'POST /v1/usuarios/excluir': { need: 'usuarios:excluir', fresh: true, run: ({ ctx, s, body, client, now }) => team.removePerson(ctx, s, body, client, now) },
  'GET /v1/auditoria': {
    need: 'auditoria:ver', run: ({ ctx, s, query, client, now }) => {
      if (!query.has('antes')) audit(ctx.db, 'auditoria.consultada', now, { org: s.orgId, account: s.accountId, session: s.id, ip: client.ip, device: client.device });
      return auditOfOrg(ctx.db, s.orgId, before(query));
    },
  },
};

/**
 * O pedido precisa vir do próprio app. O cookie é SameSite=Strict, e além disso: o cabeçalho X-Patrimonio obriga outro
 * site a pedir licença ao navegador (e a API nunca a dá, pois não responde CORS), e Origin e Sec-Fetch-Site são conferidos.
 */
function assertOwnApp(ctx: State, req: IncomingMessage): 'web' | 'app' {
  const kind = req.headers['x-patrimonio'];
  const { origin } = req.headers;
  const site = req.headers['sec-fetch-site'];
  const port = req.socket.localPort;
  const allowed = [ctx.address(), `http://localhost:${port}`, `http://127.0.0.1:${port}`];
  if ((kind !== 'web' && kind !== 'app') || (origin !== undefined && (!origin || !allowed.includes(origin))) || (site !== undefined && site !== 'same-origin')) {
    return fail(403, 'origem', 'Pedido recusado.');
  }
  return kind;
}

const bearer = (req: IncomingMessage) => /^Bearer (\S+)$/.exec(req.headers.authorization ?? '')?.[1] ?? '';
const tokenOf = (req: IncomingMessage) => readCookie(req) || bearer(req);

async function answer(ctx: State, req: IncomingMessage, res: ServerResponse, url: URL): Promise<unknown> {
  const route = Object.hasOwn(ROUTES, `${req.method} ${url.pathname}`) ? ROUTES[`${req.method} ${url.pathname}`] : undefined;
  const ip = clientIp(req);
  if (!route) {
    if (isDoor(url.pathname)) touched(ctx, url.pathname, tokenOf(req), { ip, device: deviceName(req.headers['x-aparelho']) }, accounts.network(ip), Date.now());
    return fail(404, 'rota', 'Endereço não encontrado.');
  }
  if (url.pathname === '/v1/saude') return health(ctx);
  const kind = assertOwnApp(ctx, req);
  const client: Client = { ip, kind, device: deviceName(req.headers['x-aparelho']), long: kind === 'app' };
  const call = { ctx, query: url.searchParams, client };
  const read = async (limit = SMALL): Promise<Record<string, unknown>> => (req.method === 'POST' ? readJson(req, limit) : {});

  if (route.need === 'aberta' || route.need === 'entrada') {
    const body = await read();
    const now = Date.now();
    if (route.need === 'aberta') return route.run({ ...call, body, now });
    if (body.manter === true) client.long = true;
    const opened = await route.signIn({ ...call, body, now });
    const s = authenticate(ctx.db, opened.token, client, Date.now());
    if (kind === 'app') return { ...accounts.me(ctx, s), chave: opened.token };
    // Uma sessão que já existia neste navegador acaba aqui.
    try { const old = authenticate(ctx.db, readCookie(req), client, Date.now()); if (old.id !== s.id) closeSession(ctx.db, old.id, 'saida', Date.now()); } catch { /* não havia */ }
    setCookie(res, opened.token, client.long ? SESSION.long.idle : null);
    return accounts.me(ctx, s);
  }

  const token = kind === 'web' ? readCookie(req) : bearer(req);
  // Antes de ler o corpo: quem não entrou não ocupa memória.
  const s = authenticate(ctx.db, token, client, Date.now());
  const deliver = () => {
    if (!s.renewed || res.headersSent) return;
    if (kind === 'web') setCookie(res, s.renewed, s.long ? SESSION.long.idle : null);
    else res.setHeader('X-Nova-Chave', s.renewed);
  };
  deliver();
  if (!can(s.role, route.need)) {
    audit(ctx.db, 'acesso.negado', Date.now(), { org: s.orgId, account: s.accountId, session: s.id, ip, device: client.device, ok: false, detail: route.need });
    return fail(403, 'permissao', 'Sua função não permite fazer isso.');
  }
  const body = await read(route.limit);
  const now = Date.now();
  // De novo depois da espera: o aparelho pode ter sido removido, ou o banco restaurado, no meio do envio.
  if (!isOpen(ctx.db, s.id)) return fail(401, 'sessao', 'Entre novamente para continuar.');
  if (route.fresh && !accounts.isFresh(s, now)) return fail(403, 'confirmar', 'Confirme sua senha para continuar.');
  const out = await route.run({ ...call, s, body, now });
  if (url.pathname === '/v1/sair' || url.pathname === '/v1/conta/excluir') { if (kind === 'web') setCookie(res, '', null); } else deliver();
  return out;
}

/** Porta que o túnel publica na internet. Escuta só no próprio PC: ninguém chega a ela pela rede de casa. */
export function createApi(ctx: State): Server {
  const flood = floodGate();
  const server = createServer((req, res) => {
    let url: URL;
    try { url = new URL(req.url ?? '/', 'http://x'); } catch { res.writeHead(400).end(); return; }
    try {
      // Os arquivos do app ficam de fora da cota: a primeira abertura baixa dezenas deles.
      if (url.pathname.startsWith('/v1/')) flood(clientIp(req), Date.now());
    } catch (e) { secureHeaders(res); sendError(req, res, e, ctx.log); return; }
    if (!url.pathname.startsWith('/v1/')) {
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
      if (ctx.site) { ctx.site.serve(req, res, url.pathname); return; }
      const nonce = randomBytes(16).toString('base64');
      if (url.pathname === '/') sendPage(res, welcomePage(ctx.address(), nonce), nonce); else res.writeHead(404).end();
      return;
    }
    secureHeaders(res);
    ctx.meter.watch(res);
    answer(ctx, req, res, url).then((body) => sendJson(req, res, 200, body ?? {})).catch((e: unknown) => sendError(req, res, e, ctx.log));
  });
  server.headersTimeout = 15_000;
  server.requestTimeout = 120_000;
  // Teto modesto para um servidor de família: limita a memória de muitos envios grandes ao mesmo tempo.
  server.maxConnections = 64;
  return server;
}
