import type { Cents, DateISO, Investment } from '../types';
import { ACCRUAL_CLASSES } from './categories';
import { monthOf } from './dates';

/**
 * Investimento cadastrado à mão. Aplicação do mês atual conta como aporte; posição antiga entra como saldo
 * de abertura, porque o caminho dela até aqui é desconhecido e não deve virar rentabilidade de um mês só.
 */
export function openInvestment(inv: Omit<Investment, 'history'> & { history?: Investment['history'] }, today: DateISO): Investment {
  if (inv.history?.length) return inv as Investment;
  const month = monthOf(today);
  const fresh = monthOf(inv.startDate) >= month;
  const gain = inv.currentValue - inv.invested;
  return {
    ...inv,
    history: [{
      month, value: inv.currentValue, contribution: fresh ? inv.invested : 0,
      income: fresh && ACCRUAL_CLASSES.includes(inv.assetClass) ? gain : 0,
    }],
  };
}

/** Reflete no histórico do mês uma mudança de valor atual ou de total aplicado. */
export function reviseInvestment(before: Investment, after: Investment, today: DateISO, contribution: Cents = after.invested - before.invested): Investment {
  if (after.history !== before.history) return after;
  const delta = after.currentValue - before.currentValue;
  if (contribution === 0 && delta === 0) return after;
  const month = monthOf(today);
  const cur = before.history.find((h) => h.month === month) ?? { month, value: before.currentValue, contribution: 0, income: 0 };
  // Em renda fixa a diferença é juro; em renda variável é preço, que sai por diferença.
  const income = ACCRUAL_CLASSES.includes(after.assetClass) ? delta - contribution : 0;
  const next = { month, value: after.currentValue, contribution: cur.contribution + contribution, income: cur.income + income };
  return { ...after, history: [...before.history.filter((h) => h.month !== month), next].sort((a, b) => (a.month < b.month ? -1 : 1)) };
}

/** A pessoa corrigiu o total aplicado ou a data, sem informar outro valor: não houve aporte, nem ganho ou perda. */
export function correctInvestment(before: Investment, after: Investment, today: DateISO): Investment {
  const cost = (i: Investment) => i.invested - (i.flows ?? []).reduce((s, f) => s + (f.cost === undefined ? f.amount : -f.cost), 0);
  const [first, ...rest] = before.history;
  // O valor guardado é o próprio total aplicado: os dois mudam juntos.
  if (!before.valuedAt && before.currentValue === cost(before) && !rest.length) {
    const fixed = { ...after, currentValue: Math.max(0, cost(after)) };
    return { ...fixed, history: openInvestment({ ...fixed, invested: fixed.currentValue, history: undefined }, today).history };
  }
  if (first && first.contribution === before.invested && first.contribution !== 0) {
    const change = after.invested - before.invested;
    const income = ACCRUAL_CLASSES.includes(after.assetClass) ? first.income - change : first.income;
    return { ...after, history: [{ ...first, contribution: first.contribution + change, income }, ...rest] };
  }
  return after;
}
