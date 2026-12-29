import { randomBytes } from 'node:crypto';
import { accessSync, constants, mkdirSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { isAbsolute } from 'node:path';
import { createCode, devices } from './auth.ts';
import { listBackups } from './backup.ts';
import { ApiError, fail } from './errors.ts';
import { readJson, sendError, sendJson, sendPage } from './http.ts';
import { panelPage } from './pages.ts';
import { backupPath, type State } from './state.ts';

/** Tudo o que o painel mostra. A chave de recuperação só vai quando a pessoa pede. */
function snapshot(ctx: State) {
  const { db } = ctx;
  return {
    versao: ctx.version, endereco: ctx.address(), problema: ctx.lastProblem, segundaPasta: ctx.mirrorDir(), pasta: ctx.backupDir,
    contas: db.all('SELECT id, usuario, espaco_id FROM contas ORDER BY id').map((c) => ({
      id: Number(c.id), usuario: String(c.usuario), aparelhos: devices(db, Number(c.id)),
      registros: Number(db.get('SELECT COUNT(*) AS n FROM registros WHERE espaco_id = ? AND valor IS NOT NULL', Number(c.espaco_id))?.n),
    })),
    backups: listBackups(ctx.backupDir),
  };
}

const ACTIONS: Record<string, (ctx: State, b: Record<string, unknown>) => unknown> = {
  '/convite': (ctx) => ({ codigo: createCode(ctx.db, null, Date.now()) }),
  '/senha': (ctx, b) => (typeof b.conta === 'number' && ctx.db.get('SELECT 1 FROM contas WHERE id = ?', b.conta)
    ? { codigo: createCode(ctx.db, b.conta, Date.now()) } : fail(404, 'conta', 'Conta não encontrada.')),
  '/aparelho': (ctx, b) => { ctx.db.run('DELETE FROM sessoes WHERE id = ?', String(b.id)); return {}; },
  '/chave': (ctx) => ({ chave: ctx.recoveryKey }),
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
export function createPanel(ctx: State, port: number): Server {
  const hosts = new Set([`localhost:${port}`, `127.0.0.1:${port}`]);
  return createServer((req, res) => {
    const answer = async (): Promise<unknown> => {
      // Um site aberto neste PC não pode usar o painel: nem fingindo ser "localhost", nem enviando formulários.
      if (!hosts.has(req.headers.host ?? '')) return fail(403, 'origem', 'Abra o painel por http://localhost.');
      const path = (req.url ?? '/').split('?')[0];
      if (req.method === 'GET' && path === '/estado') return snapshot(ctx);
      const action = req.method === 'POST' ? ACTIONS[path] : undefined;
      if (!action) return Promise.reject(new ApiError(404, 'rota', 'Endereço não encontrado.'));
      if (req.headers['x-painel'] !== '1') return fail(403, 'origem', 'Pedido recusado.');
      return action(ctx, await readJson(req, 8_000));
    };
    if (req.method === 'GET' && req.url === '/' && hosts.has(req.headers.host ?? '')) {
      const nonce = randomBytes(16).toString('base64');
      sendPage(res, panelPage(ctx.address(), nonce), nonce);
      return;
    }
    answer().then((b) => sendJson(req, res, 200, b)).catch((e: unknown) => sendError(req, res, e, ctx.log));
  });
}
