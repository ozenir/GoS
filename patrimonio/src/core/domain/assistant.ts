import type { AssistantAnswer, Cents, DateISO, FinanceData, MonthISO, Transaction } from '../types';
import { smartAlerts } from './alerts';
import { budgetSummary, recurringAmounts } from './budget';
import { cashEvents } from './calendar';
import { cardSummary, commitments } from './cards';
import { allCategories, categoryById, institutionById, isCustomId } from './categories';
import { merchantKey } from './categorize';
import {
  addDays, addMonths, addMonthsToMonth, dayOf, diffDays, isDateISO, makeDate, monthEnd, monthOf, monthRange, monthStart, MONTHS_LONG,
} from './dates';
import { formatDateAt, formatMonth } from './format';
import { goalProgress, liveGoal } from './goals';
import { calculate, incomeTax, span, yearRate } from './guide/calc';
import { closest, correct, expand, isForeign, type Match, search, topicById } from './guide/match';
import { NUM, parseAmount, parseRange, toNumber } from './guide/parse';
import { healthScore, liquidReserve } from './health';
import { findSubscriptions } from './insights';
import {
  accountBalances, availableBalance, categoryTotals, contributionOf, expenseOf, fullMonthsWithData, incomeOf, inRange, monthlyAverages, monthlyFlow, savingsRate, totals,
} from './ledger';
import { formatDecimal, formatMoney, formatPct } from './money';
import { netWorthAt, netWorthBreakdown } from './networth';
import { freshTreasury, investOptions } from './plan/invest';
import { portfolioSummary } from './portfolio';
import { liveInvestments } from './yield';
import { ipcaYear } from './rates';
import { containsWords, normalizeText } from './text';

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

const SYNONYMS: Record<string, string[]> = {
  moradia: ['moradia', 'casa', 'habitacao', 'aluguel'],
  contas: ['contas da casa', 'contas de casa', 'luz', 'agua', 'energia', 'internet', 'gas'],
  financiamentos: ['financiamentos', 'financiamento'],
  emprestimos: ['emprestimos', 'emprestimo'],
  mercado: ['mercado', 'mercados', 'supermercado', 'supermercados', 'feira', 'compras do mes'],
  alimentacao: ['alimentacao', 'comida', 'restaurante', 'restaurantes', 'delivery', 'comer'],
  transporte: ['transporte', 'transportes', 'locomocao', 'carro', 'combustivel', 'gasolina'],
  saude: ['saude', 'medico', 'medicos', 'dentista', 'consultas'],
  farmacia: ['farmacia', 'farmacias', 'remedio', 'remedios'],
  academia: ['academia', 'esporte', 'esportes'],
  beleza: ['beleza', 'salao', 'barbeiro', 'cabeleireiro'],
  pet: ['pet', 'pets', 'cachorro', 'gato', 'veterinario'],
  filhos: ['filhos', 'filho', 'filha', 'criancas'],
  educacao: ['educacao', 'estudo', 'estudos', 'escola', 'curso', 'cursos'],
  compras: ['compras', 'compras online'],
  roupas: ['roupas', 'roupa', 'calcados', 'sapatos'],
  lazer: ['lazer', 'diversao', 'entretenimento'],
  viagem: ['viagem', 'viagens'],
  presentes: ['presentes', 'presente', 'doacoes'],
  seguros: ['seguros', 'seguro'],
  impostos: ['impostos', 'imposto', 'taxas'],
  assinaturas: ['assinaturas', 'assinatura', 'streaming'],
  outros: ['outros'],
  salario: ['salario'], servicos: ['servicos prestados', 'freelance', 'freelas', 'freela'], alugueis: ['alugueis'], rendimentos: ['rendimentos'], extras: ['receitas extras'],
  aposentadoria: ['aposentadoria', 'beneficios'], vendas: ['vendas', 'venda'], reembolsos: ['reembolsos', 'reembolso'],
};

function findCategory(q: string, kind: 'despesa' | 'receita') {
  let best: { id: string; size: number } | null = null;
  for (const c of allCategories(kind)) {
    for (const term of isCustomId(c.id) ? [normalizeText(c.name)] : SYNONYMS[c.id] ?? []) if (containsWords(q, term) && term.length > (best?.size ?? 0)) best = { id: c.id, size: term.length };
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
const months = (n: number) => (n < 24 ? plural(n, 'mês', 'meses') : span(n));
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
    const fixed = correct(q);
    if (fixed !== q && findCategory(fixed, 'despesa')) return spending({ q: fixed, raw, data, today });
    const names = new Map(data.transactions.filter((t) => t.type === 'despesa').map((t) => [merchantKey(t), t.merchant || t.description]));
    const near = closest(asked, names.keys());
    return {
      text: `Não encontrei gastos com "${asked}" nos seus lançamentos. Tente o nome de uma categoria, como Alimentação, ou de um estabelecimento que apareça no extrato.`,
      href: '/movimentacoes', suggestions: near ? [`Quanto gastei com ${names.get(near)}?`, 'Como encontro um gasto antigo?'] : ['Quanto gastei neste mês?', 'Como encontro um gasto antigo?'],
    };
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

/** "Quanto está a Selic", "CDI hoje": pede o número do dia, não a explicação nem o rendimento de algo. */
const RATES_NOW = /\b(quanto|qual|valor|taxa|hoje|atual|agora)\b(?!.*\b(app|rend\w*|ganh\w*|investiment\w*|carteira|diferenca|melhor|tesouro|cdb|lc[ia]|poupanca|significa)\b).*\b(selic|cdi|ipca|inflacao)\b|\b(selic|cdi|ipca|inflacao)\b.*\b(ta|esta|hoje|atual|agora|quanto)\b(?!.*\b(rend\w*|cert[ao]s?|errad[ao]s?)\b)/;
const ratesSource = (data: FinanceData, today: DateISO) => `CDI do Banco Central até ${formatDateAt(data.rates.asOf, 'curta', today)} e IPCA do IBGE até ${formatMonth(data.rates.ipcaUntil, 'longo')}.`;

function ratesNow({ q, data, today }: Ctx): AssistantAnswer {
  const r = data.rates;
  const list = [{ re: /\bselic\b/, label: 'Selic', value: r.selic }, { re: /\bcdi\b/, label: 'CDI', value: r.cdiYear }, { re: /\bipca|inflacao\b/, label: 'IPCA em 12 meses', value: ipcaYear(r) }];
  const main = list.find((x) => x.re.test(q)) ?? list[0];
  const text = main.label.startsWith('IPCA')
    ? `O IPCA, a inflação oficial, somou **${formatPct(main.value, 2)} em 12 meses** até ${formatMonth(r.ipcaUntil, 'longo')}. Só nesse mês foi ${formatPct(r.monthly.find((m) => m.month === r.ipcaUntil)?.ipca ?? 0, 2)}.`
    : `${main.label === 'CDI' ? 'O CDI' : 'A Selic'} está em **${formatPct(main.value, 2)} ao ano**, no dado mais recente do Banco Central que o app tem.`;
  return { text, general: true, facts: list.map((x) => ({ label: x.label, value: formatPct(x.value, 2) })), note: ratesSource(data, today), href: '/investimentos' };
}

const NO_RETURN = 'Ainda não dá para calcular o rendimento: informe a taxa de cada investimento ou atualize o valor dele.';

function realYield({ data, today }: Ctx): AssistantAnswer {
  if (!data.investments.length) return { text: 'Você ainda não registrou investimentos, então não há rendimento para calcular.', href: '/investimentos' };
  const p = portfolioSummary(data.investments, data.rates, today);
  if (!p.since) return { text: NO_RETURN, href: '/investimentos' };
  return {
    text: `Seus investimentos renderam ${formatPct(p.returnYear)} ${p.span}. Descontando a inflação de ${formatPct(p.ipcaYear)}, o ganho real foi de ${formatPct(p.realReturnYear)}.`,
    facts: [
      { label: 'Rentabilidade', value: formatPct(p.returnYear) }, { label: 'IPCA', value: formatPct(p.ipcaYear) }, { label: 'Ganho real', value: formatPct(p.realReturnYear) }, { label: 'CDI', value: formatPct(p.cdiYear) },
    ], note: ratesSource(data, today), href: '/investimentos',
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

  const goals = data.goals.map((g) => liveGoal(g, today, data).goal).reduce((s, g) => s + Math.min(g.monthlyContribution, Math.max(0, g.target - g.saved)), 0);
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

function goals({ q, data, today }: Ctx): AssistantAnswer {
  if (!data.goals.length) return { text: 'Você ainda não criou metas.', href: '/metas', suggestions: ['Como crio uma meta?'] };
  const list = data.goals.map((g) => goalProgress(g, today, data));
  const named = list.find((g) => normalizeText(g.goal.name).split(' ').some((w) => w.length > 3 && w !== 'meta' && containsWords(q, w)));
  if (named) {
    const missing = Math.max(0, named.goal.target - named.goal.saved);
    return {
      text: missing === 0 ? `A meta "${named.goal.name}" já foi alcançada.`
        : `Faltam ${money(missing)} para "${named.goal.name}", a preços de hoje. ${named.onTrack ? 'O ritmo atual chega no prazo.' : `Para chegar no prazo, aporte ${money(named.requiredMonthly)} por mês.`}`,
      facts: [{ label: 'Guardado', value: money(named.goal.saved) }, { label: 'Concluído', value: formatPct(named.pct, 0) }, { label: 'Seu aporte', value: `${money(named.goal.monthlyContribution)}/mês` }], href: `/metas/${named.goal.id}`,
    };
  }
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
  return {
    text: `Você tem ${money(p.current)} investidos. ${p.since ? `A carteira rendeu ${formatPct(p.returnYear)} ${p.span}, contra ${formatPct(p.cdiYear)} do CDI.` : NO_RETURN}`,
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

function averages({ data, today }: Ctx): AssistantAnswer {
  const past = fullMonthsWithData(data.transactions, today, 6);
  if (!past.length) return NO_DATA;
  const { income, expense } = monthlyAverages(data.transactions, today);
  return {
    text: `Você gasta em média ${money(expense)} por mês, considerando ${past.length === 1 ? 'o último mês completo' : `os últimos ${past.length} meses completos`}. São ${money(Math.round(expense / 30))} por dia.`,
    facts: [{ label: 'Receita média', value: money(income) }, { label: 'Despesa média', value: money(expense) }, { label: 'Sobra média', value: money(income - expense) }],
    series: monthlyFlow(data.transactions, past, today).map((f) => ({ label: formatMonth(f.month), value: f.expense })), href: '/relatorio-mensal',
  };
}

function biggest({ raw, data, today }: Ctx): AssistantAnswer {
  const range = parseRange(raw, today);
  const list = data.transactions.filter((t) => inRange(t, range.from, range.to) && expenseOf(t) > 0).sort((a, b) => expenseOf(b) - expenseOf(a)).slice(0, 5);
  if (!list.length) return { text: `Não há gastos ${range.label}.`, href: '/movimentacoes' };
  return {
    text: `Seu maior gasto ${range.label} foi ${list[0].merchant || list[0].description}, de ${money(expenseOf(list[0]))}, em ${formatDateAt(list[0].date, 'curta', today).slice(0, 5)}.`,
    facts: list.map((t) => ({ label: `${t.merchant || t.description}, ${formatDateAt(t.date, 'curta', today).slice(0, 5)}`, value: money(expenseOf(t)) })), href: '/movimentacoes',
  };
}

function upcoming({ data, today }: Ctx): AssistantAnswer {
  const list = cashEvents(data, today, addDays(today, 14), today).filter((e) => !e.done && e.type !== 'receber' && e.amount > 0);
  if (!list.length) return { text: 'Nada a pagar nos próximos 14 dias, pelo que está cadastrado.', href: '/calendario', suggestions: ['Como cadastro uma conta a pagar?'] };
  return {
    text: `Você tem ${money(list.reduce((s, e) => s + e.amount, 0))} a pagar nos próximos 14 dias, em ${plural(list.length, 'compromisso', 'compromissos')}. O primeiro é ${list[0].title}, ${list[0].date === today ? 'hoje' : `em ${formatDateAt(list[0].date, 'curta', today).slice(0, 5)}`}.`,
    facts: list.slice(0, 8).map((e) => ({ label: `${e.title}, ${formatDateAt(e.date, 'curta', today).slice(0, 5)}`, value: money(e.amount) })), href: '/calendario',
  };
}

function installments({ data, today }: Ctx): AssistantAnswer {
  const list = commitments(data, 6, today).filter((m) => m.total > 0);
  if (!list.length) return { text: 'Você não tem parcelas de cartão nos próximos meses.', href: '/cartoes' };
  const peak = [...list].sort((a, b) => (b.incomePct ?? 0) - (a.incomePct ?? 0))[0];
  return {
    text: `Você já assumiu ${money(list.reduce((s, m) => s + m.total, 0))} em parcelas nos próximos meses.${peak.incomePct ? ` No mês mais pesado, ${formatMonth(peak.month, 'longo')}, elas levam ${formatPct(peak.incomePct, 0)} da sua renda.` : ''}`,
    series: list.map((m) => ({ label: formatMonth(m.month), value: m.total })), href: '/cartoes',
  };
}

function attention({ data, today }: Ctx): AssistantAnswer {
  const list = smartAlerts(data, today).filter((a) => a.severity !== 'info');
  if (!list.length) return { text: 'Está tudo em ordem: nenhum aviso pede sua atenção agora.', href: '/alertas' };
  return { text: `${list.length === 1 ? 'Um aviso pede' : `${list.length} avisos pedem`} sua atenção. Comece por este: **${list[0].title}**. ${list[0].body}`, steps: list.length > 1 ? list.slice(1, 5).map((a) => `${a.title}. ${a.body}`) : undefined, href: '/alertas' };
}

function ranking({ data }: Ctx): AssistantAnswer {
  const list = data.investments.filter((i) => i.invested > 0).map((i) => ({ i, pct: i.currentValue / i.invested - 1 })).sort((a, b) => b.pct - a.pct);
  if (!list.length) return { text: 'Você ainda não registrou investimentos.', href: '/investimentos', suggestions: ['Como cadastro um investimento?'] };
  const last = list[list.length - 1];
  return {
    text: `O que mais rendeu foi ${list[0].i.name}: ${formatPct(list[0].pct)} sobre o que você aplicou.${list.length > 1 ? ` O que menos rendeu foi ${last.i.name}, com ${formatPct(last.pct)}.` : ''}`,
    facts: list.slice(0, 8).map((x) => ({ label: x.i.name, value: formatPct(x.pct) })), note: 'Os ativos têm datas de início diferentes, então um percentual maior nem sempre é uma taxa melhor.', href: '/investimentos',
  };
}

/** Onde vale economizar, olhando para os três últimos meses completos. */
function whereToSave({ data, today }: Ctx): AssistantAnswer {
  const past = fullMonthsWithData(data.transactions, today, 3);
  if (!past.length) return NO_DATA;
  const spent = categoryTotals(data.transactions, monthStart(past[0]), monthEnd(past[past.length - 1])).map((c) => ({ name: c.category.name, id: c.category.id, month: Math.round(c.total / past.length) }));
  const steps: string[] = [];
  const over = budgetSummary(data, monthOf(today), today).lines.filter((l) => l.status === 'estourado')[0];
  if (over) steps.push(`**${over.category.name}** já passou do orçamento em ${money(over.spent - over.budget)} neste mês.`);
  const flexible = spent.filter((c) => ['mercado', 'alimentacao', 'lazer', 'transporte', 'compras', 'roupas', 'viagem', 'beleza', 'outros'].includes(c.id))[0];
  if (flexible) steps.push(`**${flexible.name}** leva ${money(flexible.month)} por mês. Reduzir 10% guarda ${money(Math.round(flexible.month * 1.2))} em um ano.`);
  const subs = findSubscriptions(data.transactions, today);
  if (subs.length) steps.push(`**Assinaturas** somam ${money(subs.reduce((s, x) => s + x.monthly, 0) * 12)} por ano, em ${plural(subs.length, 'serviço', 'serviços')}. Há alguma sem uso?`);
  const debt = worstDebt(data);
  if (debt) steps.push(`**${debt.name}** cobra ${formatPct(debt.monthlyRate, 2)} ao mês. Adiantar parcelas corta esses juros.`);
  if (!steps.length) return NO_DATA;
  return { text: 'Olhei seus últimos meses. Eu começaria por aqui:', steps, href: '/orcamento' };
}

// ───────────── A dúvida geral, no caso da pessoa ─────────────

const worstDebt = (data: FinanceData) => data.debts.filter((d) => d.balance > 0).sort((a, b) => b.monthlyRate - a.monthlyRate)[0];

function coverage(data: FinanceData, today: DateISO): string | undefined {
  const { expense } = monthlyAverages(data.transactions, today);
  if (expense <= 0) return undefined;
  const value = liquidReserve(data, today, today);
  return `Você tem ${money(value)} com resgate rápido, ${formatDecimal(value / expense, 1)} meses das suas despesas.${value < expense * 3 ? ' Eu completaria ao menos três antes de correr riscos.' : ''}`;
}

function debtOwn(data: FinanceData, today: DateISO): string | undefined {
  const d = worstDebt(data);
  if (!d) return undefined;
  const cdi = Math.pow(1 + yearRate(data, 'cdi'), 1 / 12) - 1;
  return `Sua dívida mais cara é ${d.name}, com ${formatPct(d.monthlyRate, 2)} ao mês. ${d.monthlyRate > cdi * (1 - incomeTax(24)) ? 'Isso é mais do que a renda fixa costuma render sem o imposto, então adiantar compensa.' : 'Isso é menos do que a renda fixa costuma render, então não há pressa em adiantar.'}`;
}

function saving(data: FinanceData, today: DateISO): string | undefined {
  const { income, expense } = monthlyAverages(data.transactions, today);
  return income > 0 ? `Nos últimos meses você guardou em média ${formatPct((income - expense) / income, 0)} da renda.` : undefined;
}

const OWN: Record<string, (data: FinanceData, today: DateISO) => string | undefined> = {
  reserva: coverage, 'onde-reserva': coverage, 'comecar-investir': coverage, 'melhor-investimento': coverage, perfil: coverage,
  'quitar-ou-investir': debtOwn, avalanche: debtOwn, 'sair-dividas': debtOwn, antecipar: debtOwn,
  'taxa-poupanca': saving, 'regra-50-30-20': saving, 'comecar-economizar': saving,
  'cancelar-assinatura': (data, today) => {
    const subs = findSubscriptions(data.transactions, today);
    return subs.length ? `Você paga ${money(subs.reduce((s, x) => s + x.monthly, 0))} por mês em ${plural(subs.length, 'assinatura', 'assinaturas')}: ${subs.slice(0, 4).map((s) => s.merchant).join(', ')}${subs.length > 4 ? ' e outras' : ''}.` : undefined;
  },
  cdi: (data, today) => {
    if (!data.investments.length) return undefined;
    const p = portfolioSummary(data.investments, data.rates, today);
    return p.since === null ? undefined : `Sua carteira rendeu ${formatPct(p.returnYear)} ${p.span}, contra ${formatPct(p.cdiYear)} do CDI.`;
  },
  diversificar: (data, today) => {
    const top = data.investments.length ? portfolioSummary(data.investments, data.rates, today).byClass[0] : undefined;
    return top ? `Sua maior fatia é ${top.label}, com ${formatPct(top.share, 0)} do que você investe.` : undefined;
  },
  fgc: (data, today) => {
    const by = new Map<string, Cents>();
    const add = (id: string, v: Cents) => { if (id !== 'outra' && v > 0) by.set(id, (by.get(id) ?? 0) + v); };
    const b = accountBalances(data, today);
    for (const a of data.accounts) if (!a.archived && a.kind !== 'dinheiro') add(a.institutionId, b[a.id]);
    for (const i of data.investments) if (['cdb', 'lci_lca', 'poupanca'].includes(i.assetClass)) add(i.institutionId, i.currentValue);
    const top = [...by].sort((x, y) => y[1] - x[1])[0];
    return top ? `Seu maior valor coberto em um só lugar é ${money(top[1])}, no ${institutionById(top[0]).name}. ${top[1] > 25_000_000 ? 'Passa do limite: vale dividir.' : 'Está dentro do limite.'}` : undefined;
  },
  independencia: (data, today) => {
    const { expense } = monthlyAverages(data.transactions, today);
    return expense > 0 ? `Com suas despesas médias de ${money(expense)}, o alvo seria ${money(expense * 300)}.` : undefined;
  },
  'usar-cartao': (data, today) => {
    const next = commitments(data, 1, today)[0];
    return next?.incomePct ? `No próximo mês, suas parcelas já levam ${formatPct(next.incomePct, 0)} da renda.` : undefined;
  },
};

const IN_YEARS = 3;
/** As taxas consultadas na internet, já sem imposto, para um dinheiro que só será usado em três anos. */
function bestToday(data: FinanceData, today: DateISO): Pick<AssistantAnswer, 'facts' | 'note'> {
  const options = investOptions({ kind: 'outro', saved: 100_000, monthly: 0, months: IN_YEARS * 12 }, today, data);
  const treasury = freshTreasury(data.rates, today);
  return {
    facts: options.map((o) => ({ label: `${o.name}${o.place.rateLabel ? `, ${o.place.rateLabel}` : ''}`, value: `${formatPct(o.net)} ao ano` })),
    note: `Rendimento já sem imposto para ${IN_YEARS} anos, com as taxas do Banco Central de ${formatDateAt(data.rates.asOf, 'curta', today)}${treasury ? ` e do Tesouro Direto de ${formatDateAt(treasury.asOf, 'curta', today)}` : ''}. CDB, LCI e LCA usam uma taxa comum: compare com a do seu banco. Não é recomendação de investimento.`,
  };
}

function explain(id: string, data: FinanceData, today: DateISO): AssistantAnswer {
  const t = topicById(id)!;
  return {
    text: t.text, steps: t.steps, general: true, href: t.href, own: OWN[id]?.(data, today),
    note: t.law ? 'Regras de dezembro de 2026. Elas mudam: confirme antes de decidir.' : undefined,
    suggestions: (t.see ?? []).map((x) => topicById(x)!.q).slice(0, 3),
    ...(id === 'melhor-investimento' ? bestToday(data, today) : {}),
  };
}

// ───────────── Decisão ─────────────

type Respond = (c: Ctx) => AssistantAnswer;
/** Da intenção mais específica para a mais genérica: a primeira que casar responde. O terceiro item são as perguntas seguintes. */
const INTENTS: [RegExp, Respond, string[]][] = [
  [RATES_NOW, ratesNow, ['O que é a taxa Selic?', 'O que é CDI?', 'O que é inflação e como me protejo dela?']],
  [/\b(rend\w*|ganho|retorno|lucro)\b.*\b(real|inflacao|ipca)\b|\b(inflacao|ipca)\b.*\b(rend\w*|ganh\w*|investiment\w*)\b/, realYield, ['O que significa "acima da inflação" nos investimentos?', 'Qual investimento meu rendeu mais?']],
  [/\bposso (gastar|comprar|usar)\b|\bsobra\w*\b.*\b(gastar|mes)\b|\bquanto (ainda )?(sobra|resta|da para gastar)\b|\blivre para gastar\b/, canSpend, ['O que vence nos próximos dias?', 'Como está meu orçamento?']],
  [/\b(alcancar|atingir|chegar|juntar|acumular|economizar|guardar|poupar|ter)\b.*(\b\d|\bmil\b|\bmilhao\b|\bmilhoes\b)|\bpreciso (economizar|guardar|poupar|juntar)\b/, reach, ['Como começo a economizar dinheiro?', 'Quanto rende guardar R$ 500 por mês em 10 anos?']],
  [/\bonde\b.*\b(economizar|cortar|reduzir|exager\w*)\b|\b(analis\w*|dicas?)\b.*\b(gastos?|financas|despesas)\b|\bo que\b.*\b(cortar|reduzir)\b|\bcomo reduz\w* meus?\b/, whereToSave, ['Quais gastos cortar primeiro?', 'Como crio um orçamento?']],
  [/\bparcelas?\b.*\b(proximos?|futur\w*|meses|total|minhas|tenho)\b|\b(minhas|total de|tenho de|quantas) parcelas\b/, installments, ['Por que a compra parcelada ocupa todo o limite?', 'É melhor pagar à vista ou parcelar?']],
  [/\bassinaturas?\b|\bstreaming\b|\bmensalidades?\b/, subscriptions, ['Vale a pena cancelar assinaturas?', 'Onde posso economizar?']],
  [/\b(venc\w*)\b.*\b(dias|semana|mes|hoje|amanha|agora)\b|\b(contas?|boletos?|coisas?)\b.*\b(vencer|pagar|semana|vencendo)\b|\btenho (que|para|a) pagar\b|\bproximos (vencimentos|pagamentos)\b/, upcoming, ['Como cadastro uma conta a pagar?', 'Como o app prevê meu saldo?']],
  [/\b(alertas?|avisos?|atencao|problemas?)\b.*\b(agora|tenho|minhas?|meus?|hoje)\b|\b(tenho|minhas?|meus?|minha)\b.*\b(alertas?|avisos?|atencao)\b/, attention, ['Como está minha saúde financeira?', 'Como funcionam os alertas?']],
  [/\bem media\b|\bmedia\b.*\b(mes|mensal|gast\w*|despesas?)\b|\bgast\w* medi[oa]\b|\bcusto de vida\b/, averages, ['Onde posso economizar?', 'Qual categoria mais compromete minha renda?']],
  [/\b(maior|maiores|mais car\w*|mais alt\w*)\b.*\bcompras?\b|\bcompras?\b.*\b(maior|maiores|mais car\w*)\b|\bgasto mais (alto|caro)\b/, biggest, ['Quanto gastei neste mês?', 'Como encontro um gasto antigo?']],
  [/\b(aument\w*|subi\w*|cresc\w*|diminui\w*|cai\w*|reduzi\w*|compar\w*|varia\w*)\b.*\b(despesas?|gastos?|gastei|receitas?|renda|mes)\b|\b(despesas?|gastos?|gastei|receitas?|renda)\b.*\b(aument\w*|subi\w*|cresc\w*|diminui\w*|cai\w*|compar\w*|em relacao)\b|\bgast\w+ mais\b.*\bque\b.*\bmes passado\b/, comparison, ['Qual categoria mais compromete minha renda?', 'Onde posso economizar?']],
  [/\bcategoria\b.*\b(mais|maior|compromete|pesa)\b|\b(maior|maiores|mais) (gasto|gastos|despesa|despesas)\b|\bonde\b.*\bgast\w*\b|\bcom (o )?que\b.*\bgast\w*\b|\bcompromete\b.*\brenda\b|\bpara onde (vai|foi|esta indo)\b/, topCategory, ['Onde posso economizar?', 'Quais foram minhas maiores compras?']],
  [/\bquanto (me |ainda )?falta\w*\b(?!.*\b(pagar|parcelas?|faturas?|financiamento|dividas?)\b)/, goals, ['Minha meta está atrasada. O que faço?', 'Como a inflação entra nas minhas metas?']],
  [/\breserva\b/, reserve, ['Onde deixo a reserva de emergência?', 'O que é reserva de emergência e quanto preciso?']],
  [/\b(saude financeira|indice|score|pontuacao|nota)\b|\b(estou|to) bem financeiramente\b|\bcomo (estao|anda|andam|vao) minhas financas\b/, health, ['Como é calculada a nota de saúde financeira?', 'Onde posso economizar?']],
  [/\bmetas?\b|\bobjetivos?\b/, goals, ['Minha meta está atrasada. O que faço?', 'Como registro o dinheiro que guardei para uma meta?']],
  [/\borcamento\b/, budgets, ['O que é a projeção do orçamento?', 'Onde posso economizar?']],
  [/\b(quanto|qual)\b.*\b(economizei|poupei|guardei|economia|taxa de poupanca|sobrou)\b|\btaxa de poupanca\b|\bgast\w* mais (do )?que (eu )?(ganh|receb)\w*\b|\b(no|esta no|estou no) (vermelho|azul)\b/, saved, ['O que é taxa de poupança?', 'Onde posso economizar?']],
  [/\b(melhor|pior|qual|quais)\b.*\b(meu|meus|investimentos?|ativos?)\b.*\brend\w*\b|\b(meu|meus)\b.*\b(melhor|pior)\b.*\binvestimentos?\b|\binvestimentos?\b.*\b(mais|menos) rend\w*\b/, ranking, ['Como estão meus investimentos?', 'O que é diversificar investimentos?']],
  [/\bgast\w*\b|\bdespesas?\b|\bpaguei\b/, spending, ['Quanto minha despesa aumentou em relação ao mês passado?', 'Quais foram minhas maiores compras?']],
  [/\b(recebi|ganhei|receitas?|renda|salario|entrou)\b/, received, ['Quanto economizei neste ano?', 'O que é a regra 50-30-20?']],
  [/\bdividas?\b|\bdevo\b|\bdevendo\b|\bfinanciamentos?\b|\bemprestimos?\b/, debts, ['Qual dívida devo pagar primeiro?', 'É melhor quitar dívidas ou investir?']],
  [/\bfaturas?\b|\bcart(ao|oes)\b|\blimite\b/, cards, ['Quanto tenho de parcelas nos próximos meses?', 'Qual o melhor dia para comprar no cartão?']],
  [/\bpatrimonio\b|\bquanto (eu )?(valho|tenho ao todo|tenho no total)\b|\briqueza\b/, wealth, ['Como estão meus investimentos?', 'O que é patrimônio líquido?']],
  [/\binvest\w*\b|\bcarteira\b|\brend\w*\b|\brentabilidade\b|\bcdi\b/, investments, ['Qual investimento meu rendeu mais?', 'O que é diversificar investimentos?']],
  [/\bsaldo\b|\bquanto\b.*\btenho\b|\bdisponivel\b|\bdinheiro em conta\b|\bcontas?\b/, balance, ['O que vence nos próximos dias?', 'O saldo está diferente do banco. Como corrijo?']],
];

const VAGUE = new Set<Respond>([balance, investments, cards, debts, received]);

/** Pede explicação ou passo a passo, e não um número: "como cadastro", "o que é", "vale a pena". */
const ASKS_HOW = new RegExp([
  '\\bcomo\\b(?! (?:esta|estao|estou|anda|andam|vai|vao|foi|foram|ficou|ficaram)\\b)', '\\bo que (?:e|sao|significa|quer dizer|mostra|acontece|fazer|faco)\\b', '\\bpara que serve\\b', '\\bsignifica\\b',
  '\\bdiferenca\\b', '\\bvale a pena\\b', '\\bcompensa\\b', '\\bpor que\\b', '\\bmelhor\\b(?!.*\\bmeus?\\b)', '\\bposso\\b(?! (?:gastar|comprar|usar)\\b)', '\\b(?:da para|tem como|e possivel|consigo|quero|queria|gostaria|ensina\\w*|ajuda)\\b',
  '\\bonde (?:clico|aperto|registro|adiciono|fica|vejo|encontro|deixo|guardo|coloco|invisto|investir|aplico|aplicar|altero|mudo|acho|esta)\\b', '\\bpreciso\\b(?!.*\\d)', '\\bdev(?:o|eria) \\w+r\\b', '\\be (?:seguro|bom|ruim|pago|gratis|melhor|confiavel)\\b', '\\bquanto devo (?:guardar|ter|investir|gastar)\\b',
  '\\bnao (?:consigo|sei|aparece|abre|bate|funciona)\\b',
].join('|'));
const PERSONAL = /\b(eu|meu|minha|meus|minhas|gastei|recebi|paguei|economizei|ganhei|tenho|posso|quanto)\b/;

const SURE = 0.56;
const MAYBE = 0.3;

/** Perguntas mais parecidas com o texto, para sugerir enquanto a pessoa escreve ou quando nada foi entendido. */
export function similarQuestions(question: string, max = 4): string[] {
  const list = search(question);
  const floor = Math.max(MAYBE * 0.6, (list[0]?.score ?? 0) * 0.5);
  return list.filter((m) => m.score >= floor).slice(0, max).map((m) => m.entry.q);
}

const STARTERS = ['Onde posso economizar?', 'Como começo a investir?', 'Como registro um gasto?', 'O que posso perguntar?'];

/** "E no mês passado?", "e com transporte?": completa com a pergunta anterior. */
function followUp(q: string, raw: string, previous: readonly string[], data: FinanceData, today: DateISO): Ctx | null {
  const short = (s: string) => /^e (?!possivel|seguro|bom|melhor|ruim|verdade|gratis|pago)/.test(s) && s.split(' ').length <= 7;
  if (!short(q)) return null;
  const range = parseRange(raw, today).explicit;
  const topic = findMerchant(q, data.transactions) || findCategory(q, 'despesa') || findCategory(q, 'receita');
  if (!range && !topic) return null;
  // Volta até a pergunta completa, guardando o último período e o último assunto citados.
  let when = range ? raw : null;
  let about = topic ? q : null;
  for (const p of [...previous].reverse()) {
    const pq = expand(p);
    if (when === null && parseRange(p, today).explicit) when = p;
    const has = findMerchant(pq, data.transactions) || findCategory(pq, 'despesa') || findCategory(pq, 'receita');
    if (short(pq)) { if (about === null && has) about = pq; continue; }
    if (!INTENTS.some(([re]) => re.test(pq)) || ASKS_HOW.test(pq)) return null;
    const received = /\b(recebi|ganhei|receitas?|renda|entrou)\b/.test(pq) && !/\bgast\w*\b/.test(pq);
    return { q: about ? `${received ? 'recebi' : 'gastei'} com ${about.replace(/^e (com |no |na |em |de )?/, '')}` : pq, raw: when ?? p, data, today };
  }
  return about ? { q: `gastei com ${about.replace(/^e (com |no |na |em |de )?/, '')}`, raw: when ?? raw, data, today } : null;
}

const without = (list: readonly string[], ...drop: string[]): string[] => [...new Set(list)].filter((s) => !drop.includes(s));

export function answerLocally(question: string, data: FinanceData, today: DateISO, previous: readonly string[] = []): AssistantAnswer {
  data = { ...data, investments: [...liveInvestments(data.investments, data.rates, today)] };
  const q = expand(question);
  if (!q) return { text: 'Escreva uma pergunta sobre o app ou sobre o seu dinheiro.', suggestions: STARTERS };
  const greeting = /^(oi+|ola|opa|e ai|hey|hello|bom dia|boa tarde|boa noite|ajuda|help|socorro)\b/.exec(q)?.[0];
  if (greeting && q.split(' ').length <= greeting.split(' ').length + 2) {
    return { text: `Olá${data.profile.name ? `, ${data.profile.name.split(' ')[0]}` : ''}! Eu sou o **Patrick**. Pergunte sobre seus números, sobre como usar o app ou sobre economizar e investir.`, general: true, suggestions: STARTERS };
  }
  if (/^(muito )?(obrigad\w*|valeu|brigad\w*|show|perfeito|entendi|legal|beleza|otimo|top)\b/.test(q) && q.split(' ').length <= 4) return { text: 'Por nada! Quando quiser, é só chamar.', general: true };
  if (/^(tchau|ate (mais|logo|amanha)|falou|fui)\b/.test(q)) return { text: 'Até mais! Seus números ficam guardados aqui.', general: true };

  const run = (c: Ctx): AssistantAnswer | null => {
    const hit = INTENTS.find(([re]) => re.test(c.q));
    if (!hit) return null;
    const a = hit[1](c);
    return { ...a, suggestions: without(a.suggestions ?? hit[2], question) };
  };
  const next = followUp(q, question, previous, data, today);
  if (next) { const a = run(next); if (a) return a; }

  const math = calculate(q, question, data, today, () => {
    const avg = monthlyAverages(data.transactions, today);
    return { invested: data.investments.reduce((s, i) => s + i.currentValue, 0), pace: avg.income - avg.expense };
  });
  if (math) return math;

  const found = search(question);
  const top: Match | undefined = found[0];
  const topic = found.find((m) => m.entry.topic);
  const how = ASKS_HOW.test(q);
  const fixed = correct(q);
  const intent = INTENTS.some(([re]) => re.test(q)) ? q : INTENTS.some(([re]) => re.test(fixed)) ? fixed : null;
  const known = topic && topic.score >= SURE ? topic : null;
  const own = found.find((m) => !m.entry.topic)?.score ?? 0;
  // A explicação vence quando foi pedida, quando não há cálculo possível ou quando é bem mais parecida do que qualquer pergunta sobre os números.
  const numbers = RATES_NOW.test(q) || /\bquanto (me |ainda )?falta|\bquanto (eu )?(gastei|recebi|ganhei|paguei|economizei|devo|tenho)\b(?! \w+r\b)/.test(q) || (/\bposso (comprar|gastar|usar)\b/.test(q) && parseAmount(question) !== null);
  const explains = known && !numbers && (intent ? (how ? known.score >= own - (own >= 0.9 ? 0 : 0.12) : known.score >= 0.7 && known.score - own >= (PERSONAL.test(q) ? 0.15 : 0.1)) : known === top || how);
  if (explains) return withOthers(explain(known.entry.id, data, today), known, question);
  // Palavras soltas como "conta" e "investimento" aparecem em muita coisa: só valem com uma pergunta parecida por perto.
  const vague = intent !== null && VAGUE.has(INTENTS.find(([re]) => re.test(intent))![1]);
  const canonical = vague && top && !top.entry.topic && top.score >= 0.7 && !/\d/.test(top.entry.q) ? expand(top.entry.q) : null;
  const trusted = how ? own >= 0.65 && top?.score === own : vague ? own >= 0.55 || q.split(' ').length <= 3 : true;
  if (intent && trusted && (PERSONAL.test(q) || !isForeign(question))) return run({ q: canonical ?? intent, raw: question, data, today })!;
  if (top && top.score >= SURE) {
    // Pergunta sobre os números, escrita de outro jeito: responde como a pergunta conhecida. Exemplos com valores só são sugeridos.
    const a = !top.entry.topic && !/\d/.test(top.entry.q) ? run({ q: expand(top.entry.q), raw: question, data, today }) : null;
    if (a) return a;
  }
  if (known && known === top && (!intent || !trusted)) return withOthers(explain(known.entry.id, data, today), known, question);
  // "E com uber?" ou só "Alimentação": trata como pergunta de gasto quando reconhece o assunto.
  if (!how && (findMerchant(q, data.transactions) || findCategory(q, 'despesa'))) return run({ q: `gastei com ${q.replace(/^e (com |no |na |em )?/, '')}`, raw: question, data, today })!;

  const like = top && top.score >= MAYBE ? similarQuestions(question) : [];
  if (like.length) return { text: like.length === 1 ? 'Não tenho certeza se entendi. Você quis perguntar isto?' : 'Não tenho certeza se entendi. Você quis perguntar uma destas?', general: true, unsure: true, suggestions: like };
  return {
    text: 'Não entendi essa, ou ela foge do que eu sei. Conheço os seus números, o funcionamento do app e assuntos como economizar, dívidas e investimentos. Tente com outras palavras ou comece por aqui:',
    general: true, unsure: true, suggestions: without([...similarQuestions(question, 2), ...STARTERS]).slice(0, 4),
  };
}

/** Quando outra dúvida ficou quase tão perto, ela entra entre as próximas perguntas. */
function withOthers(a: AssistantAnswer, chosen: Match, question: string): AssistantAnswer {
  const near = search(question).filter((m) => m !== chosen && m.entry.q !== chosen.entry.q && m.score >= chosen.score * 0.85).slice(0, 1).map((m) => m.entry.q);
  return { ...a, suggestions: without([...near, ...(a.suggestions ?? [])], chosen.entry.q, question).slice(0, 3) };
}
