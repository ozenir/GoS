// Volta o banco uma versão, com o servidor parado: node src/desfazer.ts <pasta de dados>. Faz um backup antes.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { undoLast, versionOf } from './db.ts';
import { openState } from './state.ts';

const dir = resolve(process.argv[2] ?? 'dados');
const file = join(dir, 'patrimonio.db');
if (!existsSync(file)) throw new Error(`não há banco em ${dir}`);
const before = versionOf(file);
if (before < 3) { console.log('O banco já está na versão anterior à Central. Nada a desfazer.'); process.exit(0); }
const state = openState(dir, 'desfazer');
const backup = state.backupNow(Date.now(), `-versao${before}`);
state.close();
console.log(`Backup feito: ${backup}`);
console.log(`Banco da versão ${before} para a ${undoLast(file)}. Agora abra o instalador da versão anterior do servidor.`);
