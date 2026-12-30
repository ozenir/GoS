import type { AssistantAnswer, DateISO, FinanceData, MonthISO } from '../../types';
import { answerLocally } from '../assistant';
import { addMonths, addMonthsToMonth, monthEnd, monthOf, MONTHS_LONG, monthStart } from '../dates';
import { formatMonth } from '../format';
import { expand, search } from '../guide/match';
import { parseAmounts, parseMonths } from '../guide/parse';
import { formatDecimal, formatMoney } from '../money';
import { liquidReserve } from '../health';
import { categoryTotals, expenseOf, monthlyAverages, totals } from '../ledger';

/** O que a IA recebe. Todo número sai do app: ela não vê o banco nem faz contas. */

/** Um trecho da conversa, do mais antigo ao mais recente. */
export interface Exchange { question: string; answer?: string; /** Quem respondeu foi a IA, e não as respostas prontas. */ ai?: boolean }

const plain = (s: string) => s.replaceAll('**', '');
/** `title`: o que os números do cartão são. Na tela o contexto diz; em texto corrido, "CDB: 26%" passa por rendimento. */
const written = (a: AssistantAnswer, title = ''): string => plain([
  a.text, a.own,
  a.facts?.length ? title + a.facts.map((f) => `${f.label}: ${f.value}`).join('; ') : '',
  a.steps?.length ? a.steps.map((s, i) => `${i + 1}) ${s}`).join(' ') : '', a.note,
].filter(Boolean).join(' '));

const PORTRAIT: [question: string, title?: string][] = [
  ['Qual é o meu saldo?', 'Saldo por conta: '], ['Qual é o meu patrimônio?', 'Composição: '], ['Quanto gastei neste mês?'], ['Quanto recebi neste mês?', 'De onde veio: '], ['Quanto gasto em média por mês?'],
  ['Quanto minha despesa aumentou em relação ao mês passado?'], ['Qual categoria mais compromete minha renda?', 'Peso na renda: '], ['Quanto posso gastar neste mês sem comprometer minhas metas?', 'Como o app chegou aí: '],
  ['Quanto eu tenho de dívidas?', 'Quanto falta pagar de cada uma: '], ['Qual é a fatura dos meus cartões?', 'Faturas: '], ['O que vence nos próximos dias?', 'Vencimentos: '],
  ['Como estão minhas metas?', 'Quanto de cada meta já foi guardado: '], ['Qual é a minha reserva?'], ['Como estão meus investimentos?', 'Parte de cada tipo na carteira (não é rendimento): '],
  ['Quanto estou pagando em assinaturas?', 'Preço por mês: '], ['Como está minha saúde financeira?', 'Notas de 0 a 100: '], ['Qual a taxa do CDI hoje?'],
];
/** Nomes que a pessoa usa, para a IA perguntar pelos certos. */
function names(data: FinanceData, today: DateISO): string[] {
  const from = monthStart(monthOf(addMonths(today, -6)));
  const shops = new Map<string, number>();
  for (const t of data.transactions) if (t.date >= from && t.date <= today && t.merchant && expenseOf(t) > 0) shops.set(t.merchant, (shops.get(t.merchant) ?? 0) + expenseOf(t));
  const list = (title: string, items: string[]) => (items.length ? [`- ${title}: ${items.join(', ')}.`] : []);
  return [
    ...list('Categorias em que mais gasta', categoryTotals(data.transactions, from, today, 'despesa').slice(0, 12).map((c) => c.category.name)),
    ...list('Lojas e serviços em que mais gasta', [...shops].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([n]) => n.slice(0, 40))),
  ];
}
const monthName = (m: MonthISO) => formatMonth(m, 'longo').toLowerCase();
/** "Neste mês" vira "neste mês (dezembro de 2026)": sem o nome, a IA troca os períodos. */
const dated = (text: string, today: DateISO): string => {
  const now = monthOf(today);
  return text.replace(/\b(neste mês|mês passado)(?! completo)\b/gi, (m) => `${m} (${monthName(/passado/i.test(m) ? addMonthsToMonth(now, -1) : now)})`);
};
/** Seis meses de gastos e receitas, um por linha. */
function byMonth(data: FinanceData, today: DateISO): string[] {
  const list = [5, 4, 3, 2, 1, 0].map((n) => addMonthsToMonth(monthOf(today), -n)).map((m) => ({ m, t: totals(data.transactions, monthStart(m), monthEnd(m)) })).filter(({ t }) => t.expense || t.income);
  return list.length > 1 ? [`- Mês a mês: ${list.map(({ m, t }) => `${monthName(m)}: gastou ${formatMoney(t.expense)} e recebeu ${formatMoney(t.income)}`).join('; ')}.`] : [];
}
/** A situação da pessoa em uma página. */
export const portrait = (data: FinanceData, today: DateISO): string => [...new Set([
  ...PORTRAIT.map(([q, title]) => ({ a: answerLocally(q, data, today), title })).filter(({ a }) => !a.unsure && !a.general).map(({ a, title }) => `- ${dated(written(a, title), today)}`), ...byMonth(data, today), ...names(data, today),
])].join('\n');

/** "Quanto guardar por mês para juntar 20 mil em 12 meses": o app responde contando tudo o que a pessoa já tem; aqui vai também a conta do zero. */
function fromZero(q: string): string {
  if (!/\b(juntar|guardar|economizar)\b/i.test(q)) return '';
  const total = parseAmounts(q).find((a) => !a.monthly)?.value;
  const months = parseMonths(q);
  return total && months && months > 1 ? ` Começando do zero, ${formatMoney(total)} em ${months} meses são ${formatMoney(Math.ceil(total / months))} por mês, sem contar rendimento.` : '';
}
/** Um valor citado na pergunta: se cabe no mês é o app quem diz. Deixada para a IA, essa comparação sai errada. */
function fits(question: string, data: FinanceData, today: DateISO): string[] {
  const price = parseAmounts(question).find((a) => !a.monthly)?.value;
  if (!price) return [];
  const { income, expense } = monthlyAverages(data.transactions, today);
  // Dinheiro que entrou não é compra: a conta útil é o que ele faz pela reserva.
  if (/\b(ganhei|recebi|vou receber|vou ganhar|herdei|sobrou|sobraram|bonus|decimo terceiro|heranca)\b/.test(expand(question))) {
    const kept = liquidReserve(data, today, today) + price;
    const missing = expense * 6 - kept;
    return expense > 0 ? [`- Se os ${formatMoney(price)} recebidos forem inteiros para a reserva, ela passa a cobrir ${formatDecimal(kept / expense, 1)} meses de despesas, e ${missing > 0 ? `faltam ${formatMoney(missing)} para os 6 meses` : 'os 6 meses recomendados estão completos'}. Se forem gastos em outra coisa, nada deles sobra para guardar, e a reserva continua cobrindo ${formatDecimal((kept - price) / expense, 1)} meses. Esse dinheiro é à parte da folga de gastos do mês.`] : [];
  }
  const a = answerLocally(`Posso gastar ${formatMoney(price)} neste mês?`, data, today);
  const spare = income - expense;
  const n = spare > 0 ? Math.ceil(price / spare) : 0;
  return [`- ${plain(a.text)}${n && n <= 60 ? ` Pela sobra média de ${formatMoney(spare)} por mês, ${n === 1 ? 'um mês de sobra paga' : `são ${n} meses de sobra`}.` : ''}`];
}
/** "Novembro comparado com outubro": a diferença do total e das categorias que mais mudaram. */
function twoMonths(question: string, data: FinanceData, today: DateISO): string[] {
  const q = expand(question);
  const now = monthOf(today);
  const said = MONTHS_LONG.map((name, i) => ({ at: q.search(new RegExp(`\\b${expand(name)}\\b`)), i })).filter((x) => x.at >= 0);
  if (said.length !== 2) return [];
  const [a, b] = said.map(({ i }) => { const m = `${now.slice(0, 4)}-${String(i + 1).padStart(2, '0')}`; return m > now ? addMonthsToMonth(m, -12) : m; }).sort();
  const cats = (m: MonthISO) => new Map(categoryTotals(data.transactions, monthStart(m), monthEnd(m), 'despesa').map((c) => [c.category.name, c.total]));
  const [ca, cb] = [cats(a), cats(b)];
  const sum = (m: Map<string, number>) => [...m.values()].reduce((s, v) => s + v, 0);
  const verb = (d: number) => (d > 0 ? `${formatMoney(d)} a mais` : d < 0 ? `${formatMoney(-d)} a menos` : 'igual');
  const top = [...new Set([...ca.keys(), ...cb.keys()])].map((n) => ({ n, a: ca.get(n) ?? 0, b: cb.get(n) ?? 0 })).sort((x, y) => Math.abs(y.b - y.a) - Math.abs(x.b - x.a)).slice(0, 4);
  return [`- De ${monthName(a)} para ${monthName(b)}: o total gasto foi de ${formatMoney(sum(ca))} para ${formatMoney(sum(cb))}, ${verb(sum(cb) - sum(ca))}. O que mais mudou: ${top.map((t) => `${t.n}, de ${formatMoney(t.a)} para ${formatMoney(t.b)}, ${verb(t.b - t.a)}`).join('; ')}.`];
}
/** Responde às perguntas que a IA fez ao app e junta as explicações do guia que têm a ver com o assunto. */
export function lookUp(question: string, asked: readonly string[], data: FinanceData, today: DateISO, before = ''): string {
  // "E se eu usar para viajar?": o valor foi dito na pergunta anterior.
  const subject = parseAmounts(question).length ? question : `${before} ${question}`;
  const found = asked.slice(0, 4).map((q) => ({ q, a: answerLocally(q, data, today) })).filter(({ a }) => !a.unsure).map(({ q, a }) => `- ${q} ${dated(written(a), today)}${fromZero(q)}`);
  const guide = search(question).filter((m) => m.score >= 0.5).slice(0, 2).map((m) => `- ${m.entry.q} ${written(answerLocally(m.entry.q, data, today))}`);
  return [...new Set([...fits(subject, data, today), ...twoMonths(question, data, today), ...found, ...guide])].join('\n').slice(0, 6000);
}

// ───────────── Conferência ─────────────

const UNITS: Record<string, number> = { mil: 1e3, milhao: 1e6, milhoes: 1e6 };
/** Valores em reais e porcentagens escritos em um texto. */
function figures(text: string): { value: number; kind: 'R$' | '%'; raw: string }[] {
  const out: { value: number; kind: 'R$' | '%'; raw: string }[] = [];
  const read = (s: string) => Number(s.replaceAll('.', '').replace(',', '.'));
  const t = plain(text).replaceAll('\u00a0', ' ');
  for (const m of t.matchAll(/R\$ ?(\d[\d.]*(?:,\d+)?)(?: (mil|milhão|milhões)\b)?/g)) out.push({ value: read(m[1].replace(/\.$/, '')) * (m[2] ? UNITS[m[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '')] : 1), kind: 'R$', raw: m[0] });
  for (const m of t.matchAll(/(?<!R\$ ?[\d.,]*)\b(\d[\d.]*(?:,\d+)?)(?: (mil|milhão|milhões))?(?: de)? reais\b/g)) out.push({ value: read(m[1]) * (m[2] ? UNITS[m[2].normalize('NFD').replace(/[\u0300-\u036f]/g, '')] : 1), kind: 'R$', raw: m[0] });
  for (const m of t.matchAll(/(\d[\d.]*(?:,\d+)?) ?%/g)) out.push({ value: read(m[1]), kind: '%', raw: m[0] });
  return out;
}
/** Regras de bolso que o guia ensina e a IA pode citar sem consultar. */
const RULES = [10, 20, 30, 50, 100];
/**
 * Os números que a IA escreveu e que ninguém lhe deu. Arredondar até 1% é aceito, e também a metade, o ano ou o mês de um valor do app, no centavo.
 * Somas e diferenças não: ela subtrai coisas que não se subtraem, e a conta certa de uma ideia errada engana mais.
 */
export function invented(answer: string, ...sources: string[]): string[] {
  const all = sources.join('\n');
  const known = figures(all);
  // Na pergunta, "guardo 500 por mês" não traz o R$.
  const loose = [...all.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => Number(m[0].replace(/\.$/, '').replaceAll('.', '').replace(',', '.')));
  const reais = [...new Set(known.filter((k) => k.kind === 'R$').map((k) => k.value))];
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.005, Math.abs(b) * 0.01);
  const exact = (a: number, b: number) => Math.abs(a - b) < 0.011;
  const derived = (v: number) => reais.some((a) => exact(v, a * 12) || exact(v, a / 12) || exact(v, a / 2));
  return figures(answer).filter((f) => {
    if (f.kind === '%' && RULES.includes(f.value)) return false;
    if (known.some((k) => k.kind === f.kind && near(f.value, k.value))) return false;
    if (loose.some((n) => near(f.value, n) || (f.kind === 'R$' && near(f.value, n * 1000)))) return false;
    return f.kind === '%' || !derived(f.value);
  }).map((f) => f.raw);
}
