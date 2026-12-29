import { useState, type ReactNode } from 'react';
import { router } from 'expo-router';

import { formatDate, useFinance, type CalendarEvent, type ScheduledItem } from '@/core';

import { choose, errorMessage, toast } from '../components/Feedback';
import { SwipeRow } from '../components/SwipeRow';
import { type CategoryTarget, ChangeCategorySheet } from './CategoryPicker';
import { RECURRENCE } from './format';
import { fixedCategory } from './linked';
import { askRemoval } from './removal';
import { useViewOnly } from './Spaces';

/** Aplicação tem o próprio tipo de compromisso. */
export const NO_INVESTMENT = new Set(['investimentos']);

/** Em uma série, pergunta se sai só a ocorrência de `date` ou tudo. Devolve se algo foi excluído. */
export async function removeScheduled(item: ScheduledItem, date?: string): Promise<boolean> {
  const { skipScheduled, removeScheduled: remove } = useFinance.getState();
  const series = item.recurrence !== 'nenhuma';
  const one = series && date !== undefined && !item.doneDates.includes(date);
  const answer = await choose({
    title: `Excluir ${item.title}?`,
    message: !series ? 'Sai do calendário e da previsão de saldo.'
      : one ? `Repetição: ${RECURRENCE[item.recurrence].toLowerCase()}. O que já foi pago ou recebido continua no extrato.`
        : 'Todas as próximas saem do calendário. O que já foi pago ou recebido continua no extrato.',
    confirmLabel: one ? `Só a de ${formatDate(date, 'curta').slice(0, 5)}` : 'Excluir',
    altLabel: one ? 'Todas as próximas' : undefined,
    destructive: true,
  });
  if (answer === null) return false;
  if (one && answer !== 'alt') skipScheduled(item.id, date);
  else remove(item.id);
  toast(one && answer !== 'alt' ? 'Excluído só desta vez' : 'Compromisso excluído');
  return true;
}

/**
 * O que se faz com o que ainda vai vencer, igual às movimentações: tocar abre, deslizar mostra Categoria e Excluir.
 * Fatura e parcela de dívida não se excluem aqui, porque são calculadas; tocar leva ao cartão ou à dívida.
 */
export function useEvents(): { open: (e: CalendarEvent) => (() => void) | undefined; swipe: (e: CalendarEvent, row: ReactNode) => ReactNode; sheet: ReactNode } {
  const viewOnly = useViewOnly();
  const [target, setTarget] = useState<CategoryTarget | null>(null);
  const scheduled = useFinance((s) => s.scheduled);
  const transactions = useFinance((s) => s.transactions);
  const recategorize = useFinance((s) => s.recategorize);
  const updateScheduled = useFinance((s) => s.updateScheduled);
  const updateDebt = useFinance((s) => s.updateDebt);
  const removeTransaction = useFinance((s) => s.removeTransaction);

  const open = (e: CalendarEvent) => {
    if (e.transactionId) return () => router.push(`/transacao/${e.transactionId}`);
    if (e.cardId) return () => router.push(`/cartoes/${e.cardId}`);
    if (viewOnly) return undefined;
    if (e.debtId) return () => router.push({ pathname: '/nova/divida', params: { id: e.debtId! } });
    return e.scheduledId ? () => router.push({ pathname: '/nova/compromisso', params: { id: e.scheduledId!, dia: e.date } }) : undefined;
  };
  const attempt = (run: () => Promise<unknown>) => { run().catch((err: unknown) => toast(errorMessage(err))); };

  const swipe = (e: CalendarEvent, row: ReactNode) => {
    if (viewOnly || e.done) return row;
    const categoryId = e.categoryId ?? '';
    const t = transactions.find((x) => x.id === e.transactionId);
    if (t) {
      return (
        <SwipeRow
          onCategory={fixedCategory(t) ? undefined : () => setTarget({ id: e.id, kind: t.type === 'receita' ? 'receita' : 'despesa', categoryId, learnAs: t.merchant || t.description, save: (id, learn) => recategorize(t.id, id, { learn }) })}
          onDelete={() => attempt(async () => { const a = await askRemoval(t); if (a) { removeTransaction(t.id, { wholeInstallmentGroup: a.whole }); toast('Movimentação excluída'); } })}>
          {row}
        </SwipeRow>
      );
    }
    const item = scheduled.find((x) => x.id === e.scheduledId);
    if (item) {
      return (
        <SwipeRow
          onCategory={item.type === 'aplicacao' ? undefined : () => setTarget({
            id: e.id, kind: item.type === 'receber' ? 'receita' : 'despesa', categoryId, without: NO_INVESTMENT, save: (id) => updateScheduled(item.id, { categoryId: id }),
            note: `Vale para “${item.title}” a partir de agora. O que já está no extrato não muda.`,
          })}
          onDelete={() => attempt(() => removeScheduled(item, e.date))}>
          {row}
        </SwipeRow>
      );
    }
    if (!e.debtId) return row;
    const debtId = e.debtId;
    return <SwipeRow onCategory={() => setTarget({ id: e.id, kind: 'despesa', categoryId, without: NO_INVESTMENT, note: `Vale para as próximas parcelas de “${e.title}”. O que já está no extrato não muda.`, save: (id) => updateDebt(debtId, { categoryId: id }) })}>{row}</SwipeRow>;
  };
  return { open, swipe, sheet: <ChangeCategorySheet target={target} onClose={() => setTarget(null)} /> };
}
