import { normalizeText } from '../text';
import { APP_TOPICS } from './app';
import { DATA_QUESTIONS } from './data';
import { MONEY_TOPICS } from './money';
import type { Topic } from './types';

/**
 * Descobre a dúvida por trás de uma frase livre, sem internet: reduz as palavras ao radical, junta sinônimos,
 * perdoa erros de digitação e dá mais peso às palavras raras ("rotativo" diz mais do que "dinheiro").
 */

const SLANG: Record<string, string> = {
  vc: 'voce', vcs: 'voces', qto: 'quanto', qnto: 'quanto', qnt: 'quanto', qt: 'quanto', qdo: 'quando', qnd: 'quando', pq: 'por que', oq: 'o que', oque: 'o que', q: 'que', eh: 'e', n: 'nao', nn: 'nao', naum: 'nao',
  ta: 'esta', to: 'estou', tou: 'estou', tava: 'estava', tb: 'tambem', tbm: 'tambem', mto: 'muito', mt: 'muito', hj: 'hoje', cmg: 'comigo', p: 'para', pra: 'para', pro: 'para', pras: 'para', c: 'com', d: 'de', blz: 'beleza',
  msm: 'mesmo', dps: 'depois', agr: 'agora', gnt: 'gente', cc: 'cartao de credito', fds: 'fim de semana', obg: 'obrigado', dnv: 'de novo', nd: 'nada', td: 'tudo', invisto: 'investir', perco: 'perder', vlw: 'valeu', grana: 'dinheiro', din: 'dinheiro', bufunfa: 'dinheiro', invest: 'investimento',
};
export const expand = (question: string): string => normalizeText(question).replace(/\b(\d+)[oa]\b/g, '$1').split(' ').map((w) => SLANG[w] ?? w).join(' ');

const STOP = new Set((
  'a o as os um uma uns umas de do da dos das em no na nos nas num numa por pelo pela para com sem que e ou se ao aos ate como qual quais quanto quantos quanta quantas quando onde quem '
  + 'eu tu ele ela eles elas voce voces nos me te lhe meu minha meus minhas seu sua seus suas nosso nossa isso isto esse essa este esta esses essas aquele aquela aqui ali la ai '
  + 'ser sou e eh era foi sao estou esta estao estava ter tenho tem tinha ha haver fazer faco faz fazendo quero queria gostaria posso pode poderia consigo conseguir devo deve deveria preciso precisa '
  + 'ja so mais muito muita bem tao tambem ainda entao pois mas porque sobre me ajuda ajudar ajude explica explicar explique diga dizer falar fala mostra mostrar mostre saber sei sabe significa significado '
  + 'janeiro fevereiro marco abril maio junho julho agosto setembro outubro novembro dezembro ontem '
  + 'quer dizer funciona funcionam serve algum alguma alguns algumas coisa coisas jeito forma maneira gente favor oi ola bom boa vou vai va ir oque tipo exemplo mil reais real milhao milhoes app aplicativo sistema programa patrick assistente'
).split(' '));

/** Palavras diferentes para a mesma ideia. A primeira de cada linha representa as outras. */
const GROUPS = [
  'excluir apagar deletar remover tirar eliminar retirar',
  'cadastrar adicionar registrar lancar incluir inserir colocar criar anotar botar por nova novo lancamento cadastro registro',
  'mudar trocar alterar editar corrigir modificar ajustar atualizar consertar',
  'celular aparelho telefone smartphone iphone android',
  'economizar poupar economia guardar juntar',
  'reduzir cortar diminuir baixar enxugar',
  'investir aplicar aplicacao',
  'render rendimento rentabilidade retorno lucro lucrar',
  'alerta aviso notificacao lembrete avisar lembrar',
  'foto imagem retrato avatar',
  'esconder ocultar escondido oculto sumir sumiu',
  'mercado supermercado feira',
  'comida alimentacao comer',
  'carro veiculo moto automovel',
  'casa imovel apartamento moradia',
  'aumentar subir melhorar crescer',
  'baixo ruim pior',
  'devolver estorno reembolso devolucao reembolsar estornar',
  'comecar iniciar inicio iniciante',
  'procurar buscar encontrar achar pesquisar localizar',
  'exportar baixar gerar',
  'recorrente fixo',
  'duplicado repetido dobro duplicidade',
  'planilha excel xlsx',
  'aposentar aposentadoria previdenciario',
  'golpe fraude golpista enganar enganado',
  'quebrar falir falencia quebrou faliu',
  'parceiro marido esposa namorado namorada casal conjuge',
  'seguro confiavel seguranca',
  'recibo comprovante nota',
  'cartao cartoes',
  'saque sacar resgatar resgate',
  'imposto tributo tributacao ir',
  'pagar quitar pagamento quitacao',
  'divida devendo dever endividado',
  'negociar renegociar acordo',
];
/** Palavras que perderiam o sentido no radical. */
const WHOLE = new Set('renda rendas dividendo dividendos conta contas meta metas custodia previdencia caixa casal selic acoes ouro score mei sac price seguros bens'.split(' '));

/** Radical aproximado: "investindo", "investi" e "investimento" viram "invest". */
export function stem(word: string): string {
  if (WHOLE.has(word)) return word.replace(/s$/, '');
  let w = word;
  if (w.length > 3) {
    if (/oes$|aes$/.test(w)) w = `${w.slice(0, -3)}ao`;
    else if (/[aeou]is$/.test(w) && w.length > 4) w = `${w.slice(0, -2)}l`;
    else if (/[rz]es$/.test(w)) w = w.slice(0, -2);
    else if (/ns$/.test(w)) w = `${w.slice(0, -2)}m`;
    else if (/s$/.test(w) && !/ss$/.test(w)) w = w.slice(0, -1);
  }
  for (const end of ['amento', 'imento', 'acao', 'icao', 'ando', 'endo', 'indo', 'aram', 'eram', 'iram', 'aria', 'eria', 'iria', 'asse', 'esse', 'isse', 'ado', 'ada', 'ido', 'ida', 'ava', 'amos', 'emos', 'imos', 'ar', 'er', 'ir', 'ei', 'ou', 'eu', 'iu', 'em', 'am', 'a', 'e', 'i', 'o']) {
    if (w.endsWith(end) && w.length - end.length >= 3) return w.slice(0, -end.length);
  }
  return w;
}

const SAME = new Map<string, string>();
for (const line of GROUPS) {
  const words = line.split(' ');
  for (const w of words) if (!SAME.has(stem(w))) SAME.set(stem(w), stem(words[0]));
}
const concept = (word: string): string => { const s = stem(word); return SAME.get(s) ?? s; };
const words = (q: string): string[] => q.split(' ').filter((w) => w && !STOP.has(w));
const concepts = (q: string): string[] => [...new Set(words(q).map(concept))];

/** `text` ausente: é pergunta sobre os números da pessoa, respondida por cálculo. */
export interface Entry { id: string; q: string; topic?: Topic }
interface Doc { entry: Entry; phrases: { ideas: string[]; words: Set<string> }[]; all: Set<string> }

const DOCS: Doc[] = [
  ...[...APP_TOPICS, ...MONEY_TOPICS].map((t) => ({ entry: { id: t.id, q: t.q, topic: t }, texts: [t.q, ...t.also] })),
  ...DATA_QUESTIONS.map((d) => ({ entry: { id: d.q, q: d.q }, texts: [d.q, ...d.also] })),
].map(({ entry, texts }) => {
  const phrases = texts.map((t) => ({ ideas: concepts(expand(t)), words: new Set(expand(t).split(' ')) }));
  return { entry, phrases, all: new Set(phrases.flatMap((p) => p.ideas)) };
});

/** Quanto cada ideia ajuda a distinguir as dúvidas entre si. */
const WEIGHT = new Map<string, number>();
for (const d of DOCS) for (const c of d.all) WEIGHT.set(c, (WEIGHT.get(c) ?? 0) + 1);
for (const [c, n] of WEIGHT) WEIGHT.set(c, Math.log(1 + DOCS.length / n));
/** Palavra que não existe em dúvida nenhuma: pesa contra, senão "capital da França" viraria investimento. */
const UNKNOWN = 3.2;

const VOCAB = new Map<string, string>();
for (const t of [...APP_TOPICS, ...MONEY_TOPICS].flatMap((x) => [x.q, ...x.also]).concat(DATA_QUESTIONS.flatMap((d) => [d.q, ...d.also]), GROUPS)) for (const w of words(expand(t))) VOCAB.set(w, concept(w));

/** Trocas, faltas, sobras e inversões de letras entre duas palavras, até `max`. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let two: number[] = [];
  let one = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      row[j] = Math.min(one[j] + 1, row[j - 1] + 1, one[j - 1] + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], two[j - 2] + 1);
    }
    two = one;
    one = row;
  }
  return one[b.length];
}

/** Trocas comuns no começo da palavra: "envestir", "sertificado". Fora delas, a primeira letra quase nunca é a errada. */
const FIRST: Record<string, string> = { i: 'e', c: 's', u: 'o', z: 's' };
const first = (w: string) => FIRST[w[0]] ?? w[0];

/** Palavra conhecida mais parecida, ou null. */
export function closest(word: string, vocab: Iterable<string>): string | null {
  if (word.length < 5 || /\d/.test(word)) return null;
  const max = word.length >= 8 ? 2 : 1;
  let best: { w: string; d: number } | null = null;
  for (const w of vocab) {
    if (w.length < 4 || first(w) !== first(word)) continue;
    const d = distance(word, w, max);
    if (d <= max && d < (best?.d ?? 99)) best = { w, d };
  }
  return best?.w ?? null;
}

/** Corrige a digitação usando o vocabulário das dúvidas: "envestir", "cartaõ", "inflasao". */
export const correct = (q: string): string => q.split(' ').map((w) => (STOP.has(w) || VOCAB.has(w) || WEIGHT.has(concept(w)) ? w : closest(w, VOCAB.keys()) ?? w)).join(' ');

export interface Match { entry: Entry; /** De 0 a 1. */ score: number }

/** Dúvidas em ordem de semelhança com a frase. */
export function search(question: string): Match[] {
  const q = expand(question);
  const every = new Set(q.split(' '));
  const raw = words(q.replace(/\b\d+ ?(x|vezes)\b/g, 'parcelado'));
  const asked = new Map<string, number>();
  for (const w of raw) {
    const c = concept(w);
    // Valores citados não dizem do que se trata, a não ser em "50 30 20" ou "13".
    if (/^\d/.test(w) && !WEIGHT.has(c)) continue;
    if (WEIGHT.has(c)) asked.set(c, 1);
    else {
      const near = closest(w, VOCAB.keys());
      if (near) asked.set(VOCAB.get(near)!, Math.max(asked.get(VOCAB.get(near)!) ?? 0, 0.85));
      else asked.set(c, 1);
    }
  }
  const weigh = (c: string) => WEIGHT.get(c) ?? UNKNOWN;
  const total = [...asked.keys()].reduce((s, c) => s + weigh(c), 0);
  const out: Match[] = [];
  for (const d of DOCS) {
    // O que a pessoa disse que esta dúvida cobre, e quanto do melhor jeito de perguntar ela usou.
    let said = 0;
    for (const [c, sure] of asked) if (d.all.has(c)) said += weigh(c) * sure;
    if (!said && asked.size) continue;
    let phrase = 0;
    let same = 0;
    for (const p of d.phrases) {
      let hit = 0;
      let sum = 0;
      for (const c of p.ideas) { sum += weigh(c); hit += weigh(c) * (asked.get(c) ?? 0); }
      let both = 0;
      for (const w of every) if (p.words.has(w)) both++;
      const alike = both / (every.size + p.words.size - both);
      same = Math.max(same, alike);
      // Dizer tudo de uma frase longa vale um pouco mais do que tudo de uma palavra só.
      if (sum) phrase = Math.max(phrase, (hit / sum) * (hit / (hit + 0.35)));
    }
    // As palavras exatas, inclusive "onde" e "como", desempatam dúvidas sobre o mesmo assunto.
    const score = asked.size ? 0.42 * (said / total) + 0.42 * phrase + 0.16 * same : same;
    if (score > 0) out.push({ entry: d.entry, score });
  }
  return out.sort((a, b) => b.score - a.score);
}

/** Alguma parte importante da frase não aparece em dúvida nenhuma: "receita de bolo de cenoura". */
export const isForeign = (question: string): boolean => {
  const list = words(expand(question)).filter((w) => !/^\d/.test(w));
  return list.filter((w) => !WEIGHT.has(concept(w)) && !closest(w, VOCAB.keys())).length >= list.length / 2;
};

export const topicById = (id: string): Topic | undefined => TOPICS.get(id);
const TOPICS = new Map([...APP_TOPICS, ...MONEY_TOPICS].map((t) => [t.id, t]));
