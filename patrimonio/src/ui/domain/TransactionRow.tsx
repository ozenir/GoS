import { memo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { accountName, formatDate, useCategory, useFinance, type Transaction } from '@/core';

import { Divider } from '../components/Card';
import { CategoryTile, type IconName } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt, type Tone } from '../components/Txt';
import { Tag } from '../components/Bits';
import { BankBadge, hasLogo } from './Bank';
import { useAuthor } from './Spaces';
import { MASK_A11Y, meansOf, useMoney } from '../money';
import { font, space, useLayout, useTheme } from '../theme';

export type Flag = 'duplicada' | 'incomum' | 'recorrente';
export const FLAG: Record<Flag, { label: string; icon: IconName; tone: Tone }> = {
  duplicada: { label: 'Possível duplicada', icon: 'copy', tone: 'warning' },
  incomum: { label: 'Valor incomum', icon: 'triangle-alert', tone: 'negative' },
  recorrente: { label: 'Recorrente', icon: 'repeat', tone: 'secondary' },
};

export const TYPE_LABEL = { receita: 'Receita', despesa: 'Despesa', transferencia: 'Transferência' } as const;

export const TransactionRow = memo(function TransactionRow({ t, flags, first, showDate, gutter = space.lg }: { t: Transaction; flags?: Flag[]; first?: boolean; showDate?: boolean; gutter?: number }) {
  const { c } = useTheme();
  const { bigText } = useLayout();
  const { money, hidden, tint } = useMoney();
  const place = useFinance((s) => (t.cardId ? s.cards.find((x) => x.id === t.cardId)?.name : accountName(s.accounts, t.accountId)));
  const bank = useFinance((s) => (t.cardId ? s.cards.find((x) => x.id === t.cardId) : s.accounts.find((x) => x.id === t.accountId))?.institutionId);
  const author = useAuthor(t.id);
  const transfer = t.type === 'transferencia';
  const category = useCategory(t.categoryId).name;
  const income = t.type === 'receita';
  const means = meansOf(t);
  const value = `${income ? '+' : transfer ? '' : '-'}${money(t.amount)}`;
  const title = t.merchant || t.description;
  const about = [
    author,
    showDate ? formatDate(t.date, 'relativa') : null,
    transfer ? 'Transferência' : category,
    t.installment ? `${t.installment.number}/${t.installment.total}` : null,
  ].filter(Boolean).join(' · ');
  const meta = [about, place].filter(Boolean).join(' · ');
  const shown = (flags ?? []).filter((f) => f !== 'recorrente');
  return (
    <View>
      {first ? null : <Divider inset={gutter + 54} />}
      <Press
        to={0.99}
        dim={0.6}
        accessibilityLabel={`${title}, ${TYPE_LABEL[t.type]} de ${hidden ? MASK_A11Y : money(t.amount)}, ${meta}${flags?.length ? `, ${flags.map((f) => FLAG[f].label).join(', ')}` : ''}`}
        accessibilityHint="Abre os detalhes"
        android_ripple={{ color: c.fillPressed }}
        onPress={() => router.push(`/transacao/${t.id}`)}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: gutter, paddingVertical: 11, minHeight: 64 }}>
          <CategoryTile categoryId={t.categoryId} transaction={t} />
          <View style={{ flex: 1, gap: 2 }}>
            <View style={{ flexDirection: bigText ? 'column' : 'row', gap: bigText ? 1 : space.md, alignItems: bigText ? 'flex-start' : 'center' }}>
              <Txt variant="body" numberOfLines={bigText ? 2 : 1} style={{ flex: bigText ? undefined : 1 }}>{title}</Txt>
              <Txt variant="body" tabular tone={transfer ? 'secondary' : 'primary'} color={means && tint(means, t.amount)} style={{ fontFamily: font.semibold }}>{value}</Txt>
            </View>
            {place && hasLogo(bank) ? (
              <View style={{ flexDirection: 'row', flexWrap: bigText ? 'wrap' : 'nowrap', alignItems: 'center' }}>
                <Txt variant="caption" tone="secondary" numberOfLines={1} style={{ flexShrink: 1 }}>{about}</Txt>
                <Txt variant="caption" tone="secondary" style={{ marginHorizontal: 4 }}>·</Txt>
                <BankBadge institutionId={bank} size={14} />
                <Txt variant="caption" tone="secondary" numberOfLines={1} style={{ flexShrink: 1, marginLeft: 5 }}>{place}</Txt>
              </View>
            ) : <Txt variant="caption" tone="secondary" numberOfLines={bigText ? 2 : 1}>{meta}</Txt>}
            {shown.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {shown.map((f) => <Tag key={f} label={FLAG[f].label} tone={FLAG[f].tone} />)}
              </View>
            ) : null}
          </View>
        </View>
      </Press>
    </View>
  );
});
