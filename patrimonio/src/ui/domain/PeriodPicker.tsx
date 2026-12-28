import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { formatDate, usePeriod, useToday, type DateISO, type PeriodKey } from '@/core';

import { Chip } from '../components/Bits';
import { Button } from '../components/Button';
import { Group } from '../components/Card';
import { DateField } from '../components/Form';
import { Sheet } from '../components/Sheet';
import { GUTTER, space } from '../theme';

const OPTIONS: { key: PeriodKey; label: string }[] = [
  { key: 'mes', label: 'Este mês' },
  { key: '7d', label: '7 dias' },
  { key: '3m', label: '3 meses' },
  { key: '6m', label: '6 meses' },
  { key: '12m', label: '12 meses' },
  { key: 'custom', label: 'Personalizado' },
];

export function usePeriodState(initial: PeriodKey = 'mes') {
  const [key, setKey] = useState<PeriodKey>(initial);
  const [custom, setCustom] = useState<{ from: DateISO; to: DateISO } | undefined>();
  const period = usePeriod(key, custom);
  return { period, setKey, setCustom };
}

export type PeriodState = ReturnType<typeof usePeriodState>;

const short = (d: DateISO) => formatDate(d, 'curta').slice(0, 5);
export const periodText = (p: { from: DateISO; to: DateISO }) => `${short(p.from)} a ${short(p.to)}`;

/** Uma única fileira de períodos, que vale para tudo o que vem abaixo. */
export function PeriodPicker({ state, bleed = true }: { state: PeriodState; bleed?: boolean }) {
  const { period, setKey, setCustom } = state;
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState<DateISO>(period.from);
  const [to, setTo] = useState<DateISO>(period.to);
  return (
    <View style={bleed ? { marginHorizontal: -GUTTER } : undefined}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: bleed ? GUTTER : 0, gap: space.sm, paddingVertical: 2 }}>
        {OPTIONS.map((o) => (
          <Chip
            key={o.key}
            label={o.key === 'custom' && period.key === 'custom' ? periodText(period) : o.label}
            icon={o.key === 'custom' ? 'calendar' : undefined}
            selected={period.key === o.key}
            onPress={() => {
              if (o.key !== 'custom') return setKey(o.key);
              setFrom(period.from);
              setTo(period.to);
              setOpen(true);
            }}
          />
        ))}
      </ScrollView>
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title="Período personalizado"
        footer={<Button label="Aplicar" onPress={() => { setCustom({ from, to }); setKey('custom'); setOpen(false); }} />}>
        <Group>
          <DateField first label="De" value={from} max={to} onChange={(d) => d && setFrom(d)} />
          <DateField label="Até" value={to} min={from} max={today} onChange={(d) => d && setTo(d)} />
        </Group>
      </Sheet>
    </View>
  );
}
