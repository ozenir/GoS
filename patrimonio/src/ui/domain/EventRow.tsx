import type { ReactNode } from 'react';
import { View } from 'react-native';

import { formatDate, useCategory, type CalendarEvent } from '@/core';

import { CategoryTile, Tile } from '../components/Icon';
import { Row } from '../components/Rows';
import { meansOf, useMoney } from '../money';
import { useTheme } from '../theme';

export const EVENT: Record<CalendarEvent['type'], string> = { pagar: 'A pagar', receber: 'A receber', aplicacao: 'Aplicação', fatura: 'Fatura', parcela: 'Parcela' };

/** Algo que ainda vai entrar ou sair, com a categoria à vista como no extrato. Fundo próprio, porque a linha desliza. */
export function EventRow({ e, first, gutter, dated, onPress, trailing }: { e: CalendarEvent; first: boolean; gutter?: number; /** Mostra o dia; no calendário ele já está no título. */ dated?: boolean; onPress?: () => void; trailing?: ReactNode }) {
  const { c } = useTheme();
  const { money, say, tint } = useMoney();
  const { name } = useCategory(e.categoryId ?? '');
  const income = e.type === 'receber';
  const category = e.categoryId ? name : undefined;
  const sub = [dated ? formatDate(e.date, 'relativa') : e.done ? 'Concluído' : EVENT[e.type], category === EVENT[e.type] ? undefined : category].filter(Boolean).join(' · ');
  return (
    <View style={{ backgroundColor: c.surface }}>
      <Row
        first={first}
        gutter={gutter}
        leading={e.categoryId ? <CategoryTile categoryId={e.categoryId} transaction={{ type: income ? 'receita' : 'despesa', categoryId: e.categoryId, description: e.title }} size={36} /> : <Tile icon="credit-card" color={c.textSecondary} size={36} />}
        title={e.title}
        sub={sub}
        value={`${income ? '+' : '-'}${money(e.amount)}`}
        valueColor={tint(meansOf({ type: income ? 'receita' : 'despesa', categoryId: e.categoryId })!, e.amount)}
        a11y={`${e.title}, ${sub}, ${income ? 'a receber' : 'a pagar'} ${say(e.amount)}`}
        onPress={onPress}
        trailing={trailing}
      />
    </View>
  );
}
