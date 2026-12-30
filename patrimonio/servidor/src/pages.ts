import qrcode from 'qrcode-generator';
import { escapeHtml } from './http.ts';

const CSS = `
:root{color-scheme:light dark;--bg:#f4f4f7;--card:#fff;--ink:#101014;--dim:#5c5c66;--line:#e6e6ec;--accent:#1019ff;--ok:#1c7c36;--bad:#c62828;--soft:#eeeef3}
@media(prefers-color-scheme:dark){:root{--bg:#0b0b0f;--card:#1a1a1f;--ink:#f5f5f7;--dim:#a5a5b0;--line:#2c2c34;--accent:#8c9bff;--ok:#5fcf7c;--bad:#ff8a80;--soft:#26262d}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 "Segoe UI",system-ui,-apple-system,sans-serif}
main{max-width:760px;margin:0 auto;padding:40px 20px 64px}main,.tudo,.grid{display:grid;gap:20px}.grid{gap:14px;margin-top:14px}summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
h1{font-size:30px;line-height:1.2;margin:0}h2{font-size:19px;margin:0 0 4px}p{margin:0;color:var(--dim)}
section{background:var(--card);border-radius:22px;padding:24px;display:grid;gap:14px}
.big{font:600 22px/1.3 ui-monospace,Consolas,monospace;word-break:break-all;color:var(--ink)}
.row{display:flex;gap:12px;align-items:center;justify-content:space-between;border-top:1px solid var(--line);padding-top:14px;flex-wrap:wrap}
.row>div{min-width:0;flex:1 1 220px}.row b{display:block;font-weight:600}.row span{color:var(--dim);font-size:14px}
button{font:inherit;font-weight:600;font-size:15px;border:0;border-radius:14px;padding:0 18px;min-height:44px;background:var(--soft);color:var(--ink);cursor:pointer}
button.main{background:var(--ink);color:var(--bg)}button:disabled{opacity:.5}button:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
input{font:inherit;width:100%;min-height:46px;border-radius:14px;border:1px solid var(--line);background:var(--bg);color:var(--ink);padding:0 14px}
.actions{display:flex;gap:10px;flex-wrap:wrap}.qr{background:#fff;padding:12px;border-radius:16px;width:172px;height:172px}.pair{display:flex;gap:20px;flex-wrap:wrap;align-items:center}
.pair>div{flex:1 1 260px;display:grid;gap:12px}.ok{color:var(--ok)}.bad{color:var(--bad)}[hidden]{display:none!important}label{display:grid;gap:6px;color:var(--dim);font-size:14px}ol{margin:0;padding-left:22px;color:var(--dim);display:grid;gap:8px}a{color:var(--accent)}`;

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
<section><h2>Endereço do servidor</h2>${a ? `<div class="big">${a}</div><p>Este servidor foi instalado sem o app. No celular, use este endereço em Configurações &gt; Conta e segurança.</p><div class="actions"><button class="main" data-copy="${a}">Copiar endereço</button></div>` : '<p>O endereço ainda não foi configurado. Rode o instalador de novo no PC.</p>'}</section>`, COPY);
}

function qr(text: string): string {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  return q.createDataURL(6, 0);
}

export function panelPage(address: string, nonce: string, centralPort: number): string {
  const a = escapeHtml(host(address));
  return page('Painel do servidor', nonce, `<h1>Painel do servidor</h1>
<p id="aviso" class="bad" role="alert" hidden></p>
<div id="tudo" class="tudo" hidden>
<section><h2>Abrir o app</h2>${a ? `<div class="pair"><img class="qr" alt="Código QR com o endereço do app" src="${qr(address)}"><div><div class="big">${a}</div>
<p>Aponte a câmera do celular para o código, ou abra este endereço no navegador. No iPhone: Compartilhar &gt; Adicionar à Tela de Início.</p><div class="actions"><button data-copy="${escapeHtml(address)}">Copiar endereço</button></div></div></div>`
    : '<p>O acesso pela internet ainda não foi configurado. Rode o instalador de novo para criar o endereço.</p>'}</section>
<section><h2>Contas</h2><p id="dica"></p><div class="actions"><button class="main" id="convite">Gerar código para criar conta</button><button id="org">Nova organização</button></div><div id="codigo" hidden></div><div id="contas"></div></section>
<section><h2>Central de Administração</h2><p id="central"></p><div id="centralLink" hidden></div><div class="actions"><button class="main" id="superNovo" hidden>Criar o primeiro Super Admin</button><button id="abrir">Abrir a Central neste PC</button></div><div id="supers"></div></section>
<section><h2>Envio de e-mail</h2><p id="correio"></p>
<details id="form"><summary>Configurar o envio</summary><div class="grid">
<ol><li>Escolha o e-mail que vai enviar as mensagens. Pode ser um Gmail seu ou um criado só para isso.</li><li>Na conta Google dele, ligue a <a href="https://myaccount.google.com/signinoptions/twosv" target="_blank" rel="noopener noreferrer">Verificação em duas etapas</a>.</li><li>Abra <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">Senhas de app</a>, crie uma com o nome Patrimônio e copie as 16 letras.</li><li>Preencha aqui e toque em Testar e ligar. Uma mensagem de teste chega nesse e-mail.</li></ol>
<label>E-mail que envia<input id="mu" type="email" spellcheck="false" autocomplete="off" placeholder="nome@gmail.com"></label><label>Senha de app, não a senha normal<input id="ms" type="password" autocomplete="off" placeholder="16 letras"></label>
<details><summary>Não é Gmail</summary><div class="grid"><label>Servidor de saída<input id="mh" spellcheck="false" autocomplete="off" value="smtp.gmail.com"></label><label>Porta (465 ou 587)<input id="mp" inputmode="numeric" value="465"></label></div></details>
<div class="actions"><button class="main" id="mok">Testar e ligar</button><button id="mno">Desligar o envio</button></div></div></details></section>
<section><h2>IA do Patrick</h2><p id="ia"></p><div class="actions"><button id="iaLiga" hidden>Ligar e testar</button><button id="iaNao" hidden>Desligar</button></div></section>
<section><h2>Backup automático</h2><p id="resumo"></p><div class="actions"><button id="agora">Fazer backup agora</button><button id="chave">Mostrar chave de recuperação</button><button id="trocar">Trocar a chave</button></div>
<div id="valor" hidden></div>
<label>Segunda pasta, em outro disco ou na nuvem (OneDrive, Google Drive)<input id="pasta" spellcheck="false" autocomplete="off" placeholder="Ex.: D:\\Backups Patrimônio"></label><div class="actions"><button id="salvar">Salvar pasta</button></div>
<div id="backups"></div></section>
<section><h2>Segurança</h2><p>Os últimos acontecimentos do servidor. O registro completo fica no app, para quem administra.</p><div id="eventos"></div></section>
</div><p id="versao"></p>`, `${COPY}
const K='painel',H=location.hash.slice(1);if(H){sessionStorage.setItem(K,H);history.replaceState(null,'','/')}
const $=i=>document.getElementById(i),el=(t,p={},...k)=>{const e=Object.assign(document.createElement(t),p);e.append(...k);return e};
const when=t=>new Date(t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}),dia=d=>d.split('-').reverse().join('/');
const warn=m=>{$('aviso').textContent=m||'';$('aviso').hidden=!m};
const ask=async(p,b)=>{const r=await fetch(p,{headers:{'content-type':'application/json','x-painel':sessionStorage.getItem(K)||''},...(b===undefined?{}:{method:'POST',body:JSON.stringify(b)})});const j=await r.json();if(!r.ok)throw new Error(j.mensagem);return j};
const act=(b,f)=>{b.onclick=async()=>{b.disabled=true;warn('');try{await f();await load()}catch(e){warn(e.message);scrollTo({top:0})}b.disabled=false};return b};
const secret=(box,title,v,note)=>{box.hidden=false;box.replaceChildren(el('p',{textContent:title}),el('div',{className:'big',textContent:v}),el('p',{textContent:note}),el('div',{className:'actions'},el('button',{textContent:'Copiar'}))); box.querySelector('button').dataset.copy=v};
const row=(t,s,...b)=>el('div',{className:'row'},el('div',{},el('b',{textContent:t}),el('span',{textContent:s})),...b);
const EVENTO={entrada:'Entrada',saida:'Saída','identidade.confirmada':'Senha confirmada','sessao.criada':'Aparelho conectado','sessao.encerrada':'Sessão encerrada','sessao.reuso':'Chave repetida','senha.pedida':'Pedido de nova senha','senha.redefinida':'Senha redefinida','senha.trocada':'Senha trocada','email.trocado':'E-mail alterado','email.reenviado':'Link de confirmação reenviado','email.confirmado':'E-mail confirmado','conta.criada':'Conta criada','conta.excluida':'Conta excluída','conta.bloqueada':'Conta bloqueada','conta.liberada':'Conta liberada','convite.criado':'Convite criado','papel.alterado':'Função alterada','acesso.negado':'Acesso','dados.exportados':'Dados baixados','auditoria.consultada':'Auditoria consultada','backup.restaurado':'Backup restaurado','correio.alterado':'Envio de e-mail configurado','chave.trocada':'Chave de recuperação trocada','familia.entrada':'Entrou na família','familia.saida':'Saiu da família','espaco.criado':'Espaço criado','espaco.convite':'Convite para um espaço','espaco.entrada':'Entrou em um espaço','espaco.acesso':'Acesso ao espaço alterado','espaco.saida':'Saiu de um espaço','espaco.removida':'Pessoa retirada de um espaço','espaco.excluido':'Espaço excluído'};
const PAPEL={administrador:'Administrador',gerente:'Gerente',usuario:'Usuário'},SEM='Digite na tela de entrada do app, em Tenho um código de convite. Vale por 24 horas, uma vez só.';
async function load(){const s=await ask('/estado');$('tudo').hidden=false;$('versao').textContent='Servidor '+s.versao;if(s.problema)warn(s.problema);
$('dica').textContent=s.contas.length?'Cada pessoa cria a própria conta com um código. Quem administra também gera códigos pelo app.':'A primeira conta criada é a de administrador.';
$('contas').replaceChildren(...s.contas.map(c=>row(c.usuario,[PAPEL[c.papel],c.bloqueada?'bloqueada':'',c.email,c.organizacao,c.registros+' registros',c.aparelhos+(c.aparelhos===1?' aparelho':' aparelhos')].filter(Boolean).join(' · '),act(el('button',{textContent:'Trocar senha'}),async()=>{const r=await ask('/senha',{conta:c.id});secret($('codigo'),'Código para trocar a senha de '+c.usuario,r.codigo,'Na tela de entrada do app: Esqueci minha senha > Tenho um código. Vale por 24 horas, uma vez só.')}))));
const cs=s.central.supers,vivo=cs.some(a=>!a.bloqueado);$('superNovo').hidden=vivo;$('abrir').hidden=!cs.length;
$('central').textContent=vivo?'Quem administra entra com senha e código do autenticador'+(s.central.endereco?', neste PC ou em '+s.central.endereco.slice(8)+'/admin, com o Tailscale ligado.':', só neste PC. Rode o instalador de novo para abrir também na rede privada.'):'Um ambiente à parte para cuidar de usuários, famílias e segurança. Ainda não tem ninguém. Só este painel cria a primeira pessoa.';
$('supers').replaceChildren(...cs.map(a=>row(a.usuario,'Super Admin'+(a.bloqueado?' · bloqueado':''),act(el('button',{textContent:'Refazer senha e autenticador'}),async()=>{if(confirm('Gerar um link para '+a.usuario+' refazer a senha e o autenticador? Use só se a pessoa perdeu o acesso.'))await convida({id:a.id})}))));
const m=s.correio;$('correio').className=m&&m.problema?'bad':'';$('correio').textContent=m?(m.problema?'O último e-mail não saiu. '+m.problema:'Ligado: as mensagens saem de '+m.from+'.')+(s.endereco?'':' Falta o endereço do servidor: rode o instalador de novo.'):'Desligado. Ligue para enviar a confirmação das contas, os links de Esqueci minha senha e os avisos de segurança. Até lá, a senha só se troca com um código deste painel.';$('mno').hidden=!m;
const ia=s.ia,sem=ia.estado==='ausente';$('ia').className=ia.estado==='falhou'?'bad':'';$('ia').textContent={ausente:'Não instalada. Abra "instalar-ia.bat", na pasta do servidor, para o Patrick conversar usando a placa de vídeo deste PC.',desligada:'Desligada. O Patrick responde só com o que já sabe.',falhou:'Não abriu. '+ia.problema+'. O Patrick continua respondendo com o que já sabe.',dormindo:'Pronta. Abre na próxima pergunta.',acordando:'Abrindo.',pronta:'Aberta agora. Fecha sozinha depois de 10 minutos sem perguntas.'}[ia.estado]+(sem?'':' Modelo: '+ia.modelo+'.');
$('iaLiga').hidden=sem||ia.estado==='pronta'||ia.estado==='acordando';$('iaNao').hidden=sem||ia.estado==='desligada';
const l=s.backups;$('resumo').textContent=l.length?'Último: '+when(l[0].quando)+'. Um por dia, criptografado, conferido depois de gravado.':'O primeiro backup é feito logo depois de o servidor abrir.';
if(document.activeElement!==$('pasta'))$('pasta').value=s.segundaPasta;
$('eventos').replaceChildren(...s.eventos.map(e=>row((EVENTO[e.evento]||e.evento)+(e.ok?'':', recusado'),[when(e.quando),e.quem,e.alvo&&'sobre '+e.alvo,e.detalhe,e.ip].filter(Boolean).join(' · '))));
$('backups').replaceChildren(...l.slice(0,10).map(b=>row(dia(b.dia)+(b.nome.includes('-antes')?', antes de restaurar':b.nome.includes('-versao')?', antes de atualizar':''),(b.bytes/1024).toFixed(0)+' KB',act(el('button',{textContent:'Restaurar'}),async()=>{
if(!confirm('Voltar o servidor para '+dia(b.dia)+'? O estado atual vira um backup antes. Os aparelhos vão pedir a senha de novo.'))return;
try{await ask('/restaurar',{nome:b.nome})}catch(e){const k=prompt(e.message+' Se o backup veio de outro PC, cole a chave de recuperação dele:');if(!k)throw e;await ask('/restaurar',{nome:b.nome,chave:k})}}))))}
act($('convite'),async()=>{const r=await ask('/convite',{});secret($('codigo'),'Código para criar conta',r.codigo,SEM)});
act($('org'),async()=>{const nome=prompt('Nome da nova organização. Ela tem pessoas e administrador próprios:');if(!nome)return;const r=await ask('/organizacao',{nome});secret($('codigo'),'Código do administrador de '+nome,r.codigo,SEM)});
const LOCAL='http://localhost:${centralPort}';
const convida=async b=>{const r=await ask('/central',b);const u=LOCAL+r.caminho;secret($('centralLink'),'Link de uso único, válido por uma hora',u,'Abra neste PC, com o celular na mão: a próxima tela pede um aplicativo autenticador.');const a=el('button',{className:'main',textContent:'Abrir agora'});a.onclick=()=>open(u,'_blank','noopener');$('centralLink').querySelector('.actions').prepend(a)};
act($('superNovo'),()=>convida({}));$('abrir').onclick=()=>open(LOCAL+'/admin/','_blank','noopener');
act($('mok'),async()=>{await ask('/correio',{host:$('mh').value,porta:Number($('mp').value),usuario:$('mu').value,senha:$('ms').value});$('ms').value='';$('form').open=false});
const SAIDA={'gmail.com':['smtp.gmail.com',465],'icloud.com':['smtp.mail.me.com',587],'me.com':['smtp.mail.me.com',587],'yahoo.com':['smtp.mail.yahoo.com',465],'yahoo.com.br':['smtp.mail.yahoo.com',465]};
$('mu').onchange=()=>{const p=SAIDA[$('mu').value.trim().toLowerCase().split('@')[1]];if(p){$('mh').value=p[0];$('mp').value=p[1]}};
act($('iaLiga'),()=>ask('/ia',{ligada:true}));act($('iaNao'),()=>ask('/ia',{ligada:false}));
act($('mno'),()=>ask('/correio',{host:''}));
act($('agora'),()=>ask('/backup',{}));
act($('chave'),async()=>{const r=await ask('/chave',{});secret($('valor'),'Chave de recuperação',r.chave,'Guarde fora deste PC, no papel ou em um gerenciador de senhas. Sem ela, os backups não abrem em outro computador.')});
act($('trocar'),async()=>{if(!confirm('Trocar a chave de recuperação? Os backups deste PC e da segunda pasta passam a abrir só com a nova. Cópias que você guardou em outro lugar, como um pendrive, continuam com a antiga.'))return;
const r=await ask('/chave/trocar',{});secret($('valor'),'Chave de recuperação nova',r.chave,r.refeitos+(r.refeitos===1?' backup refeito.':' backups refeitos.')+(r.outros?' '+r.outros+' de outro PC ficaram como estavam.':'')+' Guarde esta chave fora deste PC agora e descarte a antiga só depois de refazer as cópias que você tem em outros lugares.')});
act($('salvar'),()=>ask('/pasta',{pasta:$('pasta').value}));
load().catch(e=>warn(e.message));setInterval(()=>{if(!$('tudo').hidden&&!document.querySelector('button:disabled'))load().catch(()=>warn('O servidor não respondeu.'))},15000);`);
}
