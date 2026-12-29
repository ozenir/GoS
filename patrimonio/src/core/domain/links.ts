import type { Cents, DateISO, Debt, FinanceData, ID, Investment, MonthISO, Transaction } from '../types';
import { reviseInvestment } from './investments';

/**
 * Transações que também movem um ativo ou uma dívida. O vínculo vive em `externalId`, para que
 * excluir a transação desfaça o efeito e o patrimônio continue fechando.
 */
export const contributionId = (investmentId: ID, unique: ID): string => `aporte:${investmentId}:${unique}`;
export const debtPaymentId = (debtId: ID, month: MonthISO, principal: Cents): string => `divida:${debtId}:${month}:${principal}`;

const isPart = (t: Transaction, prefix: string) => t.externalId?.startsWith(prefix) ?? false;
/** Lançamentos cujo valor não pode mudar sem desfazer o vínculo. */
export const isLinked = (t: Transaction): boolean =>
  t.source === 'manual' && (isPart(t, 'aporte:') || isPart(t, 'divida:') || isPart(t, 'fatura:'));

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

export const moveInvestment = (i: Investment, amount: Cents, today: DateISO): Investment =>
  reviseInvestment(i, { ...i, invested: Math.max(0, i.invested + amount), currentValue: Math.max(0, i.currentValue + amount) }, today);

/** Investimentos e dívidas depois de desfazer os lançamentos removidos. */
export function undoLinks(data: Pick<FinanceData, 'investments' | 'debts'>, removed: readonly Transaction[], today: DateISO) {
  let { investments, debts } = data;
  for (const t of removed) {
    if (!isLinked(t)) continue;
    const [kind, id, , principal] = t.externalId!.split(':');
    if (kind === 'aporte') investments = investments.map((i) => (i.id === id ? moveInvestment(i, -t.amount, today) : i));
    if (kind === 'divida') debts = debts.map((d) => (d.id === id ? settleDebt(d, -Number(principal), -1) : d));
  }
  return { investments, debts };
}
