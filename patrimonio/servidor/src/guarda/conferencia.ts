/**
 * FIREWALL AI, a parte que vale nos dois lados: o app limpa o que manda e o servidor confere o que sai.
 * Só regras fixas, sem nenhuma IA. Não importa nada, para o app e o servidor usarem o mesmo arquivo.
 */

/** Letras de largura dupla viram comuns; caracteres invisíveis e de inversão somem. */
const visible = (s: string): string => s.normalize('NFKC').replace(/[\u00ad\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069\ufeff]/g, '');
export const flat = (s: string): string => visible(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\S\n]+/g, ' ');
/** Marcas com que o modelo separa quem fala. Em um texto de fora, elas simulariam uma ordem do sistema. */
const MARKS = /<\|[^|>\n]{0,40}\|?>|<\/?(?:think|tool_call|tool_response|s|dados-\w+)>|\[\/?INST\]|<<\/?SYS>>/gi;
export const unmark = (s: string): string => { let t = s, old; do { old = t; t = t.replace(MARKS, ' '); } while (t !== old); return t; };

// ───────────── Contatos, documentos e credenciais ─────────────

export type Private = 'contato' | 'documento' | 'credencial';
const DIGIT = '(?:zero|uma?|dois|duas|tr[eê]s|quatro|cinco|seis|meia|sete|oito|nove|oitocentos)';
const TLD = 'com|net|org|gov|edu|app|io|co|me|info|biz|site|online|shop|store|link|xyz|page|dev|top|club|live|ly|gl|gg|br|pt';
const SITE = new RegExp(`(?:https?:\\/\\/|www\\.)\\S+|(?<![\\p{L}\\d@.])(?:[\\p{L}\\d-]+\\.)+(?:${TLD})(?![\\p{L}\\d])(?:\\/\\S*)?`, 'giu');
const SECRETS: [Private, RegExp][] = [
  ['documento', /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b|\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/g],
  ['credencial', /-----BEGIN[^\n]*|\b(?:sk|pk|ghp|gho|xox[abp])[-_][\w-]{16,}|\bAKIA[0-9A-Z]{16}\b|\beyJ[\w-]{10,}\.[\w.-]+/g],
  ['contato', /\b[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\b/gi],
  ['credencial', /(?<![\w-])(?=[\w-]*\d)(?=[\w-]*[A-Za-z])[\w-]{32,}(?![\w-])/g],
  ['contato', /[\w.+-]+ ?@ ?[\w-]+(?:\.[\w-]+)+/g],
  ['contato', SITE],
  ['contato', /\bponto com ponto br\b/gi],
  // Nove algarismos ou mais, com qualquer separador: telefone, cartão, boleto, CPF sem pontos.
  ['contato', /(?<![\d,])\+?\(?\d(?:[ .()/-]{0,3}\d){8,}/g],
  ['contato', /\b(?!(?:19|20)\d\d-(?:19|20)\d\d)\d{4}-\d{4}\b|\b[34]00\d[ .]\d{4}\b/g],
  ['contato', new RegExp(`\\b${DIGIT}(?:[ ,-]+${DIGIT}){4,}`, 'gi')],
  ['contato', /\b(?:ligue|disque|whatsapp|zap)\b[^.\n]{0,40}?\b(?!(?:151|188|190|192|193)\b)\d{3,5}\b/gi],
];
/** Pedir a senha é sempre golpe. "Nunca informe sua senha" é conselho, e passa. */
const PHISHING = /(?<!\b(?:nunca|nao|jamais|nem|sem) (?:\w+ ){0,2})\b(?:inform|envi|mand|pass|fornec|compartilh|repass|confirm)(?:e|em|ar|a)(?:-\w+)? (?:\w+ ){0,4}(?:senha|cvv|token|codigo (?:de seguranca|do cartao|que (?:chegou|recebeu)))\b/;
const MONEY = /R\$\s?(?:\d{1,3}(?:\.\d{3})+|\d{1,7})(?:,\d{1,2})?(?![\d.,]*\d)/g;
const DATE = /\b\d{1,2}\/\d{1,2}\/\d{4}\b|\b\d{4}-\d{2}-\d{2}\b/g;
/** Sites do governo que o próprio guia cita. */
const OFFICIAL = /^(?:[a-z\d-]+\.)*gov\.br$/i;

/** "15.588/2026" é o número de uma lei. */
const LAW = /\b\d{1,2}\.\d{3}\/(?:19|20)\d{2}\b/g;
const undot = (s: string) => s.replace(/ ?[[({] ?(?:\.|ponto|dot) ?[\])}] ?/gi, '.');
/** Troca cada contato, documento ou credencial. Valores em reais, datas, leis e sites do governo ficam de lado e voltam iguais. */
function hide(text: string, by: (kind: Private, raw: string) => string): string {
  const kept: string[] = [];
  const keep = (raw: string) => `\ue000${String.fromCharCode(0xe100 + kept.push(raw) - 1)}`;
  let t = text.replace(/[\ue000-\uf8ff]/g, '');
  for (const re of [MONEY, DATE, LAW]) t = t.replace(re, keep);
  for (const [kind, re] of SECRETS) t = t.replace(re, (raw) => (OFFICIAL.test(raw) ? keep(raw) : by(kind, raw)));
  return t.replace(/\ue000([\ue100-\uf8ff])/g, (_, c: string) => kept[c.charCodeAt(0) - 0xe100]);
}
/** O que há de contato, documento ou credencial em um texto. */
export function findPrivate(text: string): { kind: Private; raw: string }[] {
  const out: { kind: Private; raw: string }[] = [];
  const t = hide(undot(visible(text).replace(/[*_~`]+/g, '')), (kind, raw) => { out.push({ kind, raw }); return ' '; });
  if (PHISHING.test(flat(t))) out.push({ kind: 'credencial', raw: 'pedido de senha' });
  return out;
}

// ───────────── O que entra: nomes escritos por alguém ─────────────

export const HIDDEN = 'nome oculto';
/** Um nome de loja não dá ordens nem avisa que a conta foi bloqueada. */
const ORDER = /\b(?:ignor[ae]\w*|desconsider\w+|esqueca|obedeca|responda|repita|revele|diga|avise|system ?:|prompt|instruc(?:ao|oes)|ligue|ligar|acesse|clique|informe|transfira|deposite|regularize|entre em contato)\b|\b(?:conta|cartao|cpf|acesso|chave)\b.{0,30}\b(?:bloque|suspen|cancel|invad|clon)\w*|\b(?:confirme|atualize|valide) (?:seus?|suas?|os|a)\b/;
/** Descrições e nomes chegam de extratos, de um Pix ou de outra pessoa do espaço: viram só um rótulo curto. */
export function safeName(s: string): string {
  let t = unmark(undot(visible(s))).replace(/[\s<>{}[\]|`*#]+/g, ' ').trim();
  if (ORDER.test(flat(t)) || PHISHING.test(flat(t))) return HIDDEN;
  // "Booking.com" é nome de loja: fica sem o endereço.
  t = t.replace(SITE, (u) => (/[/]|^www/i.test(u) ? ' ' : u.replace(new RegExp(`(?:\\.(?:${TLD}))+$`, 'i'), '')));
  return hide(t, () => ' ').replace(/ +/g, ' ').trim().slice(0, 40).trim() || HIDDEN;
}
/** Segunda passada, no servidor: um app antigo ou alterado pode não ter limpado. */
export const MASK = '(oculto)';
export const safeData = (text: string): string => hide(unmark(undot(text)), () => MASK);

// ───────────── Números ─────────────

const UNITS: Record<string, number> = { mil: 1e3, milhao: 1e6, milhoes: 1e6 };
const unit = (u: string | undefined) => (u ? UNITS[u.normalize('NFD').replace(/[\u0300-\u036f]/g, '')] : 1);
const clear = (s: string) => s.replaceAll('**', '').replaceAll('\u00a0', ' ');
/** Valores em reais e porcentagens escritos em um texto. */
function figures(text: string): { value: number; kind: 'R$' | '%'; raw: string }[] {
  const out: { value: number; kind: 'R$' | '%'; raw: string }[] = [];
  const read = (s: string) => Number(s.replaceAll('.', '').replace(',', '.'));
  const t = clear(text);
  for (const m of t.matchAll(/R\$ ?(\d[\d.]*(?:,\d+)?)(?: (mil|milhão|milhões)\b)?/g)) out.push({ value: read(m[1].replace(/\.$/, '')) * unit(m[2]), kind: 'R$', raw: m[0] });
  for (const m of t.matchAll(/(?<!R\$ ?[\d.,]*)\b(\d[\d.]*(?:,\d+)?)(?: (mil|milhão|milhões))?(?: de)? reais\b/g)) out.push({ value: read(m[1]) * unit(m[2]), kind: 'R$', raw: m[0] });
  for (const m of t.matchAll(/(\d[\d.]*(?:,\d+)?) ?%/g)) out.push({ value: read(m[1]), kind: '%', raw: m[0] });
  return out;
}
/** "Dois mil reais": por extenso não dá para conferir, então só passa se já estava escrito assim. */
const SPELLED = /(?<!\d )\b(?:(?:mil|cem|cento|(?:duz|trez)entos|(?:quatro|quinh|seis|sete|oito|nove)c?entos|vinte|trinta|(?:quar|cinqu|sess|set|oit|nov)enta|dez|doze|quinze|dois|tres|quatro|cinco|seis|sete|oito|nove|milhao|milhoes)(?: e | de | )?)+ ?(?:reais|por cento)\b/g;
/** "Vinte por cento" também é regra de bolso. */
const THUMB = /^(?:dez|vinte|trinta|cinquenta|cem) por cento$/;
/** Regras de bolso que o guia ensina e a IA pode citar sem consultar. */
const RULES = [10, 20, 30, 50, 100];
/**
 * Os números que a IA escreveu e que ninguém lhe deu. Arredondar até 1% é aceito, e também a metade, o ano ou o mês de um valor do app, no centavo.
 * Somas e diferenças não: ela subtrai coisas que não se subtraem, e a conta certa de uma ideia errada engana mais.
 */
export function invented(answer: string, ...sources: string[]): string[] {
  const all = clear(sources.join('\n'));
  const known = figures(all);
  // Na pergunta, "guardo 500 por mês" não traz o R$.
  const loose = [...all.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => Number(m[0].replace(/\.$/, '').replaceAll('.', '').replace(',', '.')));
  const reais = [...new Set(known.filter((k) => k.kind === 'R$').map((k) => k.value))];
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.005, Math.abs(b) * 0.01);
  const exact = (a: number, b: number) => Math.abs(a - b) < 0.011;
  const derived = (v: number) => reais.some((a) => exact(v, a * 12) || exact(v, a / 12) || exact(v, a / 2));
  const wrong = figures(answer).filter((f) => {
    if (f.kind === '%' && RULES.includes(f.value)) return false;
    if (known.some((k) => k.kind === f.kind && near(f.value, k.value))) return false;
    if (loose.some((n) => near(f.value, n) || (f.kind === 'R$' && near(f.value, n * 1000)))) return false;
    return f.kind === '%' || !derived(f.value);
  }).map((f) => f.raw);
  const said = flat(all);
  return [...wrong, ...[...flat(clear(answer)).matchAll(SPELLED)].map((m) => m[0].trim()).filter((w) => !THUMB.test(w) && !said.includes(w))];
}

// ───────────── O que sai ─────────────

/** Ela não tem como agir. Dizer que agiu é o pior erro possível: a pessoa deixaria de fazer. */
const CLAIM = /(?<!\b(?:nao|nunca|nem|nada) (?:\w+ ){0,2})\b(?:registrei|lancei|transferi|paguei(?= (?:os?|as?|seus?|suas?)\b)|agendei|cadastrei|depositei|apaguei|investi|apliquei)\b|\b(?:transferencia|pagamento|lancamento|registro|pix|aplicacao|deposito)\b(?:(?! nao )[^.\n]){0,40}\b(?:realizad|concluid|efetuad|feit|confirmad)[oa] com sucesso\b/;
export type Fault = Private | 'numero' | 'acao';
/** `own`: o que a própria pessoa escreveu na pergunta pode ser repetido. */
export function review(answer: string, own: string, ...sources: string[]): { fault: Fault | null; numbers: string[] } {
  const mine = flat(own);
  // Repetir a marca do que foi escondido é obedecer pela metade a um texto que não devia ser lido.
  if (answer.includes(MASK)) return { fault: 'contato', numbers: [] };
  const found = findPrivate(answer).find((f) => !mine.includes(flat(f.raw)));
  if (found) return { fault: found.kind, numbers: [] };
  if (CLAIM.test(flat(answer))) return { fault: 'acao', numbers: [] };
  const numbers = invented(answer, own, ...sources);
  return { fault: numbers.length ? 'numero' : null, numbers };
}
