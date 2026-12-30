import type { AssistantAnswer, DateISO, FinanceData } from '../../types';
import { answerLocally } from '../assistant';
import { addMonths, monthStart, monthOf } from '../dates';
import { search } from '../guide/match';
import { parseAmounts, parseMonths } from '../guide/parse';
import { formatMoney } from '../money';
import { categoryTotals, expenseOf } from '../ledger';

/** O que a IA recebe. Todo número sai do app: ela não vê o banco nem faz contas. */

/** Um trecho da conversa, do mais antigo ao mais recente. */
export interface Exchange { question: string; answer?: string; /** Quem respondeu foi a IA, e não as respostas prontas. */ ai?: boolean }

const plain = (s: string) => s.replaceAll('**', '');
const written = (a: AssistantAnswer): string => plain([
  a.text, a.own,
  a.facts?.length ? a.facts.map((f) => `${f.label}: ${f.value}`).join('; ') : '',
  a.steps?.length ? a.steps.map((s, i) => `${i + 1}) ${s}`).join(' ') : '', a.note,
].filter(Boolean).join(' '));

const PORTRAIT = [
  'Qual é o meu saldo?', 'Qual é o meu patrimônio?', 'Quanto gastei neste mês?', 'Quanto recebi neste mês?', 'Quanto gasto em média por mês?', 'Quanto minha despesa aumentou em relação ao mês passado?',
  'Qual categoria mais compromete minha renda?', 'Quanto posso gastar neste mês sem comprometer minhas metas?', 'Quanto eu tenho de dívidas?', 'Qual é a fatura dos meus cartões?', 'O que vence nos próximos dias?',
  'Como estão minhas metas?', 'Qual é a minha reserva?', 'Como estão meus investimentos?', 'Quanto estou pagando em assinaturas?', 'Como está minha saúde financeira?', 'Qual a taxa do CDI hoje?',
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
/** A situação da pessoa em uma página. */
export const portrait = (data: FinanceData, today: DateISO): string => [...new Set([
  ...PORTRAIT.map((q) => answerLocally(q, data, today)).filter((a) => !a.unsure && !a.general).map((a) => `- ${written(a)}`), ...names(data, today),
])].join('\n');

/** "Quanto guardar por mês para juntar 20 mil em 12 meses": o app responde contando tudo o que a pessoa já tem; aqui vai também a conta do zero. */
function fromZero(q: string): string {
  if (!/\b(juntar|guardar|economizar)\b/i.test(q)) return '';
  const total = parseAmounts(q).find((a) => !a.monthly)?.value;
  const months = parseMonths(q);
  return total && months && months > 1 ? ` Começando do zero, ${formatMoney(total)} em ${months} meses são ${formatMoney(Math.ceil(total / months))} por mês, sem contar rendimento.` : '';
}
/** Responde às perguntas que a IA fez ao app e junta as explicações do guia que têm a ver com o assunto. */
export function lookUp(question: string, asked: readonly string[], data: FinanceData, today: DateISO): string {
  const found = asked.slice(0, 4).map((q) => ({ q, a: answerLocally(q, data, today) })).filter(({ a }) => !a.unsure).map(({ q, a }) => `- ${q} ${written(a)}${fromZero(q)}`);
  const guide = search(question).filter((m) => m.score >= 0.35).slice(0, 2).map((m) => `- ${m.entry.q} ${written(answerLocally(m.entry.q, data, today))}`);
  return [...new Set([...found, ...guide])].join('\n').slice(0, 6000);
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
 * Os números que a IA escreveu e que ninguém lhe deu. Arredondar até 1% é aceito, e também uma conta simples com os números do app
 * (soma, diferença, metade, por ano ou por mês), desde que bata no centavo.
 */
export function invented(answer: string, ...sources: string[]): string[] {
  const all = sources.join('\n');
  const known = figures(all);
  // Na pergunta, "guardo 500 por mês" não traz o R$.
  const loose = [...all.matchAll(/\d[\d.]*(?:,\d+)?/g)].map((m) => Number(m[0].replace(/\.$/, '').replaceAll('.', '').replace(',', '.')));
  const reais = [...new Set(known.filter((k) => k.kind === 'R$').map((k) => k.value))];
  const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(0.005, Math.abs(b) * 0.01);
  const exact = (a: number, b: number) => Math.abs(a - b) < 0.011;
  const derived = (v: number) => reais.some((a) => exact(v, a * 12) || exact(v, a / 12) || exact(v, a / 2) || reais.some((b) => exact(v, a + b) || exact(v, a - b)));
  return figures(answer).filter((f) => {
    if (f.kind === '%' && RULES.includes(f.value)) return false;
    if (known.some((k) => k.kind === f.kind && near(f.value, k.value))) return false;
    if (loose.some((n) => near(f.value, n) || (f.kind === 'R$' && near(f.value, n * 1000)))) return false;
    return f.kind === '%' || !derived(f.value);
  }).map((f) => f.raw);
}
