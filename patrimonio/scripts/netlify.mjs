// Prepara dist/ (saída de `expo export -p web`) para o Netlify e gera patrimonio-netlify.zip.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { zipSync } from 'fflate';

const dist = 'dist';
const files = () => readdirSync(dist, { recursive: true }).map((f) => join(dist, f)).filter((f) => statSync(f).isFile());
const web = (f) => `/${relative(dist, f).split('\\').join('/')}`;

// O Netlify descarta pastas chamadas node_modules, e as fontes saem dentro de uma. Colchetes e "+" viram texto comum.
renameSync(join(dist, 'assets/node_modules'), join(dist, 'assets/pacotes'));
for (const f of files()) if (/[[\]+]/.test(f)) renameSync(f, f.replace(/[[\]+]/g, '_'));
for (const f of files().filter((x) => /\.(js|html)$/.test(x))) {
  const before = readFileSync(f, 'utf8');
  const after = before
    .replaceAll('/assets/node_modules/', '/assets/pacotes/')
    .replace(/\/_expo\/static\/js\/web\/[^"'\s]+?\.js/g, (p) => p.replace(/[[\]+]/g, '_'));
  if (after !== before) writeFileSync(f, after);
}

const cached = files().map(web).filter((p) => /^\/_expo\/|\.ttf$|\.webp$|^\/(manifest\.json|apple-touch-icon\.png)$/.test(p)).sort();
const version = createHash('sha256');
for (const f of files().sort()) version.update(web(f)).update(readFileSync(f));
const sw = join(dist, 'sw.js');
writeFileSync(sw, readFileSync(sw, 'utf8')
  .replace("VERSAO = 'dev'", `VERSAO = '${version.digest('hex').slice(0, 12)}'`)
  .replace('ARQUIVOS = []', `ARQUIVOS = ${JSON.stringify(['/', ...cached])}`));

const zip = zipSync(Object.fromEntries(files().map((f) => [web(f).slice(1), new Uint8Array(readFileSync(f))])));
writeFileSync('patrimonio-netlify.zip', zip);
console.log(`patrimonio-netlify.zip: ${files().length} arquivos, ${(zip.length / 1e6).toFixed(1)} MB`);
