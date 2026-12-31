// Gera patrimonio-servidor-windows.zip: programa, app (dist/, feito por `npm run netlify`), instalador e instruções. O Node é baixado pelo instalador, com o SHA-256 conferido.
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { zipSync } from 'fflate';

if (!existsSync('admin/dist/index.html')) throw new Error('Rode `npm run central` antes: o servidor também entrega a Central.');
if (!existsSync('dist/index.html')) throw new Error('Rode `npm run netlify` antes: o servidor também entrega o app.');
const out = {};
const add = (as, bytes) => { out[`Servidor do Patrimonio/${as}`] = new Uint8Array(bytes); };
const tree = (from, to) => { for (const f of readdirSync(from, { recursive: true })) if (statSync(join(from, f)).isFile()) add(`${to}/${f.split('\\').join('/')}`, readFileSync(join(from, f))); };
// O Windows lê .bat com CRLF e o PowerShell 5 só entende acentos em UTF-8 com BOM.
const text = (f, bom) => Buffer.from((bom ? '\uFEFF' : '') + readFileSync(f, 'utf8').replace(/\r?\n/g, '\r\n'));

for (const f of ['instalar.bat', 'instalar-ia.bat', 'desinstalar.bat']) add(f, text(`servidor/windows/${f}`, false));
add('LEIA-ME.txt', text('servidor/windows/LEIA-ME.txt', true));
for (const f of ['voltar-versao.bat', 'remover-ia.bat']) add(`arquivos/windows/${f}`, text(`servidor/windows/${f}`, false));
for (const f of ['instalar.ps1', 'instalar-ia.ps1', 'desinstalar.ps1', 'voltar-versao.ps1', 'parar.ps1']) add(`arquivos/windows/${f}`, text(`servidor/windows/${f}`, true));
tree('servidor/src', 'arquivos/src');
tree('dist', 'arquivos/web');
tree('admin/dist', 'arquivos/central');
delete out['Servidor do Patrimonio/arquivos/web/_headers']; // é do Netlify; aqui quem manda os cabeçalhos é src/web.ts
for (const f of ['package.json', 'LICENSE']) add(`arquivos/node_modules/nodemailer/${f}`, readFileSync(`node_modules/nodemailer/${f}`));
for (const d of ['esm', 'well-known']) tree(`node_modules/nodemailer/dist/${d}`, `arquivos/node_modules/nodemailer/dist/${d}`);
add('arquivos/package.json', readFileSync('servidor/package.json'));
for (const f of ['package.json', 'README.md', 'dist/qrcode.mjs']) add(`arquivos/node_modules/qrcode-generator/${f}`, readFileSync(`node_modules/qrcode-generator/${f}`));

const zip = zipSync(out);
writeFileSync('patrimonio-servidor-windows.zip', zip);
console.log(`patrimonio-servidor-windows.zip: ${Object.keys(out).length} arquivos, ${(zip.length / 1e3).toFixed(0)} KB`);
