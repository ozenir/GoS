import type { AssistantAnswer, Cents, DateISO, FinanceData } from '../../types';
import { formatDateAt } from '../format';
import { formatMoney, formatPct, roundCents } from '../money';
import { compoundInterest, financialIndependence, inflation, loan } from '../simulators';
import { ipcaYear, savingsYear } from '../rates';
import { incomeTaxByMonths, LETTER_TAX, LETTER_TAX_FROM } from '../tax';
import { parseAmounts, parseMonths, parseRate, plain } from './parse';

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

function incomeForLife(raw: string, data: FinanceData, invested: Cents, pace: Cents): AssistantAnswer | null {
  const want = parseAmounts(raw)[0]?.value;
  if (!want) return null;
  const f = financialIndependence({ monthlyExpense: want, current: invested, monthly: Math.max(0, pace), annualRealRate: 0.05 });
  return {
    general: true,
    text: `Para receber **${money(want)} por mês** sem gastar o principal, a referência é juntar **${money(f.target)}**. É a regra dos 4%: 25 vezes a despesa de um ano.`,
    own: invested > 0 || pace > 0 ? `Você tem ${money(invested)} investidos, ${formatPct(f.pct, f.pct < 0.1 ? 1 : 0)} do caminho.${f.months ? ` Guardando ${money(Math.max(0, pace))} por mês, chegaria em ${span(f.months)}.` : ''}` : undefined,
    facts: [{ label: 'Renda por mês', value: money(want) }, { label: 'Renda por ano', value: money(want * 12) }, { label: 'Patrimônio necessário', value: money(f.target) }],
    note: 'Supõe rendimento de 5% ao ano acima da inflação. É uma estimativa, não uma garantia.',
    href: '/simuladores/independencia', suggestions: ['O que é independência financeira?', 'Como ter uma renda passiva?', 'Onde investir para o longo prazo?'],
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
  if (/\bviver (de|so de|com) (renda|juros|dividendos|investimentos?)\b|\brenda passiva\b|\brenda (mensal )?de\b|\b(para|me) aposentar\b/.test(q)) {
    const { invested, pace } = mine();
    return incomeForLife(raw, data, invested, pace);
  }
  if (/\b(financi\w*|emprestimos?|parcelas?|parcelar|parcelado|prestac\w*)\b/.test(q) && !/\bposso\b|\bminhas?\b|\bmeus?\b/.test(q)) return financing(q, raw);
  if (/\b(val(e|em|er|era|erao|eria|endo)|poder de compra)\b/.test(q) && !/\bvale a pena\b/.test(q)) return worth(raw, data, today);
  const goal = /\bpreciso\b|\bpara (eu )?(ter|chegar|alcancar|atingir|juntar|conseguir)\b|\bquanto tempo\b/.test(q);
  const grows = /\brend\w*\b|\bquanto\b.*\b(vira|viram|terei|teria|vou ter|da|daria|fica|ficaria)\b|\b(da|vira|fica) quanto\b|\bjuros compostos\b/.test(q);
  const saves = /\b(invest|aplic|guard|deposit|junt|poup|economiz)\w*\b/.test(q) && (parseMonths(raw) !== null || parseAmounts(raw).some((a) => a.monthly));
  if (!goal && (grows || (saves && !advice))) return yields(q, raw, data, today);
  return null;
}
