import type { AssistantAnswer, Cents, DateISO, FinanceData, MonthISO, Transaction } from '../types';
import { budgetSummary, recurringAmounts } from './budget';
import { cashEvents } from './calendar';
import { cardSummary } from './cards';
import { CATEGORIES, categoryById } from './categories';
import { merchantKey } from './categorize';
import {
  addDays, addMonths, addMonthsToMonth, dayOf, diffDays, isDateISO, makeDate, monthEnd, monthOf, monthRange, monthStart, MONTHS_LONG,
} from './dates';
import { formatDateAt, formatMonth } from './format';
import { goalProgress } from './goals';
import { healthScore, liquidReserve } from './health';
import { findSubscriptions } from './insights';
import {
  accountBalances, availableBalance, categoryTotals, contributionOf, expenseOf, fullMonthsWithData, incomeOf, inRange, monthlyAverages, monthlyFlow, savingsRate, totals,
} from './ledger';
import { formatDecimal, formatMoney, formatPct } from './money';
import { netWorthAt, netWorthBreakdown } from './networth';
import { portfolioSummary } from './portfolio';
import { containsWords, normalizeText } from './text';

/** Permite trocar o motor local por um modelo de linguagem sem mudar a interface. */
export interface AssistantProvider {
  answer(question: string, data: FinanceData, today: DateISO): Promise<AssistantAnswer>;
}

export const ASSISTANT_SUGGESTIONS: string[] = [
  'Quanto gastei com alimentação nos últimos seis meses?',
  'Quanto posso gastar neste mês sem comprometer minhas metas?',
  'Quanto minha despesa aumentou em relação ao mês passado?',
  'Qual categoria mais compromete minha renda?',
  'Quanto preciso economizar para alcançar R$ 100 mil?',
  'Quanto estou pagando em assinaturas?',
  'Qual foi meu rendimento real descontando a inflação?',
  'Quanto eu tenho de dívidas?',
];

// ───────────── Compreensão ─────────────

const NUMBERS: Record<string, number> = {
  um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, dezoito: 18,
  vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, trezentos: 300,
  quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900,
};
const NUM = `\\d+|${Object.keys(NUMBERS).join('|')}`;
const toNumber = (s: string): number => NUMBERS[s] ?? Number(s);

/** "R$ 100 mil", "1,5 milhão", "50k", "meio milhão", "cem mil", "R$ 100.000,00". */
export function parseAmount(question: string): Cents | null {
  const s = question.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const unit: Record<string, number> = { mil: 1e3, k: 1e3, milhao: 1e6, milhoes: 1e6, mi: 1e6, bilhao: 1e9, bilhoes: 1e9 };
  if (/\bmeio milhao\b/.test(s)) return 50_000_000;
  const scaled = /(?:r\$\s*)?(\d+(?:[.,]\d+)*)\s*(milhoes|milhao|bilhoes|bilhao|mil|mi|k)\b/.exec(s);
  if (scaled) {
    const n = Number(scaled[1].replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
    return Number.isFinite(n) ? Math.round(n * unit[scaled[2]] * 100) : null;
  }
  const worded = new RegExp(`\\b(${Object.keys(NUMBERS).join('|')})(?: e (${Object.keys(NUMBERS).join('|')}))? (mil|milhao|milhoes)\\b`).exec(s);
  if (worded) return (NUMBERS[worded[1]] + (worded[2] ? NUMBERS[worded[2]] : 0)) * unit[worded[3]] * 100;
  if (/\bmil reais\b/.test(s)) return 100_000;
  // Número solto só vale com cifrão, "reais" ou formato de dinheiro, para não confundir com "6 meses".
  const plain = /r\$\s*(\d[\d.,]*)|(\d[\d.,]*)\s*reais|\b(\d{1,3}(?:\.\d{3})+(?:,\d{2})?|\d{4,})\b/.exec(s);
  const raw = plain?.[1] ?? plain?.[2] ?? plain?.[3];
  if (!raw) return null;
  const n = Number(raw.replace(/[.,]$/, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

interface Range { from: DateISO; to: DateISO; label: string; explicit: boolean }

export function parseRange(question: string, today: DateISO): Range {
  const q = normalizeText(question);
  const month = monthOf(today);
  const range = (from: DateISO, to: DateISO, label: string): Range => ({ from, to, label, explicit: true });
  let m = new RegExp(`\\b(?:ultimos|ultimas|passados)? ?(${NUM}) (dias|semanas|meses|mes|anos|ano)\\b`).exec(q);
  if (m && !/\b(daqui|em ate)\b/.test(q)) {
    const n = Math.min(Math.max(1, toNumber(m[1])), 600);
    if (m[2] === 'dias') return range(addDays(today, 1 - n), today, `nos últimos ${n} dias`);
    if (m[2] === 'semanas') return range(addDays(today, 1 - n * 7), today, `nas últimas ${n} semanas`);
    const months = m[2].startsWith('ano') ? n * 12 : n;
    return range(monthStart(addMonthsToMonth(month, 1 - months)), today, months === 1 ? 'neste mês' : `nos últimos ${months} meses`);
  }
  if (/\bmes passado\b|\bultimo mes\b|\bmes anterior\b/.test(q)) {
    const p = addMonthsToMonth(month, -1);
    return range(monthStart(p), monthEnd(p), `em ${formatMonth(p, 'longo')}`);
  }
  if (/\bano passado\b|\bultimo ano\b/.test(q)) {
    const y = Number(today.slice(0, 4)) - 1;
    return range(makeDate(y, 1, 1), makeDate(y, 12, 31), `em ${y}`);
  }
  if (/\b(este|neste|nesse|esse) ano\b/.test(q)) return range(`${today.slice(0, 4)}-01-01`, today, 'neste ano');
  if (/\bhoje\b/.test(q)) return range(today, today, 'hoje');
  if (/\bontem\b/.test(q)) return range(addDays(today, -1), addDays(today, -1), 'ontem');
  if (/\bsemana\b/.test(q)) return range(addDays(today, -6), today, 'nos últimos 7 dias');
  for (const [i, name] of MONTHS_LONG.entries()) {
    m = new RegExp(`\\b${normalizeText(name)}\\b(?: de (\\d{4}))?`).exec(q);
    if (!m) continue;
    let y = m[1] ? Number(m[1]) : Number(today.slice(0, 4));
    if (!m[1] && makeDate(y, i + 1, 1) > today) y -= 1; // "em dezembro", dito em janeiro, é o do ano anterior
    const start = makeDate(y, i + 1, 1);
    if (!isDateISO(start)) break;
    const end = monthEnd(monthOf(start));
    return range(start, end < today ? end : today, `em ${formatMonth(monthOf(start), 'longo')}`);
  }
  m = /\bem (20\d{2})\b/.exec(q);
  if (m) return range(`${m[1]}-01-01`, `${m[1]}-12-31`, `em ${m[1]}`);
  return { from: monthStart(month), to: today, label: 'neste mês', explicit: /\bmes\b/.test(q) };
}

const SYNONYMS: Record<string, string[]> = {
  moradia: ['moradia', 'casa', 'habitacao', 'contas de casa'],
  alimentacao: ['alimentacao', 'comida', 'mercado', 'supermercado', 'supermercados', 'restaurante', 'restaurantes', 'delivery', 'comer'],
  transporte: ['transporte', 'transportes', 'locomocao', 'carro', 'combustivel', 'gasolina'],
  saude: ['saude', 'farmacia', 'remedio', 'remedios', 'medico'],
  educacao: ['educacao', 'estudo', 'estudos', 'escola', 'curso', 'cursos'],
  lazer: ['lazer', 'diversao', 'entretenimento'],
  assinaturas: ['assinaturas', 'assinatura', 'streaming'],
  outros: ['outros'],
  salario: ['salario'], servicos: ['servicos prestados', 'freelance', 'freelas', 'freela'], alugueis: ['alugueis'], rendimentos: ['rendimentos'], extras: ['receitas extras'],
};

function findCategory(q: string, kind: 'despesa' | 'receita') {
  let best: { id: string; size: number } | null = null;
  for (const c of CATEGORIES) {
    if (c.kind !== kind) continue;
    for (const term of SYNONYMS[c.id] ?? []) if (containsWords(q, term) && term.length > (best?.size ?? 0)) best = { id: c.id, size: term.length };
  }
  return best ? categoryById(best.id) : null;
}

const CATEGORY_TERMS = new Set(Object.values(SYNONYMS).flat());

/** Estabelecimento citado que exista nos dados: "quanto gastei com uber". */
function findMerchant(q: string, transactions: readonly Transaction[]): { key: string; name: string } | null {
  let best: { key: string; name: string } | null = null;
  const seen = new Set<string>();
  for (const t of transactions) {
    if (t.type !== 'despesa') continue;
    const key = merchantKey(t);
    // Gasto sem descrição leva o nome da categoria: "alimentação" é a categoria, não um estabelecimento.
    if (key.length < 3 || CATEGORY_TERMS.has(key) || seen.has(key)) continue;
    seen.add(key);
    if (containsWords(q, key) && key.length > (best?.key.length ?? 0)) best = { key, name: t.merchant || t.description };
  }
  return best;
}

// ───────────── Respostas ─────────────

interface Ctx { q: string; raw: string; data: FinanceData; today: DateISO }
const money = (c: Cents) => formatMoney(c);
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
const months = (n: number) => {
  if (n < 24) return plural(n, 'mês', 'meses');
  const y = Math.floor(n / 12);
  return n % 12 === 0 ? `${y} anos` : `${y} anos e ${plural(n % 12, 'mês', 'meses')}`;
};
const NO_DATA: AssistantAnswer = {
  text: 'Ainda não há lançamentos suficientes para responder. Registre ou importe suas movimentações e pergunte de novo.', href: '/importar',
};

function seriesOf(data: FinanceData, from: DateISO, to: DateISO, value: (t: Transaction) => Cents) {
  const list = monthRange(monthOf(from), monthOf(to));
  if (list.length < 2 || list.length > 24) return undefined;
  const map = new Map<MonthISO, Cents>(list.map((m) => [m, 0]));
  for (const t of data.transactions) if (inRange(t, from, to)) map.set(monthOf(t.date), (map.get(monthOf(t.date)) ?? 0) + value(t));
  return list.map((m) => ({ label: formatMonth(m), value: map.get(m)! }));
}

function spending({ q, raw, data, today }: Ctx): AssistantAnswer {
  const range = parseRange(raw, today);
  const merchant = findMerchant(q, data.transactions);
  const category = merchant ? null : findCategory(q, 'despesa');
  // Algo foi citado ("gastei com vinho") mas não existe nos dados: dizer isso em vez de devolver o total.
  const asked = /\bgast\w* (?:com|no|na|em) (?:o |a |os |as |minha |meu )?([a-z]+)/.exec(q)?.[1];
  const generic = /^(total|tudo|geral|mes|ano|semana|ultim\w*|media|este|esse|nesse|neste|cartao|credito|20\d\d)$/;
  if (!merchant && !category && asked && !generic.test(asked) && !MONTHS_LONG.some((m) => normalizeText(m) === asked)) {
    return { text: `Não encontrei gastos com "${asked}" nos seus lançamentos. Tente o nome de uma categoria, como Alimentação, ou de um estabelecimento que apareça no extrato.`, href: '/movimentacoes' };
  }
  const onCard = /\b(no|nos|do|com o|com) (meu |meus )?(cartao|cartoes|credito)\b/.test(q);
  const value = (t: Transaction) => (onCard && !t.cardId ? 0 : merchant ? (merchantKey(t) === merchant.key ? expenseOf(t) : 0) : category ? (t.categoryId === category.id ? expenseOf(t) : 0) : expenseOf(t));
  const list = data.transactions.filter((t) => inRange(t, range.from, range.to) && value(t) !== 0);
  const total = list.reduce((s, t) => s + value(t), 0);
  const what = `${merchant ? ` em ${merchant.name}` : category ? ` com ${category.name}` : ''}${onCard ? ' no cartão' : ''}`;
  // "Farmácia" é parte de Saúde: avisa que o número é da categoria toda.
  const broad = category && !normalizeText(category.name).split(' ').some((w) => containsWords(q, w)) ? ` Considerei toda a categoria ${category.name}.` : '';
  if (!list.length) return { text: `Não há gastos${what} ${range.label}.`, href: '/movimentacoes' };
  const n = monthRange(monthOf(range.from), monthOf(range.to)).length;
  const all = totals(data.transactions, range.from, range.to).expense;
  const facts = [{ label: 'Total', value: money(total) }, { label: 'Lançamentos', value: String(list.length) }];
  if (n > 1) facts.push({ label: 'Média por mês', value: money(Math.round(total / n)) });
  if ((merchant || category) && all > 0) facts.push({ label: 'Parte das despesas', value: formatPct(total / all, 0) });
  return {
    text: `Você gastou ${money(total)}${what} ${range.label}${n > 1 ? `, em média ${money(Math.round(total / n))} por mês` : ''}.${broad}`,
    facts, series: seriesOf(data, range.from, range.to, value), href: '/movimentacoes',
  };
}

function received({ q, raw, data, today }: Ctx): AssistantAnswer {
  const range = parseRange(raw, today);
  const category = findCategory(q, 'receita');
  const value = (t: Transaction) => (category && t.categoryId !== category.id ? 0 : incomeOf(t));
  const total = data.transactions.reduce((s, t) => s + (inRange(t, range.from, range.to) ? value(t) : 0), 0);
  if (total === 0) return { text: `Não há receitas${category ? ` de ${category.name}` : ''} ${range.label}.`, href: '/movimentacoes' };
  return {
    text: `Você recebeu ${money(total)}${category ? ` de ${category.name}` : ''} ${range.label}.`,
    facts: categoryTotals(data.transactions, range.from, range.to, 'receita').slice(0, 4).map((c) => ({ label: c.category.name, value: money(c.total) })),
    series: seriesOf(data, range.from, range.to, value), href: '/movimentacoes',
  };
}

function comparison({ q, data, today }: Ctx): AssistantAnswer {
  const month = monthOf(today);
  const prev = addMonthsToMonth(month, -1);
  const partial = today !== monthEnd(month);
  const until = partial ? addMonths(today, -1) : monthEnd(prev);
  const income = /\b(receita|renda|recebi|ganhei|salario)\b/.test(q);
  const category = income ? null : findCategory(q, 'despesa');
  const pick = (t: Transaction) => (income ? incomeOf(t) : category && t.categoryId !== category.id ? 0 : expenseOf(t));
  const add = (from: DateISO, to: DateISO) => data.transactions.reduce((s, t) => s + (inRange(t, from, to) ? pick(t) : 0), 0);
  const now = add(monthStart(month), today);
  const before = add(monthStart(prev), until);
  const full = add(monthStart(prev), monthEnd(prev));
  const what = income ? 'Sua receita' : category ? `Seu gasto com ${category.name}` : 'Sua despesa';
  if (before <= 0) {
    return { text: `Não há registros de ${formatMonth(prev, 'longo')} no mesmo período para comparar. Neste mês são ${money(now)}.`, href: '/movimentacoes' };
  }
  const delta = now - before;
  const ref = partial ? `até o dia ${dayOf(until)} de ${MONTHS_LONG[Number(prev.slice(5, 7)) - 1]}` : `em ${formatMonth(prev, 'longo')}`;
  const text = delta === 0 ? `${what} está igual à do mês passado: ${money(now)}.`
    : `${what} ${delta > 0 ? 'aumentou' : 'diminuiu'} ${money(Math.abs(delta))} (${formatPct(Math.abs(delta) / before, 0)}) em relação ao mês passado: ${money(now)} agora, contra ${money(before)} ${ref}.`;
  let detail = '';
  if (!income && !category && delta > 0) {
    const old = new Map(categoryTotals(data.transactions, monthStart(prev), until).map((c) => [c.category.id, c.total]));
    const top = categoryTotals(data.transactions, monthStart(month), today).map((c) => ({ name: c.category.name, d: c.total - (old.get(c.category.id) ?? 0) })).sort((a, b) => b.d - a.d)[0];
    if (top && top.d > 0) detail = ` O que mais pesou foi ${top.name}, com ${money(top.d)} a mais.`;
  }
  return {
    text: text + detail,
    facts: [{ label: 'Neste mês', value: money(now) }, { label: partial ? 'Mesmo período do mês passado' : 'Mês passado', value: money(before) }, ...(partial ? [{ label: 'Mês passado completo', value: money(full) }] : [])],
    href: '/relatorio-mensal',
  };
}

function topCategory({ raw, data, today }: Ctx): AssistantAnswer {
  const range = parseRange(raw, today);
  // Sem período citado, três meses completos dizem mais que um mês pela metade.
  const past = fullMonthsWithData(data.transactions, today, 3);
  const [from, to, label] = range.explicit || !past.length ? [range.from, range.to, range.label]
    : [monthStart(past[0]), monthEnd(past[past.length - 1]), past.length === 1 ? 'no último mês completo' : `nos últimos ${past.length} meses completos`];
  const list = categoryTotals(data.transactions, from, to);
  if (!list.length) return NO_DATA;
  const { income } = totals(data.transactions, from, to);
  const top = list[0];
  return {
    text: income > 0
      ? `${top.category.name} é a categoria que mais compromete sua renda: ${formatPct(top.total / income, 0)} do que você recebeu ${label}, ou ${money(top.total)}.`
      : `${top.category.name} é sua maior categoria de gastos ${label}: ${money(top.total)}, ${formatPct(top.share, 0)} das despesas.`,
    facts: list.slice(0, 4).map((c) => ({ label: c.category.name, value: income > 0 ? `${formatPct(c.total / income, 0)} da renda` : money(c.total) })),
    series: list.slice(0, 6).map((c) => ({ label: c.category.name, value: c.total })), href: '/orcamento',
  };
}

function reach({ q, raw, data, today }: Ctx): AssistantAnswer {
  const target = parseAmount(raw);
  if (target === null) return { text: 'Qual valor você quer alcançar? Pergunte, por exemplo: "Quanto preciso economizar para alcançar R$ 100 mil em 3 anos?"', href: '/metas' };
  const current = Math.max(0, availableBalance(data, today)) + data.investments.reduce((s, i) => s + i.currentValue, 0);
  if (current >= target) return { text: `Você já passou de ${money(target)}: somando contas e investimentos, tem ${money(current)}.`, href: '/patrimonio' };
  const missing = target - current;
  const avg = monthlyAverages(data.transactions, today);
  const pace = avg.income - avg.expense;
  const m = new RegExp(`\\b(${NUM}) (anos|ano|meses|mes)\\b`).exec(q);
  const n = m ? toNumber(m[1]) * (m[2].startsWith('ano') ? 12 : 1) : null;
  const per = (k: number) => money(Math.ceil(missing / k));
  const paceText = pace > 0 ? ` Hoje você guarda cerca de ${money(pace)} por mês; nesse ritmo, chega lá em ${months(Math.ceil(missing / pace))}.`
    : ' Hoje suas despesas consomem toda a renda, então o primeiro passo é abrir espaço no orçamento.';
  if (n && n > 0) {
    return {
      text: `Faltam ${money(missing)} para ${money(target)}. Para chegar lá em ${months(n)}, guarde ${per(n)} por mês, sem contar rendimentos.${paceText}`,
      facts: [{ label: 'Você tem', value: money(current) }, { label: 'Falta', value: money(missing) }, { label: 'Por mês', value: per(n) }], href: '/metas',
    };
  }
  return {
    text: `Faltam ${money(missing)} para ${money(target)}. Guardando ${per(24)} por mês você chega em 2 anos; com ${per(60)}, em 5 anos, sem contar rendimentos.${paceText}`,
    facts: [{ label: 'Você tem', value: money(current) }, { label: 'Em 1 ano', value: `${per(12)}/mês` }, { label: 'Em 3 anos', value: `${per(36)}/mês` }, { label: 'Em 5 anos', value: `${per(60)}/mês` }], href: '/metas',
  };
}

function subscriptions({ data, today }: Ctx): AssistantAnswer {
  const subs = findSubscriptions(data.transactions, today);
  if (!subs.length) return { text: 'Não encontrei assinaturas ativas nos seus lançamentos.', href: '/movimentacoes' };
  const total = subs.reduce((s, x) => s + x.monthly, 0);
  const { income } = monthlyAverages(data.transactions, today);
  return {
    text: `Você paga ${money(total)} por mês em ${plural(subs.length, 'assinatura', 'assinaturas')}, ou ${money(total * 12)} por ano${income > 0 ? `. Isso é ${formatPct(total / income, 1)} da sua renda` : ''}.`,
    facts: subs.slice(0, 8).map((s) => ({ label: s.merchant, value: money(s.monthly) })), href: '/movimentacoes',
  };
}

function realYield({ data, today }: Ctx): AssistantAnswer {
  if (!data.investments.length) return { text: 'Você ainda não registrou investimentos, então não há rendimento para calcular.', href: '/investimentos' };
  const p = portfolioSummary(data.investments, data.rates, today);
  const n = Math.max(1, p.benchmark.length - 1);
  const note = data.rates.illustrative ? ' O IPCA usado aqui é ilustrativo, não o dado oficial.' : '';
  return {
    text: `Seus investimentos renderam ${formatPct(p.returnYear)} em ${months(n)}. Descontando a inflação de ${formatPct(p.ipcaYear)}, o ganho real foi de ${formatPct(p.realReturnYear)}.${note}`,
    facts: [
      { label: 'Rentabilidade', value: formatPct(p.returnYear) }, { label: 'IPCA', value: formatPct(p.ipcaYear) }, { label: 'Ganho real', value: formatPct(p.realReturnYear) }, { label: 'CDI', value: formatPct(p.cdiYear) },
    ], href: '/investimentos',
  };
}

/** Quanto ainda cabe no mês depois do que já foi gasto, do que vai vencer e do reservado para metas. */
export function safeToSpend(data: FinanceData, today: DateISO) {
  const month = monthOf(today);
  const end = monthEnd(month);
  const { income: got, expense: spent } = totals(data.transactions, monthStart(month), today);
  const ahead = cashEvents(data, today, end, today).filter((e) => !e.done && e.type !== 'fatura'); // fatura paga compras já contadas
  const pick = (type: string[]) => ahead.filter((e) => type.includes(e.type)).reduce((s, e) => s + e.amount, 0);
  let income = got + pick(['receber']);
  const estimated = income === 0;
  if (estimated) income = monthlyAverages(data.transactions, today).income;

  let pending = pick(['pagar', 'parcela']);
  const seen = new Set<string>();
  for (const t of data.transactions) {
    if (monthOf(t.date) !== month) continue;
    seen.add(merchantKey(t));
    if (t.date > today) pending += expenseOf(t);
  }
  // Recorrentes no cartão ainda não cobradas neste mês; as de conta já estão na agenda.
  const onCard = new Set(data.transactions.filter((t) => t.cardId).map(merchantKey));
  for (const [key, amount] of recurringAmounts(data.transactions, today)) if (onCard.has(key) && !seen.has(key)) pending += amount;

  const goals = data.goals.reduce((s, g) => s + Math.min(g.monthlyContribution, Math.max(0, g.target - g.saved)), 0);
  const applied = data.transactions.reduce((s, t) => s + (inRange(t, monthStart(month), today) ? contributionOf(t) : 0), 0) + pick(['aplicacao']);
  const reserved = Math.max(goals, applied);
  const free = income - spent - pending - reserved;
  const days = diffDays(today, end) + 1;
  return { income, estimated, spent, pending, reserved, free, days, perDay: Math.max(0, Math.floor(free / days)) };
}

function canSpend({ raw, data, today }: Ctx): AssistantAnswer {
  const s = safeToSpend(data, today);
  if (s.income === 0) return { text: 'Preciso conhecer sua renda para calcular. Registre seu salário ou outras receitas do mês.', href: '/movimentacoes' };
  const facts = [
    { label: s.estimated ? 'Renda média' : 'Renda do mês', value: money(s.income) }, { label: 'Já gasto', value: money(s.spent) },
    { label: 'Ainda vai vencer', value: money(s.pending) }, { label: 'Metas e aportes', value: money(s.reserved) },
  ];
  const price = parseAmount(raw);
  if (price !== null) {
    return price <= s.free
      ? { text: `Cabe no mês: de ${money(s.free)} livres, sobrariam ${money(s.free - price)} sem mexer nas suas metas.`, facts, href: '/orcamento' }
      : { text: `Uma compra de ${money(price)} passa da folga deste mês, que é de ${money(Math.max(0, s.free))}. À vista, ela tiraria ${money(price - Math.max(0, s.free))} de metas ou reservas.`, facts, href: '/orcamento' };
  }
  return s.free > 0
    ? { text: `Você ainda pode gastar ${money(s.free)} neste mês sem comprometer suas metas. São ${money(s.perDay)} por dia ${s.days === 1 ? 'até o fim de hoje' : `nos próximos ${s.days} dias`}.`, facts, href: '/orcamento' }
    : { text: `Neste mês não há folga: gastos, contas a vencer e metas já passam da renda em ${money(-s.free)}. Novas compras sairiam do dinheiro das metas.`, facts, href: '/orcamento' };
}

function balance({ data, today }: Ctx): AssistantAnswer {
  const accounts = data.accounts.filter((a) => !a.archived);
  if (!accounts.length) return { text: 'Você ainda não cadastrou contas.', href: '/contas' };
  const b = accountBalances(data, today);
  return {
    text: `Você tem ${money(availableBalance(data, today))} disponíveis em ${plural(accounts.length, 'conta', 'contas')}.`,
    facts: accounts.map((a) => ({ label: a.name, value: money(b[a.id]) })).slice(0, 8), href: '/contas',
  };
}

function wealth({ data, today }: Ctx): AssistantAnswer {
  const b = netWorthBreakdown(data, today);
  if (!b.assets.length && !b.liabilities.length) return { text: 'Cadastre contas, investimentos, bens e dívidas para eu calcular seu patrimônio.', href: '/patrimonio' };
  const base = [...data.netWorthHistory].filter((s) => s.month < monthOf(today)).sort((x, y) => (x.month < y.month ? -1 : 1)).slice(-12)[0];
  const delta = base ? b.net - base.net : null;
  const history = data.netWorthHistory.filter((s) => s.month < monthOf(today)).slice(-11).map((s) => ({ label: formatMonth(s.month), value: s.net }));
  return {
    text: `Seu patrimônio líquido é de ${money(b.net)}.${delta !== null && base ? ` Desde ${formatMonth(base.month, 'longo')}, ${delta >= 0 ? 'cresceu' : 'caiu'} ${money(Math.abs(delta))}.` : ''}`,
    facts: [...b.assets, ...b.liabilities.map((l) => ({ label: l.label, value: -l.value }))].map((x) => ({ label: x.label, value: money(x.value) })),
    series: history.length ? [...history, { label: formatMonth(monthOf(today)), value: b.net }] : undefined, href: '/patrimonio',
  };
}

function debts({ data, today }: Ctx): AssistantAnswer {
  const cards = data.cards.map((c) => cardSummary(data, c, today)).filter((c) => c.used > 0);
  const total = netWorthAt(data, today).liabilities;
  if (total === 0) return { text: 'Você não tem dívidas registradas.', href: '/patrimonio' };
  const worst = data.debts.filter((d) => d.balance > 0).sort((a, b) => b.monthlyRate - a.monthlyRate)[0];
  return {
    text: `Você deve ${money(total)} ao todo, somando financiamentos, empréstimos e cartões, com as parcelas futuras.${worst ? ` A de juros mais altos é ${worst.name}, com ${formatPct(worst.monthlyRate, 2)} ao mês.` : ''}`,
    facts: [...data.debts.filter((d) => d.balance > 0).map((d) => ({ label: d.name, value: money(d.balance) })), ...cards.map((c) => ({ label: `Cartão ${c.card.name}`, value: money(c.used) }))].slice(0, 8), href: '/patrimonio',
  };
}

function cards({ data, today }: Ctx): AssistantAnswer {
  if (!data.cards.length) return { text: 'Você ainda não cadastrou cartões.', href: '/cartoes' };
  const list = data.cards.map((c) => cardSummary(data, c, today));
  const total = list.reduce((s, c) => s + Math.max(0, c.current.status === 'paga' ? 0 : c.current.total), 0);
  return {
    text: `As faturas atuais dos seus cartões somam ${money(total)}. Há ${money(list.reduce((s, c) => s + Math.max(0, c.available), 0))} de limite livre.`,
    facts: list.map((c) => ({ label: `${c.card.name}, vence ${formatDateAt(c.current.dueDate, 'curta', today).slice(0, 5)}`, value: money(c.current.total) })), href: '/cartoes',
  };
}

function goals({ data, today }: Ctx): AssistantAnswer {
  if (!data.goals.length) return { text: 'Você ainda não criou metas.', href: '/metas' };
  const list = data.goals.map((g) => goalProgress(g, today));
  const late = list.filter((g) => !g.onTrack);
  return {
    text: late.length
      ? `${plural(late.length, 'meta está abaixo do ritmo', 'metas estão abaixo do ritmo')}. Para "${late[0].goal.name}" chegar no prazo, aporte ${money(late[0].requiredMonthly)} por mês.`
      : `${list.length === 1 ? 'Sua meta está' : `Suas ${list.length} metas estão`} no ritmo certo.`,
    facts: list.map((g) => ({ label: g.goal.name, value: formatPct(g.pct, 0) })), href: '/metas',
  };
}

function investments({ data, today }: Ctx): AssistantAnswer {
  if (!data.investments.length) return { text: 'Você ainda não registrou investimentos.', href: '/investimentos' };
  const p = portfolioSummary(data.investments, data.rates, today);
  const n = Math.max(1, p.benchmark.length - 1);
  return {
    text: `Você tem ${money(p.current)} investidos. Em ${months(n)}, a carteira rendeu ${formatPct(p.returnYear)}, contra ${formatPct(p.cdiYear)} do CDI${data.rates.illustrative ? ' (taxa ilustrativa)' : ''}.`,
    facts: p.byClass.slice(0, 6).map((c) => ({ label: c.label, value: formatPct(c.share, 0) })),
    series: p.byClass.map((c) => ({ label: c.label, value: c.total })), href: '/investimentos',
  };
}

function saved({ raw, data, today }: Ctx): AssistantAnswer {
  const range = parseRange(raw, today);
  const { income, expense } = totals(data.transactions, range.from, range.to);
  if (income === 0) return { text: `Não há receitas ${range.label}, então não dá para calcular quanto você economizou.`, href: '/movimentacoes' };
  const net = income - expense;
  const list = monthRange(monthOf(range.from), monthOf(range.to));
  return {
    text: net >= 0 ? `Você economizou ${money(net)} ${range.label}, ${formatPct(savingsRate(income, expense)!, 0)} da sua renda.` : `Você gastou ${money(-net)} a mais do que recebeu ${range.label}.`,
    facts: [{ label: 'Receitas', value: money(income) }, { label: 'Despesas', value: money(expense) }],
    series: list.length > 1 && list.length <= 24 ? monthlyFlow(data.transactions, list, today).map((f) => ({ label: formatMonth(f.month), value: f.net })) : undefined,
    href: '/relatorio-mensal',
  };
}

function reserve({ data, today }: Ctx): AssistantAnswer {
  const { expense } = monthlyAverages(data.transactions, today);
  if (expense <= 0) return NO_DATA;
  const value = liquidReserve(data, today, today);
  const cover = value / expense;
  return {
    text: `Você tem ${money(value)} com resgate rápido, o que cobre ${formatDecimal(cover, 1)} meses de despesas. ${cover >= 6 ? 'Está acima dos 6 meses recomendados.' : `Para 6 meses, faltam ${money(expense * 6 - value)}.`}`,
    facts: [{ label: 'Despesa média', value: money(expense) }, { label: 'Ideal (6 meses)', value: money(expense * 6) }], href: '/simuladores',
  };
}

function budgets({ data, today }: Ctx): AssistantAnswer {
  const b = budgetSummary(data, monthOf(today), today);
  if (!b.lines.length) return { text: 'Você ainda não definiu um orçamento.', href: '/orcamento' };
  const over = b.lines.filter((l) => l.status === 'estourado');
  return {
    text: `Você usou ${money(b.spent)} de ${money(b.budget)} do orçamento deste mês${over.length ? `. Passou do limite em ${over.map((l) => l.category.name).join(', ')}` : ' e nenhuma categoria estourou'}. A projeção para o fim do mês é de ${money(b.projected)}.`,
    facts: b.lines.map((l) => ({ label: l.category.name, value: formatPct(l.usedPct, 0) })), href: '/orcamento',
  };
}

function health({ data, today }: Ctx): AssistantAnswer {
  const h = healthScore(data, today);
  const valid = h.criteria.filter((c) => !c.noData);
  if (!h.history.length) return NO_DATA;
  const weak = [...valid].sort((a, b) => a.score - b.score)[0];
  return {
    text: `Seu Índice de Saúde Financeira é ${h.score} de 100 (${h.label.toLowerCase()}).${weak && weak.score < 100 ? ` O ponto com mais espaço para melhorar é ${weak.label.toLowerCase()}: ${weak.hint}` : ''}`,
    facts: valid.map((c) => ({ label: c.label, value: String(c.score) })), href: '/saude',
  };
}

/** Da intenção mais específica para a mais genérica: a primeira que casar responde. */
const INTENTS: [RegExp, (c: Ctx) => AssistantAnswer][] = [
  [/\b(rend\w*|ganho|retorno|lucro)\b.*\b(real|inflacao|ipca)\b|\b(inflacao|ipca)\b.*\b(rend\w*|ganh\w*|investiment\w*)\b/, realYield],
  [/\bposso (gastar|comprar|usar)\b|\bsobra\w*\b.*\b(gastar|mes)\b|\bquanto (sobra|resta)\b|\blivre para gastar\b/, canSpend],
  [/\b(alcancar|atingir|chegar|juntar|acumular|economizar|guardar|poupar)\b.*(\b\d|\bmil\b|\bmilhao\b|\bmilhoes\b)|\bpreciso (economizar|guardar|poupar|juntar)\b/, reach],
  [/\bassinaturas?\b|\bstreaming\b|\bmensalidades?\b/, subscriptions],
  [/\b(aument\w*|subi\w*|cresc\w*|diminui\w*|cai\w*|reduzi\w*|compar\w*|varia\w*)\b.*\b(despesas?|gastos?|gastei|receitas?|renda|mes)\b|\b(despesas?|gastos?|gastei|receitas?|renda)\b.*\b(aument\w*|subi\w*|cresc\w*|diminui\w*|cai\w*|compar\w*|em relacao)\b|\bgast\w+ mais\b.*\bque\b.*\bmes passado\b/, comparison],
  [/\bcategoria\b.*\b(mais|maior|compromete|pesa)\b|\b(maior|maiores|mais) (gasto|gastos|despesa|despesas)\b|\bonde\b.*\bgast\w*\b|\bcom o que\b.*\bgast\w*\b|\bcompromete\b.*\brenda\b/, topCategory],
  [/\breserva\b/, reserve],
  [/\b(saude financeira|indice|score|pontuacao)\b/, health],
  [/\bmetas?\b|\bobjetivos?\b/, goals],
  [/\borcamento\b/, budgets],
  [/\b(quanto|qual)\b.*\b(economizei|poupei|guardei|economia|taxa de poupanca)\b|\btaxa de poupanca\b/, saved],
  [/\bgast\w*\b|\bdespesas?\b|\bpaguei\b/, spending],
  [/\b(recebi|ganhei|receitas?|renda|salario|entrou)\b/, received],
  [/\bdividas?\b|\bdevo\b|\bdevendo\b|\bfinanciamentos?\b|\bemprestimos?\b/, debts],
  [/\bfaturas?\b|\bcart(ao|oes)\b|\blimite\b/, cards],
  [/\bpatrimonio\b|\bquanto (eu )?(valho|tenho ao todo|tenho no total)\b|\briqueza\b/, wealth],
  [/\binvest\w*\b|\bcarteira\b|\brend\w*\b|\brentabilidade\b|\bcdi\b/, investments],
  [/\bsaldo\b|\bquanto (eu )?tenho\b|\bdisponivel\b|\bdinheiro em conta\b|\bcontas?\b/, balance],
];

export function answerLocally(question: string, data: FinanceData, today: DateISO): AssistantAnswer {
  const q = normalizeText(question);
  if (!q) return { text: 'Escreva uma pergunta sobre suas finanças.' };
  if (/^(oi|ola|bom dia|boa tarde|boa noite|ajuda|o que voce (faz|sabe)|help)\b/.test(q) && q.split(' ').length <= 6) {
    return { text: `Olá${data.profile.name ? `, ${data.profile.name.split(' ')[0]}` : ''}! Respondo com base nos seus dados, sem enviá-los a ninguém. Você pode perguntar, por exemplo:\n• ${ASSISTANT_SUGGESTIONS.slice(0, 4).join('\n• ')}` };
  }
  if (/^(obrigad[oa]|valeu)\b/.test(q)) return { text: 'Por nada! Se precisar, é só perguntar.' };
  const intent = INTENTS.find(([re]) => re.test(q));
  if (intent) return intent[1]({ q, raw: question, data, today });
  // "E com uber?" ou só "Alimentação": trata como pergunta de gasto quando reconhece o assunto.
  if (findMerchant(q, data.transactions) || findCategory(q, 'despesa')) return spending({ q, raw: question, data, today });
  return { text: `Não entendi essa pergunta. Posso responder, por exemplo:\n• ${ASSISTANT_SUGGESTIONS.slice(0, 5).join('\n• ')}` };
}

export const localAssistant: AssistantProvider = { answer: async (question, data, today) => answerLocally(question, data, today) };
