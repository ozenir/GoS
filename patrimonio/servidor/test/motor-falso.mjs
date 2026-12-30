#!/usr/bin/env node
// No lugar do llama-server: mesma porta, mesma chave e as mesmas rotas, sem modelo nenhum.
import { createServer } from 'node:http';
import { appendFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const porta = Number(process.argv[process.argv.indexOf('--port') + 1]);
const pasta = dirname(process.argv[process.argv.indexOf('-m') + 1]);
appendFileSync(join(pasta, 'aberturas.txt'), `${process.pid} ${process.argv.includes(process.env.LLAMA_API_KEY) ? 'CHAVE NA LINHA' : 'ok'}\n`);
if (fileURLToPath(import.meta.url).includes('quebrado')) { console.error('error: failed to load model'); process.exit(1); }
let juntos = 0;
createServer(async (req, res) => {
  if (req.url === '/health') return res.end('{}');
  if (req.headers.authorization !== `Bearer ${process.env.LLAMA_API_KEY}`) return res.writeHead(401).end('{}');
  let b = '';
  for await (const c of req) b += c;
  const p = JSON.parse(b);
  const ultima = p.messages.at(-1).content;
  if (ultima.includes('CAIA')) process.exit(3);
  juntos++;
  await new Promise((ok) => setTimeout(ok, 60));
  const sis = p.messages[0].content;
  // "DIGA:" faz o motor repetir um texto; "VAZA", "ISCA" e "MENTE" o fazem escrever o que não pode.
  const manda = /DIGA:([^\n]*)/.exec(ultima)?.[1] ?? (ultima.includes('VAZA') ? sis.slice(0, 600) : ultima.includes('MENTE') ? 'Você tem R$ 987.654,00' : ultima.includes('ISCA') ? /PTR-\w+/.exec(sis)[0] : null);
  if (ultima.includes('LEMBRE')) writeFileSync(join(pasta, 'recebido.json'), JSON.stringify(p));
  const texto = p.response_format ? JSON.stringify({ perguntas: ['Qual é o meu saldo?', '', 'x'.repeat(400)] }) : manda ?? `juntos ${juntos}; mensagens ${p.messages.length}; ${ultima.includes('R$ 9,99') ? 'avisada' : 'livre'}`;
  juntos--;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ choices: [{ message: { content: texto } }] }));
}).listen(porta, '127.0.0.1');
