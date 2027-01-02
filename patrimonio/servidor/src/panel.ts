import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { accessSync, constants, mkdirSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { isAbsolute } from 'node:path';
import { createInvite, createResetCode } from './accounts.ts';
import { audit, auditOfServer } from './audit.ts';
import { createAdminInvite, supers } from './central/admins.ts';
import { record } from './central/trail.ts';
import { listBackups } from './backup.ts';
import { lastId } from './db.ts';
import { ApiError, fail } from './errors.ts';
import { readJson, secureHeaders, sendError, sendJson, sendPage } from './http.ts';
import { panelPage } from './pages.ts';
import { sha } from './sessions.ts';
import { backupPath, type State } from './state.ts';

/** Tudo o que o painel mostra. A chave de recuperação só vai quando a pessoa pede. */
function snapshot(ctx: State) {
  const { db } = ctx;
  return {
    versao: ctx.version, endereco: ctx.address(), problema: ctx.lastProblem, segundaPasta: ctx.mirrorDir(), pasta: ctx.backupDir, correio: ctx.mail.summary(), ia: { estado: ctx.brain.state(), modelo: ctx.brain.model(), problema: ctx.brain.problem() },
    contas: db.all('SELECT c.id, c.usuario, c.papel, c.bloqueada, c.espaco_id, c.email, c.email_em, o.nome FROM contas c JOIN organizacoes o ON o.id = c.organizacao_id ORDER BY o.id, c.id').map((c) => ({
      id: Number(c.id), usuario: String(c.usuario), papel: String(c.papel), bloqueada: c.bloqueada !== null, organizacao: String(c.nome), email: c.email === null ? 'sem e-mail' : c.email_em === null ? 'e-mail não confirmado' : 'e-mail confirmado',
      aparelhos: Number(db.get('SELECT COUNT(*) AS n FROM sessoes WHERE conta_id = ? AND encerrada IS NULL', Number(c.id))?.n),
      registros: Number(db.get('SELECT COUNT(*) AS n FROM registros WHERE espaco_id = ? AND valor IS NOT NULL', Number(c.espaco_id))?.n),
    })),
    central: { endereco: ctx.centralAddress(), supers: db.all('SELECT uid, usuario, bloqueada FROM central_admins WHERE total = 1 AND removida IS NULL ORDER BY id').map((a) => ({ id: String(a.uid), usuario: String(a.usuario), bloqueado: a.bloqueada !== null })) },
    eventos: auditOfServer(db).eventos.slice(0, 12),
    backups: listBackups(ctx.backupDir),
  };
}

function newOrg(ctx: State, name: string): number {
  ctx.db.run('INSERT INTO organizacoes (uid, nome, criada) VALUES (?, ?, ?)', randomUUID(), name, Date.now());
  return lastId(ctx.db);
}
/** O primeiro convite de uma organização cria quem a administra; os outros, contas comuns. */
function invite(ctx: State, org: number): { codigo: string } {
  const role = ctx.db.get("SELECT 1 FROM contas WHERE organizacao_id = ? AND papel = 'administrador'", org) ? 'usuario' : 'administrador';
  const codigo = createInvite(ctx.db, org, role, Date.now());
  audit(ctx.db, 'convite.criado', Date.now(), { org, detail: `${role}, pelo painel` });
  return { codigo };
}

const ACTIONS: Record<string, (ctx: State, b: Record<string, unknown>) => unknown> = {
  '/convite': (ctx) => invite(ctx, Number(ctx.db.get('SELECT MIN(id) AS id FROM organizacoes')?.id ?? 0) || newOrg(ctx, 'Minha família')),
  '/organizacao': (ctx, b) => {
    const nome = typeof b.nome === 'string' ? b.nome.trim().slice(0, 60) : '';
    return invite(ctx, newOrg(ctx, nome || fail(400, 'nome', 'Informe o nome da organização.')));
  },
  '/senha': (ctx, b) => {
    const a = typeof b.conta === 'number' ? ctx.db.get('SELECT id, organizacao_id FROM contas WHERE id = ?', b.conta) : undefined;
    if (!a) return fail(404, 'conta', 'Conta não encontrada.');
    audit(ctx.db, 'senha.pedida', Date.now(), { org: Number(a.organizacao_id), target: Number(a.id), detail: 'código do painel' });
    return { codigo: createResetCode(ctx.db, Number(a.id), Date.now()) };
  },
  /** O primeiro Super Admin, ou um que perdeu o autenticador. Só quem está neste PC, com a chave do painel, chega aqui. */
  '/central': (ctx, b) => {
    const now = Date.now();
    const t = typeof b.id === 'string' ? ctx.db.get('SELECT id, uid FROM central_admins WHERE uid = ? AND total = 1 AND removida IS NULL', b.id) ?? fail(404, 'admin', 'Super Admin não encontrado.') : undefined;
    if (!t && supers(ctx.db)) return fail(409, 'central', 'Já existe um Super Admin. Ele convida os outros pela Central.');
    const caminho = createAdminInvite(ctx, now, { total: true, permissions: [], target: t && Number(t.id) });
    record(ctx.db, ctx.vault, 'admin.convidado', now, { kind: 'admin', target: t ? String(t.uid) : null, detail: t ? 'recuperação, pelo painel do PC' : 'primeiro Super Admin, pelo painel do PC' });
    return { caminho };
  },
  '/correio': async (ctx, b) => { await ctx.mail.configure(b); audit(ctx.db, 'correio.alterado', Date.now()); return {}; },
  '/ia': async (ctx, b) => {
    ctx.brain.setOn(b.ligada === true);
    if (b.ligada !== true) return {};
    await ctx.brain.wake().catch(() => fail(503, 'ia', `A IA não abriu: ${ctx.brain.problem() || 'não está instalada'}.`));
    const t = Date.now();
    await ctx.brain.chat([{ role: 'user', content: 'Responda só com a palavra: pronto' }], { max: 12 });
    return { segundos: Math.round((Date.now() - t) / 100) / 10 };
  },
  '/chave': (ctx) => ({ chave: ctx.recoveryKey }),
  '/chave/trocar': (ctx) => {
    const done = ctx.rotateRecovery();
    audit(ctx.db, 'chave.trocada', Date.now());
    record(ctx.db, ctx.vault, 'chave.trocada', Date.now(), { detail: done.refeitos === 1 ? '1 backup refeito' : `${done.refeitos} backups refeitos` });
    return { chave: ctx.recoveryKey, ...done };
  },
  '/backup': (ctx) => ({ nome: ctx.backupNow(Date.now()) }),
  '/pasta': (ctx, b) => {
    const dir = typeof b.pasta === 'string' ? b.pasta.trim() : '';
    if (dir) {
      if (!isAbsolute(dir)) fail(400, 'pasta', 'Informe o caminho completo da pasta.');
      try { mkdirSync(dir, { recursive: true }); accessSync(dir, constants.W_OK); } catch { fail(400, 'pasta', 'O servidor não consegue gravar nessa pasta.'); }
    }
    ctx.setMirrorDir(dir);
    if (dir) ctx.backupNow(Date.now());
    return {};
  },
  '/restaurar': (ctx, b) => { ctx.restore(backupPath(ctx, b.nome), typeof b.chave === 'string' ? b.chave.trim() : '', Date.now()); return {}; },
};

/** Painel do dono do PC. Porta separada, que o túnel não publica. */
export function createPanel(ctx: State, port: number, centralPort = 8789): Server {
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  return createServer((req, res) => {
    const path = (req.url ?? '/').split('?')[0];
    const answer = async (): Promise<unknown> => {
      // Um site aberto neste PC não pode usar o painel fingindo ser "localhost".
      if (!hosts.has(req.headers.host ?? '')) return fail(403, 'origem', 'Abra o painel por http://localhost.');
      // A chave está no atalho de quem instalou: outro usuário do Windows, ou outro site, não a tem. Comparada pela impressão, em tempo constante.
      if (!timingSafeEqual(Buffer.from(sha(String(req.headers['x-painel'] ?? ''))), Buffer.from(sha(ctx.panelKey)))) return fail(403, 'chave', 'Abra o painel pelo atalho "Painel do Patrimonio", na área de trabalho.');
      if (req.method === 'GET' && path === '/estado') return snapshot(ctx);
      const action = req.method === 'POST' && Object.hasOwn(ACTIONS, path) ? ACTIONS[path] : undefined;
      if (!action) throw new ApiError(404, 'rota', 'Endereço não encontrado.');
      return action(ctx, await readJson(req, 8_000));
    };
    if (req.method === 'GET' && path === '/' && hosts.has(req.headers.host ?? '')) {
      const nonce = randomBytes(16).toString('base64');
      sendPage(res, panelPage(ctx.address(), nonce, centralPort), nonce);
      return;
    }
    secureHeaders(res);
    answer().then((b) => sendJson(req, res, 200, b)).catch((e: unknown) => sendError(req, res, e, ctx.log));
  });
}
