import { review } from '../../../../servidor/src/guarda/conferencia';
import type { AssistantAnswer, DateISO, FinanceData } from '../../types';
import { answerLocally } from '../assistant';
import { formatDateAt } from '../format';
import { expand, search } from '../guide/match';
import { type Exchange, lookUp, portrait, safeForAI } from './context';

/** O que vai para a IA do servidor em cada passo. */
export interface Brief { pergunta: string; conversa: { de: 'pessoa' | 'patrick'; texto: string }[]; retrato: string; hoje: string }
export interface Remote {
  /** `recusa`: o servidor não vai passar esta pergunta para a IA, e este é o texto a mostrar. */
  plan(b: Brief): Promise<{ perguntas: string[]; recusa?: string }>;
  /** Sem texto, `errados` diz o que a resposta trazia e não podia. */
  reply(b: Brief & { consultas: string; errados: string[] }): Promise<{ texto: string; errados?: string[]; recusa?: string }>;
}

const DIRECT = /^(e )?(quanto|quantos|quantas|qual|quais|quando|onde|o que (vence|e|sao|significa)|como (esta|estao|registro|cadastro|crio|importo|adiciono|excluo|apago|mudo|altero|funciona))\b/;
/** Situação, plano ou opinião: pede conversa, e não um número. */
const OPEN = /\b(se eu|e se|mas|porque|por que|acho|quero|queria|gostaria|penso|pensando|preocupad\w*|desesperad\w*|medo|ajud\w*|explic\w*|resum\w*|compar\w*|conselho|opiniao|devo|deveria|consigo|conseguimos|da para|compensa|vale a pena|parar de|trocar|pra mim|me (conta|diz|fala|ajuda|da))\b/;

/** As respostas prontas são imediatas e exatas. A IA entra quando a pergunta é aberta, longa ou não foi entendida. */
export function wantsConversation(question: string, local: AssistantAnswer, history: readonly Exchange[] = []): boolean {
  if (local.unsure) return true;
  const q = expand(question).trim();
  if ((search(question)[0]?.score ?? 0) >= 0.92) return false;
  const words = q.split(/\s+/).length;
  if (words <= 2 && !history.at(-1)?.ai) return false;
  if (history.at(-1)?.ai && words <= 6) return true;
  // "E no mês passado?": o app já completou com a pergunta anterior.
  if (history.length && words <= 7 && q.startsWith('e ')) return false;
  return OPEN.test(q) || words > 11 || !DIRECT.test(q);
}

const ORDER = /^(?:por favor |patrick |pode |voce pode |quero |queria |preciso )*(?:registr|anot|lanc|adicion|cadastr|coloc|inclui)(?:a|e|ar|ue)? (?:(?:um|uma|o|a|esse|essa|este|esta|mais|ai|pra mim|para mim) )*(?:gasto|despesa|compra|receita|entrada|pagamento|r\$|\d)/;
/** "Registra um gasto de 45 reais no mercado": ele ainda não faz isso, e dizer só quanto já foi gasto pareceria que fez. */
export const isOrder = (question: string): boolean => ORDER.test(expand(question));
export const orderAnswer = (data: FinanceData, today: DateISO): AssistantAnswer => {
  const how = answerLocally('Como registro um gasto?', data, today);
  return { ...how, text: `Ainda não consigo registrar por aqui: nada foi lançado. ${how.text}` };
};

/** Só texto simples: nada de links, títulos nem código, venha de onde vier. */
export const tidy = (s: string): string => s
  .replace(/<think>[\s\S]*?<\/think>/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\bhttps?:\/\/\S+/g, '').replace(/[`#>|]+/g, '')
  .replace(/(^|[^*])\*(?!\*)([^*\n]+)\*(?!\*)/g, '$1$2').replace(/^\s*[-*•]\s+/gm, '• ').replace(/ ?[—–] ?/g, ', ').replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
  .replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').trim();

const NOTE = 'Escrito pela IA do seu servidor, com os números do app. Ela pode errar: confira antes de decidir.';

/** Null quando a IA não deu uma resposta que se possa mostrar: aí vale a resposta pronta. */
export async function converse(question: string, own: FinanceData, today: DateISO, history: readonly Exchange[], remote: Remote): Promise<AssistantAnswer | null> {
  const data = safeForAI(own);
  const brief: Brief = {
    pergunta: question, retrato: portrait(data, today), hoje: formatDateAt(today, 'longa', today),
    conversa: history.slice(-3).flatMap((h) => [{ de: 'pessoa' as const, texto: h.question }, ...(h.answer ? [{ de: 'patrick' as const, texto: h.answer.slice(0, 800) }] : [])]),
  };
  const { perguntas: asked, recusa } = await remote.plan(brief);
  if (recusa) return { text: recusa };
  const consultas = lookUp(question, asked, data, today, history.at(-1)?.question);
  const said = (de: 'pessoa' | 'patrick') => brief.conversa.filter((c) => c.de === de).map((c) => c.texto);
  const mine = [question, ...said('pessoa')].join('\n');
  let errados: string[] = [];
  for (let i = 0; i < 2; i++) {
    const r = await remote.reply({ ...brief, consultas, errados });
    if (r.recusa) return { text: r.recusa };
    const text = tidy(r.texto);
    if (!text) { errados = r.errados ?? []; continue; }
    // O servidor já conferiu. Aqui vale de novo, para um servidor antigo.
    const v = review(text, mine, brief.retrato, consultas, ...said('patrick'));
    errados = v.numbers;
    if (!v.fault) {
      const href = asked.map((q) => answerLocally(q, data, today)).find((a) => !a.unsure && a.href)?.href;
      return { text, ai: true, note: NOTE, href };
    }
  }
  return null;
}
