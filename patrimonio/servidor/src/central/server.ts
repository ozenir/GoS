import { randomUUID } from 'node:crypto';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { listBackups } from '../backup.ts';
import { MIGRATIONS } from '../db.ts';
import { ApiError, fail } from '../errors.ts';
import { setSettings } from '../guarda/ajustes.ts';
import { release } from '../guarda/risco.ts';
import { clientIp, deviceName, readCookie, readJson, secureHeaders, sendError, sendJson, setCookie } from '../http.ts';
import { floodGate } from '../limits.ts';
import { KEEP, LOCK, SESSION } from '../policy.ts';
import type { State } from '../state.ts';
import type { Site } from '../web.ts';
import * as act from './actions.ts';
import * as admins from './admins.ts';
import * as alerts from './alerts.ts';
import { trailSheet, usersSheet } from './export.ts';
import { readHealth } from './health.ts';
import { readGuard } from './guarda.ts';
import * as people from './people.ts';
import { CENTRAL, type CentralPermission } from './policy.ts';
import { type CentralEvent, readTrail, record, type TrailEntry, type TrailFilter, verify } from './trail.ts';

const COOKIE = '__Host-central';
interface Open { ctx: State; body: admins.Body; query: URLSearchParams; origin: admins.Origin; now: number }
interface Call extends Open { admin: admins.Admin }
/** `propria`: qualquer administrador, sobre si mesmo. `total`: só Super Admin. */
type Need = CentralPermission | 'propria' | 'total';
/** Toda rota diz quem pode chamá-la, e toda ação diz o que deixa na auditoria. Sem isso o TypeScript não aceita a rota. */
type Route =
  | { need: 'aberta'; run(c: Open): unknown; enters?: true }
  /** Consulta. Com `event`, abrir também fica registrado. */
  | { need: Need; see(c: Call): unknown; event?: CentralEvent }
  /** Ação: pede código recente, muda e registra juntos, ou nada. */
  | { need: Need; event: CentralEvent; act(c: Call): act.Done }
  /** Cuida do próprio registro, porque espera um cálculo ou usa outra conexão. */
  | { need: Need; fresh?: true; own(c: Call): unknown };

const ofAdmin = (r: { uid?: unknown }, detail: string | null = null, out?: unknown): act.Done => ({ kind: 'admin', target: String(r.uid), detail, out });
const filter = (q: URLSearchParams): TrailFilter => ({ antes: Number(q.get('antes')) || undefined, admin: q.get('admin') ?? undefined, alvo: q.get('alvo') ?? undefined, evento: q.get('evento') ?? undefined, falhas: q.get('falhas') === '1', de: Number(q.get('de')) || undefined, ate: Number(q.get('ate')) || undefined });
/** Os filtros da tela, mandados no corpo de uma exportação. */
const asQuery = (b: admins.Body) => new URLSearchParams(Object.entries(b).filter((e): e is [string, string] => typeof e[1] === 'string'));

export const ROUTES: Record<string, Route> = {
  'POST entrar': { need: 'aberta', enters: true, run: async ({ ctx, body, origin, now }) => ({ token: await admins.signIn(ctx, body, origin, now) }) },
  'POST convite': { need: 'aberta', run: ({ ctx, body, origin, now }) => admins.readInvite(ctx, body, origin, now) },
  'POST convite/aceitar': { need: 'aberta', enters: true, run: ({ ctx, body, origin, now }) => admins.acceptInvite(ctx, body, origin, now) },

  'GET eu': { need: 'propria', see: ({ ctx, admin }) => admins.describeAdmin(ctx, admin) },
  'POST sair': {
    need: 'propria', own: ({ ctx, admin, origin, now }) => {
      ctx.central.run('DELETE FROM central_sessoes WHERE id = ?', admin.sessionId);
      record(ctx.central, ctx.vault, 'saida', now, { admin: admin.id, ip: origin.ip, device: origin.device, request: origin.request });
    },
  },
  'POST confirmar': { need: 'propria', own: ({ ctx, admin, body, origin, now }) => admins.confirmAdmin(ctx, admin, body, origin, now) },
  'POST eu/senha': { need: 'propria', fresh: true, own: ({ ctx, admin, body, origin, now }) => admins.changeAdminPassword(ctx, admin, body, origin, now) },
  'POST eu/codigos': { need: 'propria', event: 'admin.codigos', act: ({ ctx, admin }) => ofAdmin({ uid: admin.uid }, null, admins.renewCodes(ctx, admin)) },

  'GET eu/avisos': { need: 'propria', see: ({ ctx, admin, now }) => alerts.readSubscription(ctx, admin, now) },
  'POST eu/avisos': { need: 'propria', event: 'admin.avisos', act: ({ ctx, admin, body, now }) => ofAdmin(admin, alerts.subscribe(ctx, admin, body, now)) },
  'POST eu/avisos/confirmar': { need: 'propria', own: ({ ctx, admin, body, origin, now }) => record(ctx.central, ctx.vault, 'admin.avisos', now, { admin: admin.id, ip: origin.ip, device: origin.device, request: origin.request, kind: 'admin', target: admin.uid, detail: alerts.confirmSubscription(ctx, admin, body, now) }) },
  /** Cada pessoa só recebe os alertas dos módulos que pode ver. */
  'GET alertas': { need: 'propria', see: ({ ctx, admin }) => alerts.listAlerts(ctx, admin) },
  'POST alertas/visto': { need: 'propria', event: 'alerta.visto', act: ({ ctx, admin, body, now }) => { const n = alerts.acknowledge(ctx, admin, body, now); return { kind: null, target: null, detail: n === 1 ? '1 alerta' : `${n} alertas` }; } },

  'GET visao': { need: 'visao:ver', see: ({ ctx, query, now }) => people.overview(ctx.central, query, now) },

  'GET usuarios': { need: 'usuarios:ver', see: ({ ctx, query, now }) => people.listUsers(ctx.central, query, now) },
  'POST usuarios/exportar': { need: 'usuarios:ver', event: 'usuario.exportado', act: ({ ctx, body, now }) => { const out = usersSheet(ctx.central, asQuery(body), now); return { kind: null, target: null, detail: out.linhas === 1 ? '1 linha' : `${out.linhas} linhas`, out }; } },
  'GET usuario': { need: 'usuarios:ver', event: 'usuario.consultado', see: ({ ctx, query, now }) => people.readUser(ctx.central, query.get('id') ?? '', now) },
  'POST usuario/situacao': { need: 'usuarios:agir', event: 'usuario.situacao', act: ({ ctx, body, now }) => act.setStanding(ctx, body, now) },
  'POST usuario/papel': { need: 'usuarios:agir', event: 'usuario.papel', act: ({ ctx, body, now }) => act.setUserRole(ctx, body, now) },
  'POST usuario/senha': { need: 'usuarios:agir', event: 'usuario.senha', act: ({ ctx, body, now }) => act.requestReset(ctx, body, now) },
  'POST usuario/excluir': { need: 'usuarios:excluir', event: 'usuario.exclusao', act: ({ ctx, body, now }) => act.scheduleErasure(ctx, body, now) },

  'GET familias': { need: 'familias:ver', see: ({ ctx, query }) => people.listFamilies(ctx.central, query) },
  'GET familia': { need: 'familias:ver', event: 'familia.consultada', see: ({ ctx, query, now }) => people.readFamily(ctx.central, query.get('id') ?? '', now) },
  'POST familia/criar': { need: 'familias:agir', event: 'familia.criada', act: ({ ctx, body, now }) => act.createFamily(ctx, body, now) },
  'POST familia/convite': { need: 'familias:agir', event: 'familia.convite', act: ({ ctx, body, now }) => act.inviteToFamily(ctx, body, now) },
  'POST familia/nome': { need: 'familias:agir', event: 'familia.nome', act: ({ ctx, body }) => act.renameFamily(ctx, body) },
  'POST familia/responsavel': { need: 'familias:agir', event: 'familia.responsavel', act: ({ ctx, body, now }) => act.setResponsible(ctx, body, now) },
  'POST familia/situacao': { need: 'familias:agir', event: 'familia.situacao', act: ({ ctx, body, now }) => act.setFamilyStanding(ctx, body, now) },
  'POST familia/adicionar': { need: 'familias:agir', event: 'familia.entrada', act: ({ ctx, body, now }) => act.addToFamily(ctx, body, now) },
  'POST familia/retirar': { need: 'familias:agir', event: 'familia.retirada', act: ({ ctx, body, now }) => act.removeFromFamily(ctx, body, now) },

  'GET sessoes': { need: 'sessoes:ver', event: 'sessoes.consultadas', see: ({ ctx, query, now }) => people.listAllSessions(ctx.central, query, now) },
  'POST sessao/encerrar': { need: 'sessoes:agir', event: 'sessao.encerrada', act: ({ ctx, body, now }) => act.endSession(ctx, body, now) },
  'POST usuario/sessoes': { need: 'sessoes:agir', event: 'usuario.sessoes', act: ({ ctx, body, now }) => act.endUserSessions(ctx, body, now) },

  'GET seguranca': { need: 'seguranca:ver', event: 'seguranca.consultada', see: ({ ctx, query, now }) => people.security(ctx.central, query, now) },
  'GET ia': { need: 'seguranca:ver', event: 'ia.consultada', see: ({ ctx, query, now }) => readGuard(ctx, query, now) },
  'POST ia/ajustes': { need: 'seguranca:agir', event: 'ia.ajustada', act: ({ ctx, body }) => ({ kind: null, target: null, detail: setSettings(ctx.central, body) }) },
  'POST ia/liberar': {
    need: 'seguranca:agir', event: 'ia.liberada', act: ({ ctx, body, now }) => {
      const uid = typeof body.id === 'string' ? ctx.central.get('SELECT uid FROM contas WHERE uid = ?', body.id)?.uid : undefined;
      if (uid === undefined) return fail(404, 'conta', 'Conta não encontrada.');
      release(ctx, String(uid), now);
      return { kind: 'usuario', target: String(uid) };
    },
  },
  'GET auditoria': { need: 'auditoria:ver', event: 'auditoria.consultada', see: ({ ctx, query }) => readTrail(ctx.central, filter(query)) },
  'POST auditoria/exportar': { need: 'auditoria:ver', event: 'auditoria.exportada', act: ({ ctx, body, now }) => { const out = trailSheet(ctx.central, filter(asQuery(body)), now); return { kind: null, target: null, detail: out.linhas === 1 ? '1 linha' : `${out.linhas} linhas`, out }; } },
  'GET auditoria/conferir': { need: 'auditoria:ver', see: ({ ctx }) => verify(ctx.central, ctx.vault) },

  'GET admins': { need: 'total', see: ({ ctx, now }) => admins.listAdmins(ctx, now) },
  'POST admin/convidar': { need: 'total', event: 'admin.convidado', act: ({ ctx, admin, body, now }) => ({ kind: 'admin', target: null, detail: body.total === true ? 'super admin' : 'administrador', out: admins.inviteAdmin(ctx, admin, body, now) }) },
  'POST admin/permissoes': { need: 'total', event: 'admin.permissoes', act: ({ ctx, admin, body }) => { const t = admins.otherAdmin(ctx.central, admin, body.id); return ofAdmin(t, admins.setPermissions(ctx, t, body)); } },
  'POST admin/bloquear': { need: 'total', event: 'admin.bloqueado', act: ({ ctx, admin, body, now }) => { const t = admins.otherAdmin(ctx.central, admin, body.id); admins.setAdminBlocked(ctx, t, true, now); return ofAdmin(t); } },
  'POST admin/liberar': { need: 'total', event: 'admin.liberado', act: ({ ctx, admin, body, now }) => { const t = admins.otherAdmin(ctx.central, admin, body.id); admins.setAdminBlocked(ctx, t, false, now); return ofAdmin(t); } },
  'POST admin/remover': { need: 'total', event: 'admin.removido', act: ({ ctx, admin, body, now }) => { const t = admins.otherAdmin(ctx.central, admin, body.id); admins.removeAdmin(ctx, t, now); return ofAdmin(t); } },
  'POST admin/refazer': {
    need: 'total', event: 'admin.convidado', act: ({ ctx, admin, body, now }) => {
      const t = admins.otherAdmin(ctx.central, admin, body.id);
      return ofAdmin(t, 'refazer senha e autenticador', { caminho: admins.createAdminInvite(ctx, now, { by: admin.id, total: !!t.total, permissions: JSON.parse(String(t.permissoes)) as CentralPermission[], target: Number(t.id) }) });
    },
  },
  'POST admin/sessoes': {
    need: 'total', event: 'admin.sessoes', act: ({ ctx, admin, body }) => {
      const t = body.id === admin.uid ? { uid: admin.uid, id: admin.id } : admins.otherAdmin(ctx.central, admin, body.id);
      const n = ctx.central.run('DELETE FROM central_sessoes WHERE admin_id = ? AND id <> ?', Number(t.id), admin.sessionId);
      return ofAdmin(t, `${n} encerradas`, { encerradas: n });
    },
  },

  'GET saude': { need: 'sistema:ver', see: ({ ctx, query, now }) => readHealth(ctx, query, now) },
  'GET sistema': {
    need: 'sistema:ver', see: ({ ctx, now }) => {
      const copies = listBackups(ctx.backupDir);
      return {
        versao: ctx.version, banco: MIGRATIONS.length, endereco: ctx.address(), central: ctx.centralAddress(), correio: ctx.mail.ready(), problema: ctx.lastProblem, segundaPasta: ctx.mirrorDir() !== '', chaveDesde: ctx.recoverySince(),
        backups: copies.slice(0, 10).map(({ nome, dia, bytes, quando }) => ({ nome, dia, bytes, quando })), totalBackups: copies.length, agora: now,
        prazos: { app: SESSION, central: CENTRAL, guarda: KEEP, tentativas: { app: LOCK.pair.free } },
      };
    },
  },
  'POST sistema/backup': {
    need: 'sistema:agir', fresh: true, own: ({ ctx, admin, origin, now }) => {
      const nome = ctx.backupNow(now);
      record(ctx.central, ctx.vault, 'sistema.backup', now, { admin: admin.id, ip: origin.ip, device: origin.device, request: origin.request, detail: nome });
      return { nome };
    },
  },
};

/**
 * Só duas portas de entrada: este PC, ou a rede privada do Tailscale. O túnel privado escreve quem está chamando; o
 * público, que serve o app da família, não escreve. Se alguém publicar esta porta na internet por engano, ela não abre.
 */
function assertPrivate(ctx: State, req: IncomingMessage): string {
  const h = req.headers;
  const refuse = () => fail(403, 'origem', 'Pedido recusado.');
  const port = req.socket.localPort;
  if (h['x-forwarded-for'] === undefined && h['x-forwarded-host'] === undefined && h['x-forwarded-proto'] === undefined) {
    // Conferir o nome impede que um site aberto neste PC se passe por "localhost".
    return [`localhost:${port}`, `127.0.0.1:${port}`].includes(h.host ?? '') ? `http://${h.host}` : refuse();
  }
  const address = ctx.centralAddress();
  const host = String(h['x-forwarded-host'] ?? h.host ?? '');
  return address && `https://${host}` === address && h['tailscale-user-login'] && h['tailscale-funnel-request'] === undefined ? address : refuse();
}
function assertOwnPage(req: IncomingMessage, self: string): void {
  const { origin } = req.headers;
  const site = req.headers['sec-fetch-site'];
  if (req.headers['x-central'] !== '1' || (origin === undefined ? req.method === 'POST' : origin !== self) || (site !== undefined && site !== 'same-origin')) fail(403, 'origem', 'Pedido recusado.');
}

/** Sobre quem é o pedido, quando ele diz. Só um identificador: nada mais do que foi digitado vai para a auditoria. */
function subject(name: string, id: unknown): Pick<TrailEntry, 'kind' | 'target'> {
  const kind = (['usuario', 'familia', 'admin'] as const).find((k) => name.split(' ')[1].startsWith(k));
  return kind && typeof id === 'string' && /^[\w-]{1,40}$/.test(id) ? { kind, target: id } : {};
}

async function answer(ctx: State, req: IncomingMessage, res: ServerResponse, url: URL, origin: admins.Origin): Promise<unknown> {
  const name = `${req.method} ${url.pathname.slice('/admin/api/'.length)}`;
  const route = Object.hasOwn(ROUTES, name) ? ROUTES[name] : undefined;
  if (!route) return fail(404, 'rota', 'Endereço não encontrado.');
  const db = ctx.central;
  const read = async (): Promise<admins.Body> => (req.method === 'POST' ? readJson(req, 8_000) : {});
  if (route.need === 'aberta') {
    const out = await (route as Extract<Route, { need: 'aberta' }>).run({ ctx, body: await read(), query: url.searchParams, origin, now: Date.now() });
    if (!('enters' in route)) return out;
    // Sem prazo no cookie: ele some com o navegador. O prazo que vale é o do servidor.
    const { token, ...rest } = out as { token: string };
    setCookie(res, token, null, COOKIE);
    return { ...rest, eu: admins.describeAdmin(ctx, admins.authenticateAdmin(ctx, token, Date.now())) };
  }
  const admin = admins.authenticateAdmin(ctx, readCookie(req, COOKIE), Date.now());
  const note = { admin: admin.id, ip: origin.ip, device: origin.device, request: origin.request };
  const allowed = route.need === 'propria' || admin.total || (route.need !== 'total' && admin.permissions.includes(route.need));
  if (!allowed) {
    record(db, ctx.vault, 'acesso.negado', Date.now(), { ...note, ok: false, detail: name });
    return fail(403, 'permissao', 'Você não tem permissão para isso.');
  }
  const body = await read();
  const now = Date.now();
  // De novo depois da espera: o acesso pode ter sido retirado no meio do envio.
  if (!admins.isAdminOpen(ctx.central, admin)) return fail(401, 'sessao', 'Sua sessão terminou. Entre de novo.');
  const call: Call = { ctx, body, query: url.searchParams, origin, now, admin };
  const fresh = () => { if (!admins.isAdminFresh(admin, now)) fail(403, 'confirmar', 'Confirme com um código do autenticador.'); };
  if ('see' in route) {
    const out = route.see(call);
    if (route.event && !url.searchParams.has('antes') && Number(url.searchParams.get('pagina') ?? 1) === 1) {
      record(ctx.central, ctx.vault, route.event, now, { ...note, ...subject(name, url.searchParams.get('id')) });
    }
    return out;
  }
  if ('act' in route) {
    fresh();
    try {
      return ctx.central.atomic(() => {
        const done = route.act(call);
        record(ctx.central, ctx.vault, route.event, now, { ...note, kind: done.kind, target: done.target, detail: done.detail });
        return done.out;
      });
    } catch (e) {
      record(ctx.central, ctx.vault, route.event, now, { ...note, ok: false, ...subject(name, body.id), detail: e instanceof ApiError ? e.code : 'erro interno' });
      throw e;
    }
  }
  if (route.fresh) fresh();
  const out = await route.own(call);
  if (name === 'POST sair') setCookie(res, '', null, COOKIE);
  return out;
}

/** Porta própria, que o túnel público não alcança. Sem os arquivos da tela, só a API responde. */
export function createCentral(ctx: State, site: Site | null): Server {
  const flood = floodGate();
  const server = createServer((req, res) => {
    const request = randomUUID().slice(0, 13);
    res.setHeader('X-Pedido', request);
    const refuse = (e: unknown) => { if (!(e instanceof ApiError)) ctx.meter.fault(); secureHeaders(res); sendError(req, res, e, (m) => ctx.log(`central ${request}: ${m}`)); };
    try {
      const url = new URL(req.url ?? '/', 'http://x');
      flood(clientIp(req), Date.now());
      const self = assertPrivate(ctx, req);
      if (url.pathname.startsWith('/admin/api/')) {
        assertOwnPage(req, self);
        secureHeaders(res);
        answer(ctx, req, res, url, { ip: clientIp(req), device: deviceName(req.headers['x-aparelho']), request }).then((b) => sendJson(req, res, 200, b ?? {})).catch(refuse);
        return;
      }
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
      if (url.pathname === '/' || url.pathname === '/admin') { secureHeaders(res); res.writeHead(302, { Location: '/admin/' }).end(); return; }
      if (!site || !url.pathname.startsWith('/admin/')) fail(404, 'rota', 'Endereço não encontrado.');
      site!.serve(req, res, url.pathname.slice('/admin'.length));
    } catch (e) { refuse(e); }
  });
  server.headersTimeout = 15_000;
  server.requestTimeout = 30_000;
  server.maxConnections = 50;
  return server;
}
