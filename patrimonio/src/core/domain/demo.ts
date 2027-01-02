import { debtPaymentId } from './links';
import type {
  Cents, CreditCard, DateISO, Debt, FinanceData, Investment, MonthISO, PaymentMethod, PhysicalAsset, Recurrence, ScheduledItem, Transaction,
} from '../types';
import { cardInvoices, invoiceKey, invoicePaymentId } from './cards';
import { addDays, addMonths, addMonthsToMonth, dayInMonth, dayOf, diffMonthsOfMonth, lastMonths, monthEnd, monthLength, monthOf } from './dates';
import { emptyData } from './empty';
import { roundCents, splitInstallments } from './money';
import { netWorthAt } from './networth';
import { rateFor } from './portfolio';
import { occurrences } from './calendar';

const MONTHS = 15;

/** Gerador determinístico (mulberry32): a mesma data de hoje produz sempre os mesmos dados. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Extra { card?: string; account?: string; method?: PaymentMethod; recurrence?: Recurrence; time?: string }

/** Família fictícia. Tudo é calculado a partir das transações, então saldos, faturas e patrimônio fecham entre si. */
export function demoData(today: DateISO, name = 'Marina'): FinanceData {
  const data = emptyData(today);
  const now = monthOf(today);
  const months = lastMonths(now, MONTHS);
  const transactions: Transaction[] = [];
  let seq = 0;

  const push = (t: Omit<Transaction, 'id' | 'source' | 'recurrence'> & { recurrence?: Recurrence }, allowFuture = false) => {
    if (t.date > today && !allowFuture) return;
    transactions.push({ id: `demo-t${++seq}`, source: 'openfinance', ...t, recurrence: t.recurrence ?? 'nenhuma' });
  };
  const spend = (date: DateISO, merchant: string, categoryId: string, amount: Cents, x: Extra = {}) => push({
    type: 'despesa', amount, date, description: merchant, merchant, categoryId, autoCategorized: true,
    ...(x.card ? { cardId: x.card } : { accountId: x.account ?? 'demo-itau' }),
    method: x.method ?? (x.card ? 'credito' : 'pix'), recurrence: x.recurrence, ...(x.time ? { time: x.time } : {}),
  });
  const receive = (date: DateISO, description: string, categoryId: string, amount: Cents, accountId: string, recurrence: Recurrence = 'nenhuma') => push({
    type: 'receita', amount, date, description, categoryId, accountId, method: categoryId === 'salario' ? 'ted' : 'pix', recurrence, autoCategorized: true,
  });
  const installments = (start: DateISO, merchant: string, categoryId: string, total: Cents, count: number, cardId: string) => {
    splitInstallments(total, count).forEach((amount, i) => push({
      type: 'despesa', amount, date: addMonths(start, i), description: merchant, merchant, categoryId, cardId, method: 'credito',
      installment: { groupId: `demo-g-${merchant}`, number: i + 1, total: count },
    }, true));
  };

  data.demo = true;
  data.profile = { name, onboarded: true };
  data.accounts = [
    { id: 'demo-itau', name: 'Conta corrente', institutionId: 'itau', kind: 'corrente', openingBalance: 1_020_000, source: 'openfinance' },
    { id: 'demo-nu', name: 'Conta Nubank', institutionId: 'nubank', kind: 'pagamento', openingBalance: 168_000, source: 'openfinance' },
    { id: 'demo-poup', name: 'Poupança', institutionId: 'caixa', kind: 'poupanca', openingBalance: 210_000, source: 'manual' },
    { id: 'demo-cash', name: 'Carteira', institutionId: 'outra', kind: 'dinheiro', openingBalance: 18_000, source: 'manual' },
  ];
  data.cards = [
    { id: 'demo-c-nu', name: 'Nubank', institutionId: 'nubank', brand: 'mastercard', last4: '4821', limit: 1_200_000, closingDay: 3, dueDay: 10, paymentAccountId: 'demo-nu' },
    { id: 'demo-c-itau', name: 'Itaú Visa', institutionId: 'itau', brand: 'visa', last4: '7730', limit: 900_000, closingDay: 20, dueDay: 28, paymentAccountId: 'demo-itau' },
    { id: 'demo-c-inter', name: 'Inter', institutionId: 'inter', brand: 'mastercard', last4: '1094', limit: 350_000, closingDay: 25, dueDay: 5, paymentAccountId: 'demo-itau' },
  ];

  // ── Investimentos ──
  // Quem começou antes da janela entra com a posição que já tinha; os aportes mensais viram transações.
  const plan: {
    id: string; name: string; cls: Investment['assetClass']; inst: string; rate?: string; liq: Investment['liquidity']; maturity?: DateISO;
    since: number; cost: Cents; value: Cents; monthly: Cents; taxes: Cents;
    /** rendimento do mês (juros) e variação de preço, em fração do saldo */
    yield: (cdi: number, ipca: number) => number; price: number[]; pays?: boolean;
  }[] = [
    { id: 'cdb', name: 'CDB liquidez diária', cls: 'cdb', inst: 'inter', rate: '110% do CDI', liq: 'diaria', since: 26, cost: 620_000, value: 704_000, monthly: 55_000, taxes: 21_400, yield: (c) => c * 1.1, price: [0] },
    { id: 'tesouro', name: 'Tesouro IPCA+ 2035', cls: 'tesouro', inst: 'bb', rate: 'IPCA + 6,1% a.a.', liq: 'd1', maturity: '2035-05-15', since: 22, cost: 540_000, value: 583_000, monthly: 25_000, taxes: 13_900, yield: (_, i) => i + 0.00495, price: [0.004, -0.007, 0.009, -0.003, 0.006, 0.002, -0.005, 0.008] },
    { id: 'lci', name: 'LCI 24 meses', cls: 'lci_lca', inst: 'caixa', rate: '93% do CDI', liq: 'vencimento', maturity: dayInMonth(addMonthsToMonth(now, 8), 14), since: 16, cost: 600_000, value: 611_000, monthly: 0, taxes: 0, yield: (c) => c * 0.93, price: [0] },
    { id: 'fundo', name: 'Fundo multimercado', cls: 'fundos', inst: 'itau', rate: 'CDI + 1% a.a.', liq: 'd30', since: 20, cost: 300_000, value: 322_000, monthly: 0, taxes: 6_200, yield: (c) => c + 0.0004, price: [0] },
    { id: 'acoes', name: 'Carteira de ações', cls: 'acoes', inst: 'nubank', liq: 'd2', since: 30, cost: 410_000, value: 438_000, monthly: 15_000, taxes: 0, yield: () => 0.003, price: [0.021, -0.034, 0.028, 0.012, -0.018, 0.031, 0.009, -0.022, 0.026, 0.015, -0.011, 0.024], pays: true },
    { id: 'etf', name: 'ETF de índice amplo', cls: 'etf', inst: 'nubank', liq: 'd2', since: 18, cost: 240_000, value: 249_000, monthly: 20_000, taxes: 0, yield: () => 0, price: [0.018, -0.026, 0.024, 0.014, -0.012, 0.027, 0.011, -0.017, 0.022, 0.013, -0.006, 0.019] },
    { id: 'fii', name: 'Fundos imobiliários', cls: 'fii', inst: 'nubank', liq: 'd2', since: 24, cost: 460_000, value: 452_000, monthly: 25_000, taxes: 0, yield: () => 0.0082, price: [0.004, -0.009, 0.006, 0.003, -0.007, 0.008, 0.002, -0.004, 0.007, 0.001], pays: true },
    { id: 'cripto', name: 'Bitcoin', cls: 'cripto', inst: 'nubank', liq: 'diaria', since: 15, cost: 120_000, value: 131_000, monthly: 5_000, taxes: 0, yield: () => 0, price: [0.082, -0.095, 0.064, 0.11, -0.071, 0.038, -0.052, 0.09, 0.047, -0.038] },
  ];
  const applyDay = 6;
  const payDay = 15;
  const applied = new Map<MonthISO, Cents>();
  const dividends = new Map<MonthISO, Cents>();
  data.investments = plan.map((p) => {
    let value = p.value;
    let invested = p.cost;
    const history: Investment['history'] = [];
    months.forEach((month, k) => {
      if (k === 0) { history.push({ month, value, contribution: 0, income: 0 }); return; }
      const isNow = month === now;
      const part = isNow ? dayOf(today) / monthLength(month) : 1;
      const r = rateFor(data.rates, month, today);
      // A família começou a investir mais quando a renda melhorou e as despesas caíram.
      const step = MONTHS - 1 - k > 8 ? 0.4 : 1;
      const gross = dayInMonth(month, applyDay) <= today ? Math.round(p.monthly * step) : 0;
      const base = value + gross / 2;
      let income = roundCents(base * p.yield(r.cdi, r.ipca));
      if (p.pays && dayInMonth(month, payDay) > today) income = 0;
      const paid = p.pays ? income : 0;
      const contribution = gross - paid;
      value += contribution + income + roundCents(base * p.price[k % p.price.length] * part);
      invested += contribution;
      if (gross) applied.set(month, (applied.get(month) ?? 0) + gross);
      if (paid) dividends.set(month, (dividends.get(month) ?? 0) + paid);
      history.push({ month, value, contribution, income });
    });
    return {
      id: `demo-i-${p.id}`, name: p.name, assetClass: p.cls, institutionId: p.inst, invested, startDate: dayInMonth(addMonthsToMonth(now, -p.since), 12),
      ...(p.rate ? { rateLabel: p.rate } : {}), ...(p.maturity ? { maturity: p.maturity } : {}),
      liquidity: p.liq, taxes: p.taxes, currentValue: value, history,
    };
  });

  // ── Vida financeira mês a mês ──
  const nu = 'demo-c-nu';
  const visa = 'demo-c-itau';
  const inter = 'demo-c-inter';
  const FREELA = [0, 64_000, 0, 88_000, 0, 72_000, 120_000, 0, 96_000, 145_000, 0, 118_000, 84_000, 132_000, 110_000];
  const MARKETS = ['Pão de Açúcar', 'Carrefour', 'Assaí Atacadista', 'Hortifruti'];
  const RESTAURANTS = ['Cantina Bela Vista', 'Restaurante Mandioca', 'Sushi Kawa', 'Pizzaria do Bairro'];
  const BARS = ['Bar do Alemão', 'Cinemark', 'Ingresso.com', 'Boteco São Bento'];

  months.forEach((month, k) => {
    const rnd = random(977 + k * 131);
    const cents = (min: number, max: number) => Math.round((min + rnd() * (max - min)) * 100);
    const at = (day: number) => dayInMonth(month, day);
    const age = MONTHS - 1 - k; // 0 = mês atual
    const calendarMonth = Number(month.slice(5, 7));
    const hour = (h: number) => `${String(h).padStart(2, '0')}:${String(Math.floor(rnd() * 60)).padStart(2, '0')}`;

    const salary = age > 7 ? 918_000 : 986_000;
    receive(at(5), 'Salário', 'salario', salary, 'demo-itau', 'mensal');
    if (calendarMonth === 11) receive(at(28), '13º salário, 1ª parcela', 'salario', Math.round(salary / 2), 'demo-itau');
    if (calendarMonth === 12) receive(at(18), '13º salário, 2ª parcela', 'salario', Math.round(salary * 0.31), 'demo-itau');
    const freela = FREELA[k];
    if (freela) receive(at(18), 'Pix recebido, projeto freelance', 'servicos', freela, 'demo-nu');
    if (dividends.get(month)) receive(at(payDay), 'Dividendos e proventos', 'rendimentos', dividends.get(month)!, 'demo-nu');
    receive(at(9), 'Rendimento da poupança', 'rendimentos', 2_700 + k * 45, 'demo-poup');

    spend(at(7), 'Cultura Inglesa', 'educacao', 32_000, { method: 'boleto', recurrence: 'mensal' });
    spend(at(8), 'Aluguel', 'moradia', age > 5 ? 215_000 : 224_600, { recurrence: 'mensal' });
    spend(at(10), 'Condomínio', 'moradia', age > 9 ? 46_500 : 49_000, { method: 'boleto', recurrence: 'mensal' });
    spend(at(10), 'Unimed', 'saude', age > 4 ? 38_900 : 41_800, { method: 'boleto', recurrence: 'mensal' });
    spend(at(12), 'Sabesp', 'contas', cents(72, 98), { method: 'debito', recurrence: 'mensal' });
    spend(at(15), 'Enel', 'contas', cents(148, 236), { method: 'debito', recurrence: 'mensal' });
    spend(at(17), 'Vivo Fibra', 'contas', 11_990, { method: 'debito', recurrence: 'mensal' });
    spend(at(20), 'Financiamento do carro', 'financiamentos', 108_940, { method: 'debito', recurrence: 'mensal' });
    for (const d of [11, 25]) spend(at(d), 'Diarista Célia', 'moradia', 18_000, { account: 'demo-nu', time: hour(17) });

    if (applied.get(month)) push({
      type: 'despesa', amount: applied.get(month)!, date: at(applyDay), description: 'Aplicação mensal em investimentos', categoryId: 'investimentos',
      accountId: 'demo-itau', method: 'ted', recurrence: 'mensal', autoCategorized: true,
    });
    const move = (day: number, amount: Cents, to: string, description: string) => push({
      type: 'transferencia', amount, date: at(day), description, categoryId: 'transferencia', accountId: 'demo-itau', toAccountId: to, method: 'pix',
    });
    move(6, age > 8 ? 240_000 : 204_000, 'demo-nu', 'Transferência para Nubank');
    move(6, 13_000, 'demo-cash', 'Saque');
    if (age < 9 && k % 2 === 0) move(7, 20_000, 'demo-poup', 'Transferência para poupança');

    for (const d of [3, 10, 17, 24]) spend(at(d), MARKETS[(d + k) % 4], 'mercado', cents(168, 298), { card: nu, time: hour(18) });
    for (const d of [2, 9, 13, 21, 27]) spend(at(d), 'Padaria Real', 'alimentacao', cents(17, 42), { card: nu, time: hour(8) });
    for (const d of [4, 12, 19, 26]) spend(at(d), 'iFood', 'alimentacao', cents(44, 88), { card: nu, time: hour(20) });
    for (const d of [7, 22]) spend(at(d), RESTAURANTS[(d + k) % 4], 'alimentacao', cents(86, 158), { card: visa, time: hour(13) });
    for (const d of [5, 19]) spend(at(d), 'Feira livre', 'mercado', cents(48, 74), { account: 'demo-cash', method: 'dinheiro', time: hour(9) });
    for (const d of [2, 8, 14, 20, 26]) spend(at(d), 'Uber', 'transporte', cents(14, 39), { card: nu, time: hour(22) });
    for (const d of [6, 21]) spend(at(d), 'Posto Ipiranga', 'transporte', cents(158, 212), { card: visa, time: hour(7) });
    spend(at(23), 'Sem Parar', 'transporte', cents(28, 52), { card: visa });
    for (const d of k % 3 === 0 ? [9, 23] : [16]) spend(at(d), 'Drogasil', 'farmacia', cents(34, 118), { card: nu, time: hour(19) });
    for (const d of [14, 28]) spend(at(d), BARS[(d + k) % 4], 'lazer', cents(62, 138), { card: visa, time: hour(21) });
    if (k % 4 === 1) spend(at(13), 'Livraria Cultura', 'educacao', cents(58, 126), { card: inter });
    if (k % 3 === 2) spend(at(20), 'Renner', 'roupas', cents(120, 240), { card: inter });
    if (k % 5 === 2) spend(at(24), 'Petz', 'pet', cents(60, 140), { card: inter });

    // Fase mais apertada, antes de a família organizar o orçamento.
    if (age > 8) {
      spend(at(15), 'Clínica Sorriso', 'saude', 42_000, { card: visa });
      for (const d of [6, 18, 27]) spend(at(d), 'iFood', 'alimentacao', cents(58, 104), { card: nu, time: hour(21) });
      spend(at(22), 'Outback', 'lazer', cents(180, 260), { card: visa, time: hour(20) });
    }

    // Gastos que não se repetem, espalhados ao longo do ano.
    if (age === 7) spend(at(10), 'Pousada Mar Azul', 'viagem', 164_000, { card: visa });
    if (age === 5) spend(at(16), 'Oficina do Beto', 'transporte', 138_000, { account: 'demo-itau' });
    if (age === 3) spend(at(12), 'Clínica Sorriso', 'saude', 96_000, { card: visa });
    if (age === 2) spend(at(22), 'Dell', 'compras', 172_000, { card: nu });
    if (age === 1) spend(at(23), 'Decathlon', 'roupas', 54_000, { card: nu });

    const sub = (day: number, merchant: string, amount: Cents, card = nu, categoryId = 'assinaturas') =>
      spend(at(day), merchant, categoryId, amount, { card, recurrence: 'mensal' });
    sub(4, 'Netflix', age === 0 ? 5_990 : 4_490);
    sub(8, 'Spotify', age > 6 ? 2_190 : 2_390);
    sub(12, 'Amazon Prime', 1_990);
    sub(16, 'iCloud+', 1_490, inter);
    sub(11, 'Smart Fit', 11_990, inter, 'academia');
    if (calendarMonth === 1) spend(at(22), 'IPVA', 'impostos', 138_000, { method: 'boleto', recurrence: 'anual' });
  });

  installments(dayInMonth(addMonthsToMonth(now, -13), 15), 'Tok&Stok', 'moradia', 318_000, 10, inter);
  installments(dayInMonth(addMonthsToMonth(now, -8), 11), 'Fast Shop', 'compras', 478_800, 12, visa);
  installments(dayInMonth(addMonthsToMonth(now, -3), 16), 'Magazine Luiza', 'compras', 289_900, 10, visa);
  installments(dayInMonth(addMonthsToMonth(now, -2), 2), 'LATAM Airlines', 'viagem', 218_400, 6, nu);

  // Situações que os alertas precisam encontrar.
  spend(maxOf(dayInMonth(now, 1), addDays(today, -40)), 'Ticketmaster', 'lazer', 24_000, { card: visa, time: '12:04' });
  spend(addDays(today, -9), 'Churrascaria Gaúcha', 'alimentacao', 41_200, { card: visa, time: '15:32' });
  for (const time of ['12:41', '12:42']) spend(addDays(today, -2), 'Farmácia Pague Menos', 'farmacia', 6_790, { card: nu, time });
  spend(addDays(today, -12), 'YouTube Premium', 'assinaturas', 2_490, { card: nu, recurrence: 'mensal' });

  data.transactions = transactions;

  // ── Faturas pagas na data de vencimento ──
  for (const card of data.cards) payDueInvoices(data, card, today, () => `demo-t${++seq}`);
  data.transactions.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.time ?? '').localeCompare(a.time ?? '')));

  // ── Bens e dívidas ──
  const remaining = 27;
  const monthlyRate = 0.0139;
  const paidThisMonth = dayInMonth(now, 20) <= today ? 1 : 0;
  const debtBalance = (left: number) => roundCents((108_940 * (1 - Math.pow(1 + monthlyRate, -left))) / monthlyRate);
  const debt = (left: number): Debt => ({
    id: 'demo-d-carro', name: 'Financiamento do carro', kind: 'financiamento', balance: debtBalance(left), monthlyPayment: 108_940, monthlyRate, remainingInstallments: left, dueDay: 20,
  });
  const car = (monthsAgo: number): PhysicalAsset => ({
    id: 'demo-a-carro', name: 'Carro', kind: 'veiculo', value: Math.round((5_890_000 * Math.pow(1 / 0.994, monthsAgo)) / 1000) * 1000,
  });
  data.debts = [debt(remaining - paidThisMonth)];
  // Liga cada parcela já paga à dívida, como faria o próprio app.
  data.transactions = data.transactions.map((t) => {
    if (t.description !== 'Financiamento do carro') return t;
    const month = monthOf(t.date);
    const before = remaining + diffMonthsOfMonth(month, now);
    return { ...t, externalId: debtPaymentId('demo-d-carro', month, debtBalance(before) - debtBalance(before - 1)) };
  });
  data.assets = [car(0)];

  // ── Planejamento ──
  const budgets: [string, Cents][] = [
    ['moradia', 330_000], ['contas', 45_000], ['mercado', 130_000], ['alimentacao', 95_000], ['transporte', 70_000], ['saude', 45_000], ['farmacia', 25_000], ['educacao', 45_000], ['lazer', 23_000], ['assinaturas', 15_000],
  ];
  data.budgets = budgets.map(([categoryId, amount]) => ({ categoryId, amount }));
  data.goals = [
    { id: 'demo-m-reserva', name: 'Reserva de emergência', kind: 'reserva', target: 3_600_000, saved: 1_980_000, deadline: addMonths(today, 30), monthlyContribution: 60_000, plan: { place: { assetClass: 'tesouro', rateLabel: 'Selic', institutionId: 'nubank' } }, createdAt: addMonths(today, -14) },
    { id: 'demo-m-imovel', name: 'Entrada do apartamento', kind: 'imovel', target: 8_000_000, saved: 2_140_000, deadline: addMonths(today, 84), monthlyContribution: 55_000, plan: { place: { assetClass: 'tesouro', rateLabel: 'IPCA + 6%', institutionId: 'xp' } }, createdAt: addMonths(today, -12) },
    { id: 'demo-m-carro', name: 'Trocar de carro', kind: 'veiculo', target: 9_500_000, saved: 2_450_000, deadline: addMonths(today, 42), monthlyContribution: 75_000, plan: { place: { assetClass: 'cdb', rateLabel: '105% do CDI', institutionId: 'inter' } }, createdAt: addMonths(today, -10) },
    { id: 'demo-m-viagem', name: 'Viagem a Portugal', kind: 'viagem', target: 1_200_000, saved: 890_000, deadline: addMonths(today, 8), monthlyContribution: 40_000, createdAt: addMonths(today, -9) },
  ];
  const from = addMonthsToMonth(now, -2);
  const scheduled = (id: string, title: string, type: ScheduledItem['type'], amount: Cents, day: number): ScheduledItem => {
    const item = { id: `demo-s-${id}`, title, type, amount, date: dayInMonth(from, day), recurrence: 'mensal' as const, accountId: 'demo-itau' };
    return { ...item, doneDates: occurrences(item, item.date, today) };
  };
  const last = (merchant: string) => data.transactions.find((t) => t.description === merchant)?.amount ?? 0;
  data.scheduled = [
    scheduled('salario', 'Salário', 'receber', 986_000, 5),
    scheduled('aplicacao', 'Aplicação mensal', 'aplicacao', plan.reduce((s, p) => s + p.monthly, 0), applyDay),
    scheduled('ingles', 'Cultura Inglesa', 'pagar', 32_000, 7),
    scheduled('aluguel', 'Aluguel', 'pagar', 224_600, 8),
    scheduled('condominio', 'Condomínio', 'pagar', 49_000, 10),
    scheduled('unimed', 'Unimed', 'pagar', 41_800, 10),
    scheduled('sabesp', 'Sabesp', 'pagar', last('Sabesp'), 12),
    scheduled('enel', 'Enel', 'pagar', last('Enel'), 15),
    scheduled('internet', 'Vivo Fibra', 'pagar', 11_990, 17),
  ];
  data.rules = [
    { id: 'demo-r-1', pattern: 'padaria real', categoryId: 'alimentacao', learned: true },
    { id: 'demo-r-2', pattern: 'diarista celia', categoryId: 'moradia', learned: true },
  ];
  data.connections = ['nubank', 'itau'].map((institutionId, i) => ({
    id: `demo-k-${institutionId}`, institutionId, status: 'ativa' as const, lastSync: `${today}T07:${12 + i * 3}:00`, consentExpires: addDays(today, 214 - i * 61),
    permissions: ['Saldos', 'Extrato', 'Cartão de crédito'], demo: true,
  }));

  // Histórico patrimonial pela mesma fórmula do mês atual, com a dívida e o carro de cada época.
  data.netWorthHistory = months.filter((m) => m < now).map((month) => {
    const ago = diffMonthsOfMonth(month, now);
    return netWorthAt({ ...data, debts: [debt(remaining + ago - 1)], assets: [car(ago)] }, monthEnd(month), today);
  });
  // Retrato provisório do mês corrente: sem ele, a próxima abertura refaria o mês anterior com a dívida de hoje.
  data.netWorthHistory.push(netWorthAt(data, today));
  return data;
}

const maxOf = (a: DateISO, b: DateISO) => (a > b ? a : b);

/** Quita toda fatura vencida antes de hoje com uma transferência conta → cartão. */
export function payDueInvoices(data: FinanceData, card: CreditCard, today: DateISO, newId: () => string): void {
  for (const inv of cardInvoices(data, card.id, today)) {
    if (inv.dueDate >= today || inv.total <= 0) continue;
    data.paidInvoices.push(invoiceKey(card.id, inv.month));
    data.transactions.push({
      id: newId(), type: 'transferencia', amount: inv.total, date: inv.dueDate, description: `Pagamento da fatura ${card.name}`, categoryId: 'transferencia',
      accountId: card.paymentAccountId, cardId: card.id, method: 'boleto', recurrence: 'nenhuma', source: 'openfinance', externalId: invoicePaymentId(card.id, inv.month),
    });
  }
}
