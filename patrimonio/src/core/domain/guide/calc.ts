import type { AssistantAnswer, Cents, DateISO, FinanceData } from '../../types';
import { formatDateAt } from '../format';
import { formatMoney, formatPct, roundCents } from '../money';
import { capitalFor, compoundInterest, drawdown, financialIndependence, inflation, loan, withdrawalFor } from '../simulators';
import { expectedInflation, ipcaYear, savingsYear } from '../rates';
import { incomeTaxByMonths, LETTER_TAX, LETTER_TAX_FROM } from '../tax';
import { NUM, parseAmounts, parseMonths, parseRate, plain, toNumber } from './parse';

/** Contas pedidas em uma frase: "quanto rende 10 mil em 2 anos". */

const money = (c: Cents) => formatMoney(c);
export const span = (n: number) => {
  const y = Math.floor(n / 12);
  const m = n % 12;
  const years = y ? `${y} ${y === 1 ? 'ano' : 'anos'}` : '';
  const months = m ? `${m} ${m === 1 ? 'mês' : 'meses'}` : '';
  return [years, months].filter(Boolean).join(' e ');
};

/** Taxa ao ano para projetar: o CDI de hoje e o IPCA dos últimos 12 meses. */
export const yearRate = (data: Pick<FinanceData, 'rates'>, key: 'cdi' | 'ipca'): number => (key === 'cdi' ? data.rates.cdiYear : ipcaYear(data.rates));

/** Tabela regressiva do IR na renda fixa. Seis meses já passam de 180 dias, e um ano, de 360. */
export const incomeTax = incomeTaxByMonths;

function yields(q: string, raw: string, data: FinanceData, today: DateISO): AssistantAnswer | null {
  const amounts = parseAmounts(raw);
  const principal = amounts.find((a) => !a.monthly)?.value ?? 0;
  const monthly = amounts.find((a) => a.monthly)?.value ?? 0;
  if (!principal && !monthly) return null;
  const said = parseMonths(raw);
  const months = said ?? 12;
  const cdi = yearRate(data, 'cdi');
  const savings = /\bpoupanca\b/.test(q);
  const letter = /\b(lci|lca)s?\b/.test(q);
  const asked = parseRate(raw, cdi);
  const rate = asked ?? (savings ? { year: savingsYear(data.rates), label: `${formatPct(Math.pow(1 + savingsYear(data.rates), 1 / 12) - 1, 2)} ao mês` } : { year: cdi, label: '100% do CDI' });
  const r = compoundInterest({ principal, monthly, annualRate: rate.year, months });
  // Cada depósito tem a própria idade, e com ela a própria alíquota.
  const m = Math.pow(1 + rate.year, 1 / 12);
  const taxOf = (n: number) => (savings ? 0 : letter ? (today >= LETTER_TAX_FROM ? LETTER_TAX : 0) : incomeTax(n));
  let tax = principal * (Math.pow(m, months) - 1) * taxOf(months);
  for (let age = months - 1; age > 0; age--) tax += monthly * (Math.pow(m, age) - 1) * taxOf(age);
  tax = Math.max(0, roundCents(tax));
  const net = r.final - tax;
  const what = principal && monthly ? `${money(principal)} mais ${money(monthly)} por mês` : principal ? money(principal) : `${money(monthly)} por mês`;
  const real = net / Math.pow(1 + yearRate(data, 'ipca'), months / 12);
  const step = Math.max(1, Math.ceil(months / 12 / 8)) * 12;
  const points = months >= 24 ? r.series.filter((p) => p.month > 0 && (p.month % step === 0 || p.month === months)) : [];
  return {
    general: true,
    text: `**${what}** a ${rate.label}${asked || savings ? '' : ` (${formatPct(rate.year)} ao ano)`} ${principal && !monthly ? 'viram' : 'somam'} **${money(net)}** em ${span(months)}${tax ? ', já sem o imposto' : ''}. O ganho é de ${money(net - r.invested)}.${said ? '' : ' Diga outro prazo se quiser refazer, como "em 5 anos".'}`,
    facts: [
      { label: monthly ? 'Você deposita' : 'Você aplica', value: money(r.invested) }, { label: 'Rendimento bruto', value: money(r.interest) },
      ...(tax ? [{ label: 'Imposto de renda', value: money(-tax) }] : []), { label: 'Total no fim', value: money(net) }, { label: 'Em poder de compra de hoje', value: money(roundCents(real)) },
    ],
    series: points.length > 1 ? points.map((p) => ({ label: span(p.month), value: p.total })) : undefined,
    note: savings ? 'Rendimento da poupança no último mês, com a TR, segundo o Banco Central. Supõe que ele continue igual.' : `${asked ? '' : `CDI de ${formatDateAt(data.rates.asOf, 'curta', today)}, do Banco Central. `}Supõe taxa constante, sem taxas de corretora.`,
    href: '/simuladores/juros-compostos',
    suggestions: ['O que é CDI?', 'Quanto de imposto pago na renda fixa?', 'Qual o melhor investimento?'],
  };
}

/** Prudente de propósito: o rendimento real de uma carteira segura muda muito de uma década para outra. */
const SAFE_REAL_RATE = 0.04;
/** Acima disto, a taxa de hoje não serve de base para décadas. */
const HIGH_REAL_RATE = 0.07;
const RETIREMENT = 360;
/** Estimativa de décadas: centavos dariam uma precisão que ela não tem. */
const about = (c: Cents, step = 100_000) => money(Math.round(c / step) * step);

/** Rendimento acima da inflação: o que a pessoa disse ("IPCA + 6", "5% acima da inflação", "12% ao ano") ou o padrão. */
function realRate(raw: string, data: FinanceData, today: DateISO, months: number) {
  const q = plain(raw);
  const annualInflation = expectedInflation(data.rates, today, months);
  const real = /\bipca\s*(?:\+|mais)\s*(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:%|por cento)(?: ao ano)?(?: de)? (?:acima da inflacao|mais (?:a )?inflacao|(?:juros? |ganho )?rea(?:l|is)\b)/.exec(q);
  const nominal = real ? null : parseRate(raw, data.rates.cdiYear);
  const annualRealRate = real ? Number((real[1] ?? real[2]).replace(',', '.')) / 100 : nominal ? (1 + nominal.year) / (1 + annualInflation) - 1 : SAFE_REAL_RATE;
  return { annualRealRate: Math.min(0.2, Math.max(0, annualRealRate)), annualInflation };
}
const drawdownNote = (r: { annualRealRate: number; annualInflation: number }) =>
  `Supõe rendimento de ${formatPct(r.annualRealRate)} ao ano acima da inflação e 15% de imposto sobre o ganho, em dinheiro de hoje.${r.annualRealRate > HIGH_REAL_RATE ? ' Cuidado: juros tão altos raramente duram décadas. Refaça com "4% acima da inflação" para comparar.' : ''} É uma estimativa, não uma garantia.`;
const DRAWDOWN = '/simuladores/viver-de-renda';

function incomeForLife(raw: string, data: FinanceData, today: DateISO, invested: Cents, pace: Cents): AssistantAnswer | null {
  const want = parseAmounts(raw)[0]?.value;
  if (!want) return null;
  // "em 20 anos" é quando a pessoa quer parar; "por 20 anos" é quanto o dinheiro precisa durar.
  const said = new RegExp(`\\b(?:por|durante|ao longo de|durar|durando) (?:uns |mais )?(${NUM}) anos\\b`).exec(plain(raw));
  const months = said ? Math.min(1200, toNumber(said[1]) * 12) : RETIREMENT;
  const rates = realRate(raw, data, today, months);
  const spend = capitalFor(want, months, rates)!;
  const keep = capitalFor(want, null, rates);
  const target = keep ?? spend;
  const f = financialIndependence({ monthlyExpense: want, current: invested, monthly: Math.max(0, pace), annualRealRate: rates.annualRealRate, withdrawalRate: (want * 12) / target });
  const rule = want * 300;
  return {
    general: true,
    text: `Para receber **${money(want)} por mês**, depende do que você quer fazer com o principal:\n${keep === null ? '' : `• **Nunca gastar o principal**: cerca de **${about(keep)}**.\n`}• **Usar o principal por ${span(months)}**: cerca de **${about(spend)}**.\nA conhecida regra dos 4% daria ${money(rule)}, mas ela nasceu de dados dos Estados Unidos: use só como ponto de partida.`,
    own: invested > 0 || pace > 0 ? `Você tem ${money(invested)} investidos, ${formatPct(f.pct, f.pct < 0.1 ? 1 : 0)} do caminho para ${keep === null ? 'essa renda' : 'não gastar o principal'}.${f.months ? ` Guardando ${money(Math.max(0, pace))} por mês, chegaria em ${span(f.months)}.` : ''}` : undefined,
    facts: [{ label: 'Renda por mês', value: money(want) }, ...(keep === null ? [] : [{ label: 'Sem gastar o principal', value: about(keep) }]), { label: `Para durar ${span(months)}`, value: about(spend) }],
    note: drawdownNote(rates),
    href: DRAWDOWN, suggestions: [`Quanto tempo dura ${money(Math.round(spend / 1.5 / 1e6) * 1e6 || spend)} tirando ${money(want)} por mês?`, 'O que é a regra dos 4%?', 'Onde investir para o longo prazo?'],
  };
}

/** "Quanto tempo dura 800 mil tirando 5 mil por mês". */
function lasting(q: string, raw: string, data: FinanceData, today: DateISO, invested: Cents): AssistantAnswer | null {
  const amounts = parseAmounts(raw);
  const mine = amounts.length === 1 && /\b(meus?|minhas?|o que (eu )?(tenho|guardei|juntei))\b/.test(q);
  const suggestions = ['Quanto preciso para viver de renda com R$ 5 mil por mês?', 'O que é a regra dos 4%?', 'O que é independência financeira?'];
  const monthly = amounts.find((a) => a.monthly)?.value ?? (amounts.length > 1 ? Math.min(...amounts.map((a) => a.value)) : mine ? amounts[0].value : undefined);
  const principal = amounts.length > 1 ? Math.max(...(amounts.some((a) => !a.monthly) ? amounts.filter((a) => !a.monthly) : amounts).map((a) => a.value)) : mine ? invested : amounts[0]?.monthly ? undefined : amounts[0]?.value;
  if (!monthly || !principal) {
    if (!monthly && !principal) return null;
    return { general: true, text: `Consigo calcular. Falta ${principal ? 'quanto você tiraria por mês' : 'quanto você teria guardado'}. Escreva, por exemplo: "quanto tempo dura ${money(principal ?? 80_000_000)} tirando ${money(monthly ?? 500_000)} por mês".`, href: DRAWDOWN, suggestions };
  }
  const rates = realRate(raw, data, today, RETIREMENT);
  const at = (annualRealRate: number) => drawdown({ principal, monthly, ...rates, annualRealRate }).months;
  const text = (n: number | null) => (n === null ? 'mais de 100 anos' : n === 0 ? 'menos de 1 mês' : span(n));
  const n = at(rates.annualRealRate);
  const worse = at(Math.max(0, rates.annualRealRate - 0.01));
  const keep = withdrawalFor(principal, null, rates);
  return {
    general: true,
    text: `Tirando **${money(monthly)} por mês**, ${money(principal)} duram **${text(n)}**.${n === null && worse === null ? ' Nesse ritmo, o rendimento cobre a retirada.' : worse === n ? '' : ` Se render 1 ponto a menos por ano, duram ${text(worse)}.`}`,
    facts: [
      { label: 'Duração', value: text(n) }, { label: 'Rendendo 1 ponto a menos', value: text(worse) },
      { label: 'Retirada que dura 30 anos', value: `${about(withdrawalFor(principal, RETIREMENT, rates), 1_000)} por mês` },
      ...(keep > 0 ? [{ label: 'Retirada sem gastar o principal', value: `${about(keep, 1_000)} por mês` }] : []),
    ],
    note: drawdownNote(rates), href: DRAWDOWN, suggestions,
  };
}

/** "Quanto posso tirar por mês de 800 mil por 30 anos". */
function monthlyFrom(raw: string, data: FinanceData, today: DateISO): AssistantAnswer | null {
  const principal = parseAmounts(raw).find((a) => !a.monthly)?.value;
  if (!principal) return null;
  const months = parseMonths(raw) ?? RETIREMENT;
  const rates = realRate(raw, data, today, months);
  const spend = withdrawalFor(principal, months, rates);
  const keep = withdrawalFor(principal, null, rates);
  return {
    general: true,
    text: `De ${money(principal)}, dá para tirar cerca de **${about(spend, 1_000)} por mês** durante ${span(months)}, até o dinheiro acabar.${keep > 0 ? ` Para não gastar o principal, a retirada cai para **${about(keep, 1_000)} por mês**.` : ''}`,
    facts: [{ label: `Por ${span(months)}`, value: `${about(spend, 1_000)} por mês` }, ...(keep > 0 ? [{ label: 'Sem gastar o principal', value: `${about(keep, 1_000)} por mês` }] : [])],
    note: drawdownNote(rates), href: DRAWDOWN,
    suggestions: ['O que é a regra dos 4%?', 'O que é independência financeira?', 'Onde investir para o longo prazo?'],
  };
}

function worth(raw: string, data: FinanceData, today: DateISO): AssistantAnswer | null {
  const amount = parseAmounts(raw)[0]?.value;
  const months = parseMonths(raw);
  if (!amount || !months) return null;
  const rate = parseRate(raw, 0)?.year ?? yearRate(data, 'ipca');
  const r = inflation({ amount, annualRate: rate, years: months / 12 });
  return {
    general: true,
    text: `Com inflação de ${formatPct(rate)} ao ano, **${money(amount)}** daqui a ${span(months)} vão comprar o que hoje custa **${money(r.purchasingPower)}**. E algo que hoje custa ${money(amount)} deve custar ${money(r.futureCost)}.`,
    facts: [{ label: 'Poder de compra', value: money(r.purchasingPower) }, { label: 'Perda, se não render', value: money(-r.loss) }, { label: 'Mesmo produto no futuro', value: money(r.futureCost) }],
    note: 'Usa o IPCA dos últimos 12 meses, do IBGE, mantido constante.', href: '/simuladores/inflacao',
    suggestions: ['O que é inflação e como me protejo dela?', 'O que é Tesouro IPCA+?', 'Como a inflação entra nas minhas metas?'],
  };
}

function financing(q: string, raw: string): AssistantAnswer | null {
  const amount = parseAmounts(raw).find((a) => !a.monthly)?.value;
  if (!amount) return null;
  const months = parseMonths(raw);
  const free = /\bsem juros\b/.test(q);
  const rate = free ? { year: 0, label: 'sem juros' } : parseRate(raw, 0);
  const suggestions = ['Qual a diferença entre Price e SAC?', 'Vale a pena antecipar parcelas do financiamento?', 'Qual empréstimo tem os juros mais baixos?'];
  if (!months || !rate) {
    const lack = [!months && 'o prazo', !rate && 'os juros'].filter(Boolean).join(' e ');
    return { general: true, text: `Consigo calcular. Falta ${lack}. Escreva, por exemplo: "financiar ${money(amount)} em 48 meses a 1,5% ao mês".`, href: '/simuladores/financiamento', suggestions };
  }
  const { price, sac } = loan({ principal: amount, monthlyRate: Math.pow(1 + rate.year, 1 / 12) - 1, months });
  if (free) return { general: true, text: `São ${months} parcelas de **${money(price.firstPayment)}**, sem juros.`, suggestions: ['É melhor pagar à vista ou parcelar?', ...suggestions.slice(0, 1)] };
  return {
    general: true,
    text: `Financiar **${money(amount)}** em ${months} meses a ${rate.label}:\n• **Price**: ${months} parcelas de ${money(price.firstPayment)}, com ${money(price.totalInterest)} de juros.\n• **SAC**: de ${money(sac.firstPayment)} até ${money(sac.lastPayment)}, com ${money(sac.totalInterest)} de juros.`,
    facts: [{ label: 'Total pela Price', value: money(price.totalPaid) }, { label: 'Total pelo SAC', value: money(sac.totalPaid) }, { label: 'Diferença', value: money(Math.abs(price.totalPaid - sac.totalPaid)) }],
    note: 'Sem seguros e tarifas. Compare as propostas pelo CET.', href: '/simuladores/financiamento', suggestions,
  };
}

/** `invested` e `pace` são o patrimônio investido e a sobra mensal de quem pergunta. */
export function calculate(q: string, raw: string, data: FinanceData, today: DateISO, mine: () => { invested: Cents; pace: Cents }): AssistantAnswer | null {
  if (!/\d|\b(mil|milhao|milhoes|cem|cento)\b/.test(q) || /\b(gastei|paguei|recebi|ganhei)\b/.test(q)) return null;
  const pct = /(\d+(?:[.,]\d+)?)\s*% (?:de|do|da|dos) (?!cdi)/.exec(plain(raw));
  const base = pct && parseAmounts(raw.slice(raw.indexOf('%') + 1))[0]?.value;
  if (pct && base && !/\b(rend|financ|emprest|invest)\w*/.test(q)) {
    const part = roundCents((base * Number(pct[1].replace(',', '.'))) / 100);
    return { general: true, text: `${pct[1].replace('.', ',')}% de ${money(base)} são **${money(part)}**. Com desconto, ficam ${money(base - part)}. Com acréscimo, ${money(base + part)}.` };
  }
  const advice = /\b(onde|como|melhor|vale a pena|devo|posso)\b/.test(q);
  const draws = /\b(tir(o|ar|ando|asse|aria)|sac(o|ar|ando|asse|aria)|retir\w*|gast(o|ar|ando|asse|aria)|us(ar|ando)|viv(er|endo)|receb(er|endo))\b/.test(q);
  const loanTalk = /\b(financi\w*|emprestimos?|parcelas?|dividas?)\b/.test(q);
  if (!loanTalk && (/\b(dur(a|am|ar|aria|ariam|aram)|acab(a|am|ar|aria))\b/.test(q) || (draws && /\bquanto tempo\b/.test(q) && !/\b(juntar|ter|chegar|alcancar|guard\w*)\b/.test(q)))) {
    const a = lasting(q, raw, data, today, mine().invested);
    if (a) return a;
  }
  if (!loanTalk && /\bquanto\b.*\b(tirar|sacar|retirar|tiro|saco|retiro)\b.*\b(por mes|ao mes|todo mes|mensal\w*)\b/.test(q)) {
    const a = monthlyFrom(raw, data, today);
    if (a) return a;
  }
  if (/\bviver (de|so de|com) (renda|juros|dividendos|investimentos?)\b|\brenda passiva\b|\brenda (mensal )?de\b|\b(para|me) aposentar\b/.test(q)) {
    const { invested, pace } = mine();
    return incomeForLife(raw, data, today, invested, pace);
  }
  if (/\b(financi\w*|emprestimos?|parcelas?|parcelar|parcelado|prestac\w*)\b/.test(q) && !/\bposso\b|\bminhas?\b|\bmeus?\b/.test(q)) return financing(q, raw);
  if (/\b(val(e|em|er|era|erao|eria|endo)|poder de compra)\b/.test(q) && !/\bvale a pena\b/.test(q)) return worth(raw, data, today);
  const goal = /\bpreciso\b|\bpara (eu )?(ter|chegar|alcancar|atingir|juntar|conseguir)\b|\bquanto tempo\b/.test(q);
  const grows = /\brend\w*\b|\bquanto\b.*\b(vira|viram|terei|teria|vou ter|da|daria|fica|ficaria)\b|\b(da|vira|fica) quanto\b|\bjuros compostos\b/.test(q);
  const saves = /\b(invest|aplic|guard|deposit|junt|poup|economiz)\w*\b/.test(q) && (parseMonths(raw) !== null || parseAmounts(raw).some((a) => a.monthly));
  if (!goal && (grows || (saves && !advice))) return yields(q, raw, data, today);
  return null;
}
