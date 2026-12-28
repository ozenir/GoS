import type { Transaction } from '@/core';

import { choose } from '../components/Feedback';

/** Pergunta antes de apagar; em compras parceladas oferece apagar só esta parcela ou todas. */
export async function askRemoval(t: Transaction): Promise<{ whole: boolean } | null> {
  const many = t.installment && t.installment.total > 1;
  const answer = await choose({
    title: 'Excluir movimentação?',
    message: many
      ? `Esta é a parcela ${t.installment!.number} de ${t.installment!.total} de “${t.merchant || t.description}”.`
      : `“${t.merchant || t.description}” sai do seu histórico e os saldos são recalculados.`,
    confirmLabel: many ? 'Excluir só esta parcela' : 'Excluir',
    altLabel: many ? 'Excluir todas as parcelas' : undefined,
    destructive: true,
  });
  return answer === null ? null : { whole: answer === 'alt' };
}
