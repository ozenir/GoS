// Volta o banco uma versão, com o servidor parado: node src/desfazer.ts <pasta de dados>. Faz um backup antes.
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { MIGRATIONS, undoLast, versionOf } from './db.ts';
import { openState } from './state.ts';

const dir = resolve(process.argv[2] ?? 'dados');
const file = join(dir, 'patrimonio.db');
if (!existsSync(file)) throw new Error(`não há banco em ${dir}`);
const before = versionOf(file);
// Só a última versão: rodar duas vezes não pode levar a Central junto.
if (before < MIGRATIONS.length) { console.log('O banco já está na versão anterior. Nada a desfazer.'); process.exit(0); }
const state = openState(dir, 'desfazer');
const backup = state.backupNow(Date.now(), `-versao${before}`);
state.close();
console.log(`Backup feito: ${backup}`);
console.log(`Banco da versão ${before} para a ${undoLast(file)}. Agora abra o instalador da versão anterior do servidor.`);
