import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { chartSlots, useCategoryTotals, type Period } from '@/core';

import { Donut } from '../charts';
import { Card, MoreLink, SectionHeader } from '../components/Card';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { Money, useMoney } from '../money';
import { font, radius, space, useLayout, useTheme } from '../theme';

const MAX = 5;

/** Rosca de categorias: tocar na fatia ou na legenda destaca e mostra o valor no centro. */
export function CategoryDonut({ period }: { period: Period }) {
  const totals = useCategoryTotals(period, 'despesa');
  const [active, setActive] = useState<string | null>(null);
  const { cat, c } = useTheme();
  const { width, bigText } = useLayout();
  const { pct } = useMoney();
  const total = totals.reduce((s, x) => s + x.total, 0);
  const head = totals.length > MAX + 1 ? totals.slice(0, MAX) : totals;
  const tail = totals.slice(head.length);
  const slots = chartSlots(head.map((x) => x.category));
  const parts = head.map((x) => ({ key: x.category.id, label: x.category.name, value: x.total, color: cat(slots.get(x.category.id)!) }));
  if (tail.length) parts.push({ key: '__resto', label: 'Demais', value: tail.reduce((s, x) => s + x.total, 0), color: c.muted });
  const current = parts.find((p) => p.key === active);
  const pick = (k: string) => { haptic.select(); setActive((a) => (a === k ? null : k)); };
  const size = Math.min(200, Math.max(148, (Math.min(width, 440) - 96) * 0.45));
  const stacked = bigText || width < 350;
  return (
    <Card>
      <SectionHeader title="Gastos por categoria" right={<MoreLink href="/orcamento" label="Orçamento" />} />
      {parts.length === 0 ? (
        <Txt variant="callout" tone="secondary" align="center" style={{ paddingVertical: space.xxl }}>Nenhum gasto neste período.</Txt>
      ) : (
        <View style={{ flexDirection: stacked ? 'column' : 'row', alignItems: 'center', gap: stacked ? space.lg : space.sm, marginTop: space.xl }}>
          <Donut
            parts={parts}
            size={size}
            thickness={size * 0.2}
            active={active}
            onPick={pick}
            summary={`Gastos por categoria: ${parts.map((p) => `${p.label} ${pct(p.value / total, 0)}`).join(', ')}.`}>
            <Txt variant="micro" tone="secondary" align="center" numberOfLines={1} maxFontSizeMultiplier={1}>{current?.label ?? 'Total'}</Txt>
            <Money value={current?.value ?? total} means="despesa" compact variant="sub" align="center" maxFontSizeMultiplier={1} style={{ width: '100%', fontFamily: font.bold }} />
          </Donut>
          <View style={{ flex: stacked ? undefined : 1, width: stacked ? '100%' : undefined, minWidth: 0 }}>
            {parts.map((p) => (
              <Press
                key={p.key}
                accessibilityLabel={`${p.label}, ${pct(p.value / total)}`}
                accessibilityState={{ selected: active === p.key }}
                onPress={() => pick(p.key)}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 36, paddingHorizontal: 6, borderRadius: radius.sm, backgroundColor: active === p.key ? c.fill : 'transparent' }}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: p.color }} />
                <Txt variant="sub" numberOfLines={2} style={{ flex: 1 }}>{p.label}</Txt>
                <Txt variant="sub" tone="secondary" tabular>{pct(p.value / total, 0)}</Txt>
              </Press>
            ))}
          </View>
        </View>
      )}
      {current && current.key !== '__resto' ? (
        <View style={{ alignItems: 'flex-end', marginTop: space.md }}>
          <MoreLink label={`Ver ${current.label.toLowerCase()}`} a11y={`Ver movimentações de ${current.label}`} onPress={() => router.navigate({ pathname: '/movimentacoes', params: { categoria: current.key } })} />
        </View>
      ) : null}
    </Card>
  );
}
