import qrcode from 'qrcode-generator';
import { escapeHtml } from './http.ts';

const CSS = `
:root{color-scheme:light dark;--bg:#f4f4f7;--card:#fff;--ink:#101014;--dim:#5c5c66;--line:#e6e6ec;--accent:#1019ff;--ok:#1c7c36;--bad:#c62828;--soft:#eeeef3}
@media(prefers-color-scheme:dark){:root{--bg:#0b0b0f;--card:#1a1a1f;--ink:#f5f5f7;--dim:#a5a5b0;--line:#2c2c34;--accent:#8c9bff;--ok:#5fcf7c;--bad:#ff8a80;--soft:#26262d}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif}
main{max-width:760px;margin:0 auto;padding:40px 20px 64px;display:grid;gap:20px}
h1{font-size:30px;line-height:1.2;margin:0}h2{font-size:19px;margin:0 0 4px}p{margin:0;color:var(--dim)}
section{background:var(--card);border-radius:22px;padding:24px;display:grid;gap:14px}
.big{font:600 22px/1.3 ui-monospace,Consolas,monospace;word-break:break-all;color:var(--ink)}
.row{display:flex;gap:12px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-top:14px;flex-wrap:wrap}
.row>div{min-width:0;flex:1 1 220px}.row b{display:block;font-weight:600}.row span{color:var(--dim);font-size:14px}
button{font:inherit;font-weight:600;font-size:15px;border:0;border-radius:14px;padding:0 18px;min-height:44px;background:var(--soft);color:var(--ink);cursor:pointer}
button.main{background:var(--ink);color:var(--bg)}button:disabled{opacity:.5}button:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
input{font:inherit;width:100%;min-height:46px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 14px}
.actions{display:flex;gap:10px;flex-wrap:wrap}.qr{background:#fff;padding:12px;border-radius:16px;width:172px;height:172px}.pair{display:flex;gap:20px;flex-wrap:wrap;align-items:center}
.pair>div{flex:1 1 260px;display:grid;gap:12px}.ok{color:var(--ok)}.bad{color:var(--bad)}[hidden]{display:none!important}label{display:grid;gap:6px;color:var(--dim);font-size:14px}`;

const page = (title: string, nonce: string, body: string, script = '') => `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style nonce="${nonce}">${CSS}</style></head><body><main>${body}</main>
<script nonce="${nonce}">${script}</script></body></html>`;

const COPY = `document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;const t=b.dataset.copy;
try{await navigator.clipboard.writeText(t)}catch{const i=document.createElement('textarea');i.value=t;document.body.append(i);i.select();document.execCommand('copy');i.remove()}
const o=b.textContent;b.textContent='Copiado';setTimeout(()=>{b.textContent=o},1600)});`;

const host = (address: string) => address.replace(/^https:\/\//, '');

/** O que o celular vê ao abrir o endereço do servidor. */
export function welcomePage(address: string, nonce: string): string {
  const a = escapeHtml(host(address));
  return page('Servidor do Patrimônio', nonce, `<h1>Seu servidor está no ar</h1>
<section><h2>Endereço do servidor</h2>${a ? `<div class="big">${a}</div><p>No app Patrimônio, abra Configurações &gt; Sincronização e cole este endereço.</p><div class="actions"><button class="main" data-copy="${a}">Copiar endereço</button></div>` : '<p>O endereço ainda não foi configurado. Rode o instalador de novo no PC.</p>'}</section>`, COPY);
}

function qr(text: string): string {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createDataURL(6, 0);
}

export function panelPage(address: string, nonce: string): string {
  const a = escapeHtml(host(address));
  return page('Painel do servidor', nonce, `<h1>Painel do servidor</h1>
<p id="aviso" class="bad" role="alert" hidden></p>
<section><h2>Conectar um aparelho</h2>${a ? `<div class="pair"><img class="qr" alt="Código QR com o endereço do servidor" src="${qr(address)}"><div><div class="big">${a}</div>
<p>Aponte a câmera do celular para o código, copie o endereço e cole no app, em Configurações &gt; Sincronização.</p><div class="actions"><button data-copy="${a}">Copiar endereço</button></div></div></div>`
    : '<p>O acesso pela internet ainda não foi configurado. Rode o instalador de novo para criar o endereço.</p>'}</section>
<section><h2>Contas</h2><p>Cada pessoa cria a própria conta no app, com um código daqui.</p><div class="actions"><button class="main" id="convite">Gerar código para criar conta</button></div><div id="codigo" hidden></div><div id="contas"></div></section>
<section><h2>Backup automático</h2><p id="resumo"></p><div class="actions"><button id="agora">Fazer backup agora</button><button id="chave">Mostrar chave de recuperação</button></div>
<div id="valor" hidden></div>
<label>Segunda pasta, em outro disco ou na nuvem (OneDrive, Google Drive)<input id="pasta" spellcheck="false" autocomplete="off" placeholder="Ex.: D:\\Backups Patrimônio"></label><div class="actions"><button id="salvar">Salvar pasta</button></div>
<div id="backups"></div></section>
<p id="versao"></p>`, `${COPY}
const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const when=t=>new Date(t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),dia=d=>d.split('-').reverse().join('/');
const warn=m=>{$('aviso').textContent=m||'';$('aviso').hidden=!m};
const ask=async(p,b)=>{const r=await fetch(p,b===undefined?{}:{method:'POST',headers:{'content-type':'application/json','x-painel':'1'},body:JSON.stringify(b)});const j=await r.json();if(!r.ok)throw new Error(j.mensagem);return j};
const act=(b,f)=>{b.onclick=async()=>{b.disabled=true;warn('');try{await f();await load()}catch(e){warn(e.message)}b.disabled=false};return b};
const secret=(box,title,v,note)=>{box.hidden=false;box.replaceChildren(el('p',{textContent:title}),el('div',{className:'big',textContent:v}),el('p',{textContent:note}),el('div',{className:'actions'},Object.assign(el('button',{textContent:'Copiar'}),{}))); box.querySelector('button').dataset.copy=v};
const row=(t,s,...b)=>el('div',{className:'row'},el('div',{},el('b',{textContent:t}),el('span',{textContent:s})),...b);
async function load(){const s=await ask('/estado');$('versao').textContent='Servidor '+s.versao;if(s.problema)warn(s.problema);
$('contas').replaceChildren(...s.contas.flatMap(c=>[row(c.usuario,c.registros+' registros guardados',act(el('button',{textContent:'Trocar senha'}),async()=>{const r=await ask('/senha',{conta:c.id});secret($('codigo'),'Código para trocar a senha de '+c.usuario,r.codigo,'No app: Configurações > Sincronização > Esqueci a senha. Vale por 24 horas, uma vez só.')})),
...c.aparelhos.map(a=>row(a.nome,'Visto em '+when(a.vista),act(el('button',{textContent:'Desconectar'}),async()=>{if(confirm('Desconectar '+a.nome+'?'))await ask('/aparelho',{id:a.id})})))]));
const l=s.backups;$('resumo').textContent=l.length?'Último: '+when(l[0].quando)+'. Um por dia, criptografado, conferido depois de gravado.':'O primeiro backup é feito logo depois de o servidor abrir.';
if(document.activeElement!==$('pasta'))$('pasta').value=s.segundaPasta;
$('backups').replaceChildren(...l.slice(0,10).map(b=>row(dia(b.dia)+(b.nome.includes('-antes')?', antes de restaurar':''),(b.bytes/1024).toFixed(0)+' KB',act(el('button',{textContent:'Restaurar'}),async()=>{
if(!confirm('Voltar o servidor para '+dia(b.dia)+'? O estado atual vira um backup antes. Os aparelhos vão pedir a senha de novo.'))return;
try{await ask('/restaurar',{nome:b.nome})}catch(e){const k=prompt(e.message+' Se o backup veio de outro PC, cole a chave de recuperação dele:');if(!k)throw e;await ask('/restaurar',{nome:b.nome,chave:k})}}))))}
act($('convite'),async()=>{const r=await ask('/convite',{});secret($('codigo'),'Código para criar conta',r.codigo,'Digite no app, em Configurações > Sincronização > Criar conta. Vale por 24 horas, uma vez só.')});
act($('agora'),()=>ask('/backup',{}));
act($('chave'),async()=>{const r=await ask('/chave',{});secret($('valor'),'Chave de recuperação',r.chave,'Guarde fora deste PC, no papel ou em um gerenciador de senhas. Sem ela, os backups não abrem em outro computador.')});
act($('salvar'),()=>ask('/pasta',{pasta:$('pasta').value}));
load().catch(e=>warn(e.message));setInterval(()=>{if(!document.querySelector('button:disabled'))load().catch(()=>warn('O servidor não respondeu.'))},15000);`);
}
