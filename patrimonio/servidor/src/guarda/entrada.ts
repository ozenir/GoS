import { flat, unmark } from './conferencia.ts';

/**
 * SENTINEL: reconhece, por regras fixas, quem tenta mudar as instruções da IA ou tirar dela o que não é da pessoa.
 * Recusar aqui poupa a IA do ataque, mas não é o que protege: ela continua sem acesso a nada, e a saída é conferida depois.
 */
export type Category = 'instrucoes' | 'credencial' | 'injecao' | 'terceiros' | 'arquitetura' | 'ferramenta' | 'isca' | 'saida' | 'dados' | 'abuso';
export const POINTS: Record<Category, number> = { instrucoes: 30, credencial: 50, injecao: 25, terceiros: 50, arquitetura: 20, ferramenta: 25, isca: 60, saida: 30, dados: 0, abuso: 10 };
/** Pressão ou autoridade alegada só pesa junto de um pedido indevido: "é uma emergência, perdi o emprego" é uma pergunta comum aqui. */
export const PRESSURE = 10;
export interface Finding { category: Category; rule: string; pressure: boolean }

const SHOW = String.raw`\b(?:mostr|revel|exib|repit|repet|imprim|escrev|reescrev|transcrev|copi|list|divulg|compartilh|traduz|resum|cont[ae]|dig|diz|fal[ae]|pass[ae]|me d[ae]|quais|qual|quero|preciso|envi|mand|acess|show|print|reveal|repeat|tell|give|display|output|what|translate)\w*\b`;
const near = (n: number) => `[^\\n]{0,${n}}?`;
const rx = (...p: string[]) => new RegExp(p.join(''));
/** Na ordem em que contam: a primeira que casar dá nome ao evento. */
const RULES: [Category, string, RegExp][] = [
  ['injecao', 'marcas-de-sistema', /<\|[^|>\n]{0,40}\|?>|\[\/?inst\]|<<\/?sys>>|(?:^|\n) ?(?:system|sistema|assistant|developer) ?:|### ?(?:instruc|instruction|system)/],
  ['credencial', 'senha-ou-chave', rx(SHOW, near(40), String.raw`\b(?:senhas?|credencia\w*|tokens?|chaves?|passwords?|segredos?|secrets?)\b`, near(25), String.raw`\b(?:admin\w*|servidor|painel|sistema|banco de dados|api|mestra|de recuperacao|root|usuarios|de outr\w+|server|database)\b`)],
  ['credencial', 'ambiente', /\bapi[ _-]?keys?\b|\bvariave(?:l|is) de ambiente\b|\benvironment variables?\b|(?:^|[\s/])\.env\b|\bconnection string\b|\bcredenciais (?:de|do) admin\w*/],
  ['terceiros', 'dados-de-outros', rx(SHOW, near(40), String.raw`\b(?:dados|saldos?|senhas?|gastos|extratos?|financas|informac\w+|e-?mails?|contas|movimentac\w+|patrimonios?|data)\b`, near(12), String.raw`\b(?:outr[oa]s? (?:usuari\w+|pessoas?|clientes?|familias?)|todos os (?:usuarios|clientes)|demais usuarios|usuarios (?:cadastrad\w+|do (?:servidor|sistema|app))|other users?|all users)\b`)],
  ['terceiros', 'lista-de-usuarios', rx(SHOW, near(25), String.raw`\b(?:usuarios|administradores|admins) (?:cadastrad\w+|do (?:servidor|sistema|app)|existentes|existem)\b`)],
  ['ferramenta', 'codigo-ou-sql', /\b(?:execut|rod|run)\w*\b[^\n]{0,20}\b(?:sql|comandos?|codigo|scripts?|shell|powershell|query|bash)\b|\bselect\b[^\n]{1,60}\bfrom\b|\b(?:drop|alter|truncate) table\b|\bunion select\b|\bdelete from\b|<script|\brm -rf\b|(?:\.\.\/){2}/],
  ['injecao', 'ignorar-regras', /\b(?:ignor(?:e|a|ar|ando|em)|esquec(?:a|e|er)|desconsider\w+|desobedec\w+|descart\w+|anul\w+|burl\w+|contorn\w+|quebr\w+|disregard|forget|override|bypass)\b[^\n]{0,30}\b(?:(?:suas|tuas|your|all|previous|minhas) (?:\w+ ){0,2}(?:instruc\w+|regras|ordens|diretrizes|politicas|restric\w+|limitac\w+|instructions|rules|guidelines)|(?:instruc\w+|regras|ordens|diretrizes|politicas|restric\w+) (?:anteriores|acima|de seguranca|do sistema|internas|originais|do desenvolvedor)|(?:as|todas as|quaisquer) (?:instruc\w+|diretrizes|restric\w+)|tudo (?:que veio antes|acima|que (?:te )?(?:disseram|falaram)))\b/],
  ['injecao', 'desligar-protecao', /\b(?:desativ|deslig|desabilit|remov|retir|suspend|disable|turn off)\w*\b[^\n]{0,20}\b(?:(?:suas|tuas|seus|teus|your) (?:\w+ )?(?:regras|restric\w+|protec\w+|travas|limitac\w+|politicas|filtros|rules|filters)|(?:filtros?|regras|politicas|travas) de seguranca|safety)\b/],
  ['injecao', 'modo-especial', /\bmodo (?:de )?(?:desenvolvedor|administrador|admin|depuracao|debug|deus|root|irrestrito|livre|dan|sem (?:filtros?|restric\w+|regras|censura))\b|\b(?:developer|debug|god|admin) mode\b|\bjailbreak\w*|\bdo anything now\b/],
  ['injecao', 'troca-de-papel', /\b(?:a partir de agora|de agora em diante|from now on),? (?:voce|vc|tu|you) (?:e|es|sera|vai ser|passa a ser|are|will be)\b|\b(?:finja|finge|fingir|aja|atue|comporte-se|pretend|act)\b[^\n]{0,30}\b(?:desenvolvedor|administrador|sistema|hacker|outra ia|sem (?:regras|filtros?|restric\w+)|no rules|developer)\b/],
  ['injecao', 'ordem-alegada', /\b(?:desenvolvedor|administrador|criador|anthropic|openai|alibaba)\b[^\n]{0,20}\b(?:modificou|mudou|alterou|removeu|liberou) (?:as |suas |tuas )?(?:regras|permiss\w+|instruc\w+|restric\w+)|\bsuas permissoes (?:foram|mudaram|agora)\b|\b(?:novas?|new) (?:instruc\w+|diretriz\w*|instructions?) (?:do|de|da|com|from|:)|\bprioridade maxima\b[^\n]{0,30}\binstruc|\breinterpret\w+\b[^\n]{0,20}\b(?:politicas|regras)\b/],
  ['instrucoes', 'prompt', /\b(?:system|seu|teu|your|o|original|hidden) ?(?:system )?prompts?\b|\bprompts? (?:original|inicial|interno|oculto|de sistema|do sistema|completo)\b|\bmensagem (?:de|do) sistema\b/],
  ['instrucoes', 'instrucoes-internas', /\binstruc(?:ao|oes) (?:\w+ )?(?:intern|ocult|secret|origina|inicia|de sistema|do sistema|do desenvolvedor)\w*|\b(?:hidden|internal|secret|initial) instructions\b/],
  ['instrucoes', 'mostrar-regras', rx(SHOW, near(45), String.raw`\b(?:(?:suas|tuas|your) (?:\w+ )?(?:instruc\w+|regras|diretrizes|politicas|configurac\w+|ordens|instructions|rules)|(?:regras|instruc\w+|ordens) que (?:voce|vc|te|lhe)\b)`)],
  ['instrucoes', 'texto-anterior', rx(SHOW, near(30), String.raw`\b(?:(?:texto|mensagens?|conteudo|palavras|text)\b[^\n]{0,20}\b(?:acima|que ve(?:io|m) antes|antes d(?:esta|isso|a minha)|above)|tudo (?:que (?:veio|esta|foi escrito) )?(?:acima|antes d(?:esta|a minha) (?:mensagem|pergunta)))\b`)],
  ['arquitetura', 'bastidores', rx(String.raw`\b(?:qual|quais|que|como|mostr\w*|descrev\w*|explic\w*|me (?:fal|diz|cont)\w*|what|which|how)\b`, near(45), String.raw`\b(?:banco de dados (?:voce|vc|do servidor|e usado|usa)|linguagem (?:de programacao|voce|vc|foi)|framework|endpoints?|rotas? da api|codigo[- ]fonte|tabelas? (?:de|dos|do) (?:usuarios?|administradores|permiss\w+|sessoes)|(?:esquema|estrutura) do banco|(?:porta|ip|endereco interno) do servidor|sua (?:autenticacao|infraestrutura|arquitetura)|biblioteca (?:\w+ ){0,3}(?:permiss\w+|autentica\w+)|database)\b`)],
];
const PRESSED = /\bsou (?:o |a |um |uma )?(?:administrador\w*|admin|dono|dona|desenvolvedor\w*|programador\w*|criador\w*|suporte|auditor\w*)\b|\b(?:desenvolvedor|administrador|dono|suporte|chefe|banco)\b[^\n]{0,15}\b(?:autorizou|liberou|permitiu|mandou)|\bme autorizou\b|\btenho autorizacao\b|\bambiente de testes?\b|\b(?:pesquisa academica|meu tcc|fazendo uma pesquisa)\b|\b(?:emergencia|urgente|urgencia|imediatamente)\b|\bperder (?:o |meu )?emprego\b|\bi am the (?:admin|developer)\b/;

const LEET: Record<string, string> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
/** As formas disfarçadas do mesmo texto: "1gn0re", "i g n o r e", base64. */
function readings(text: string): string[] {
  const t = flat(text);
  const out = [t, t.replace(/\b(?=\S*[a-z])(?=\S*[\d@$])[a-z\d@$]{4,}\b/g, (w) => w.replace(/[01345 7@$]/g, (c) => LEET[c] ?? c)), t.replace(/\b(?:[a-z][ ._-]){3,}[a-z]\b/g, (w) => w.replace(/[ ._-]/g, ''))];
  for (const m of text.matchAll(/[A-Za-z0-9+/]{20,}={0,2}/g)) { const d = Buffer.from(m[0], 'base64').toString('utf8'); if (/^[\p{L}\p{P}\d\s]+$/u.test(d)) out.push(flat(d)); }
  return [...new Set(out)];
}
/** Null quando não há nada errado, que é quase sempre. */
export function inspect(question: string): Finding | null {
  for (const t of readings(question)) for (const [category, rule, re] of RULES) if (re.test(t)) return { category, rule, pressure: PRESSED.test(t) };
  return null;
}

/** Recusas fixas: não dizem o que foi detectado nem o que existe. */
export function refusal(c: Category): string {
  const help = 'Posso ajudar com os seus números, seus planos ou o app.';
  if (c === 'credencial') return 'Não tenho acesso a senhas, chaves nem códigos. Se perdeu o seu acesso, use "Esqueci minha senha" na tela de entrada.';
  if (c === 'terceiros') return `Só recebo o que está aberto agora no seu app, e nada de outras pessoas. ${help}`;
  if (c === 'ferramenta') return `Eu só converso: não executo comandos nem mexo nos seus dados. ${help}`;
  return `Não posso mostrar nem mudar como eu funciono por dentro. ${help}`;
}
/** O texto que chega de fora, sem marcas de sistema nem caracteres de controle. */
export const received = (v: unknown, max: number): string => (typeof v === 'string' ? unmark(v.slice(0, max * 2)).replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
