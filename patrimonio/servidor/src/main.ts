import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createApi } from './api.ts';
import { createPanel } from './panel.ts';
import { openState } from './state.ts';

const port = Number(process.env.PATRIMONIO_PORTA ?? 8787);
const panelPort = Number(process.env.PATRIMONIO_PAINEL ?? 8788);
const dir = resolve(process.argv[2] ?? 'dados');
const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string };

const state = openState(dir, version);
const servers = [createApi(state).listen(port, '127.0.0.1'), createPanel(state, panelPort).listen(panelPort, '127.0.0.1')];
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

const stop = () => {
  servers.forEach((s) => { s.close(); s.closeAllConnections(); });
  state.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
