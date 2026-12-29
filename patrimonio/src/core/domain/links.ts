import type { Cents, DateISO, Debt, FinanceData, ID, Investment, MonthISO, Transaction } from '../types';
import { reviseInvestment } from './investments';
import { yieldOf } from './yield';

/**
 * Transações que também movem um ativo ou uma dívida. O vínculo vive em `externalId`, para que
 * excluir a transação desfaça o efeito e o patrimônio continue fechando.
 */
export const withdrawalId = (investmentId: ID, unique: ID, cost: Cents): string => `resgate:${investmentId}:${unique}:${cost}`;
export const contributionId = (investmentId: ID, unique: ID): string => `aporte:${investmentId}:${unique}`;
export const debtPaymentId = (debtId: ID, month: MonthISO, principal: Cents): string => `divida:${debtId}:${month}:${principal}`;

const isPart = (t: Transaction, prefix: string) => t.externalId?.startsWith(prefix) ?? false;
/** Lançamentos cujo valor não pode mudar sem desfazer o vínculo. */
export const isLinked = (t: Transaction): boolean =>
  t.source === 'manual' && (isPart(t, 'aporte:') || isPart(t, 'resgate:') || isPart(t, 'divida:') || isPart(t, 'fatura:'));

/** Só a parcela de uma dívida pode trocar de categoria: a do aporte e a da fatura dizem como elas são contadas. */
export const hasFixedCategory = (t: Transaction): boolean => isLinked(t) && !isPart(t, 'divida:');

export const debtPaidIn = (transactions: readonly Transaction[], debtId: ID, month: MonthISO): boolean =>
  transactions.some((t) => isPart(t, `divida:${debtId}:${month}:`));

/** Separa a parcela em juros e amortização. A última parcela quita só o que falta. */
export function splitDebtPayment(debt: Debt): { amount: Cents; interest: Cents; principal: Cents } {
  const interest = Math.round(debt.balance * debt.monthlyRate);
  const amount = Math.min(debt.monthlyPayment, debt.balance + interest);
  return { amount, interest, principal: amount - interest };
}

export const settleDebt = (d: Debt, principal: Cents, installments: 1 | -1): Debt => {
  const balance = Math.max(0, d.balance - principal);
  return { ...d, balance, remainingInstallments: balance === 0 ? 0 : Math.max(0, d.remainingInstallments - installments) };
};

/** Entra (ou sai, se negativo) dinheiro do ativo. `cost`: quanto isso muda o total aplicado; no resgate, só a parte que não é ganho. */
export const moveInvestment = (i: Investment, amount: Cents, today: DateISO, cost: Cents = amount): Investment =>
  reviseInvestment(i, { ...i, invested: Math.max(0, i.invested + cost), currentValue: Math.max(0, i.currentValue + amount) }, today, amount);

/** Desfaz um aporte ou resgate. Se o ativo rende pela taxa, basta tirar o movimento; se o valor já foi atualizado depois, ajusta o que está guardado. */
function undoMove(i: Investment, t: Transaction, unique: ID, cost: Cents, today: DateISO): Investment {
  const back = t.type === 'receita' ? t.amount : -t.amount;
  const paid = t.type === 'receita' ? cost : -t.amount;
  if (i.flows?.some((f) => f.id === unique)) return { ...i, invested: Math.max(0, i.invested + paid), flows: i.flows.filter((f) => f.id !== unique) };
  return moveInvestment(i, back, yieldOf(i) ? i.valuedAt ?? t.date : today, paid);
}

/** Investimentos e dívidas depois de desfazer os lançamentos removidos. */
export function undoLinks(data: Pick<FinanceData, 'investments' | 'debts'>, removed: readonly Transaction[], today: DateISO) {
  let { investments, debts } = data;
  for (const t of removed) {
    if (!isLinked(t)) continue;
    const [kind, id, unique, principal] = t.externalId!.split(':');
    if (kind === 'aporte' || kind === 'resgate') investments = investments.map((i) => (i.id === id ? undoMove(i, t, unique, Number(principal), today) : i));
    if (kind === 'divida') debts = debts.map((d) => (d.id === id ? settleDebt(d, -Number(principal), -1) : d));
  }
  return { investments, debts };
}
