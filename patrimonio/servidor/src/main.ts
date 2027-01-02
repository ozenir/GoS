import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { createApi } from './api.ts';
import { createCentral } from './central/server.ts';
import { openWatch } from './central/watch.ts';
import { createPanel } from './panel.ts';
import { openState } from './state.ts';
import { CENTRAL_CSP, openSite } from './web.ts';

const port = Number(process.env.PATRIMONIO_PORTA ?? 8787);
const panelPort = Number(process.env.PATRIMONIO_PAINEL ?? 8788);
const centralPort = Number(process.env.PATRIMONIO_CENTRAL ?? 8789);
const dir = resolve(process.argv[2] ?? 'dados');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

// Instalado, o app fica em ../web; no repositório, na saída de `npm run netlify`.
const pages = (...places: string[]) => places.map((p) => fileURLToPath(new URL(p, import.meta.url))).find((p) => existsSync(resolve(p, 'index.html')));
const site = pages('../web', '../../dist');
const centralSite = pages('../central', '../../admin/dist');
if (typeof crypto.argon2 !== 'function') throw new Error('O servidor precisa do Node 24.7 ou mais novo.');
// Gravado pelo instalador da IA, ao lado do programa: a conta do servidor lê, mas não muda.
const state = openState(dir, version, site, process.env.PATRIMONIO_IA ?? fileURLToPath(new URL('../ia/ia.json', import.meta.url)));
const servers = [createApi(state).listen(port, '127.0.0.1'), createPanel(state, panelPort, centralPort).listen(panelPort, '127.0.0.1'),
  createCentral(state, centralSite ? openSite(centralSite, CENTRAL_CSP) : null).listen(centralPort, '127.0.0.1')];
for (const s of servers) {
  s.on('error', (e: NodeJS.ErrnoException) => {
    state.log(e.code === 'EADDRINUSE' ? 'a porta já está em uso: há outro servidor aberto' : `erro ao abrir a porta: ${e.code}`);
    process.exit(1);
  });
}
state.log(`servidor ${version} iniciado`);

const daily = () => state.daily(Date.now());
setTimeout(daily, 5_000);
setInterval(daily, 15 * 60_000);
const watch = openWatch(state);
setTimeout(() => void watch.tick(Date.now()), 8_000);
setInterval(() => void watch.tick(Date.now()), 60_000);

const stop = () => {
  servers.forEach((s) => { s.close(); s.closeAllConnections(); });
  state.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
