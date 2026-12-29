import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { formatDate, makePeriod, monthPeriod, movePeriod, periodName, useFirstDate, usePeriod, useToday, yearPeriod, type DateISO, type Period, type PeriodKey } from '@/core';

import { Chip, Segmented } from '../components/Bits';
import { Button } from '../components/Button';
import { Group } from '../components/Card';
import { Arrow, DateField, MonthGrid, RangePicker } from '../components/Dates';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { elevation, GUTTER, radius, space, useTheme } from '../theme';

/** Os períodos que vão até hoje guardam só o nome, para acompanhar a virada do dia. */
export function usePeriodState(initial: PeriodKey = 'mes') {
  const [chosen, set] = useState<{ key: PeriodKey; from?: DateISO; to?: DateISO }>({ key: initial });
  const period = usePeriod(chosen.key, chosen.from && chosen.to ? { from: chosen.from, to: chosen.to } : undefined);
  return { period, set: (p: Period) => set(p.key === 'custom' ? p : { key: p.key }) };
}
export type PeriodState = ReturnType<typeof usePeriodState>;

const short = (d: DateISO) => formatDate(d, 'curta').slice(0, 5);
/** 01/12 a 29/12, com o ano quando não é o atual. */
export const periodDates = (p: Period, today: DateISO) => (p.from.slice(0, 4) === today.slice(0, 4) ? `${short(p.from)} a ${short(p.to)}` : `${formatDate(p.from, 'curta')} a ${formatDate(p.to, 'curta')}`);

const CHIPS: { key: Exclude<PeriodKey, 'custom'>; label: string }[] = [
  { key: 'mes', label: 'Este mês' }, { key: '7d', label: '7 dias' }, { key: '3m', label: '3 meses' }, { key: '6m', label: '6 meses' }, { key: '12m', label: '12 meses' },
];

/** Só no Início, a pedido de quem usa: os períodos em uma fileira de botões, a um toque. Nas outras telas, `PeriodPicker`. */
export function PeriodChips({ state: { period, set } }: { state: PeriodState }) {
  const today = useToday();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(period.from);
  const [to, setTo] = useState(period.to);
  const custom = period.key === 'custom';
  return (
    <View style={{ marginHorizontal: -GUTTER }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm, paddingVertical: 2 }}>
        {CHIPS.map((o) => <Chip key={o.key} label={o.label} selected={period.key === o.key} onPress={() => set(makePeriod(o.key, today))} />)}
        <Chip label={custom ? periodDates(period, today) : 'Personalizado'} icon="calendar" selected={custom} onPress={() => { setFrom(period.from); setTo(period.to); setOpen(true); }} />
      </ScrollView>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Período personalizado" footer={<Button label="Aplicar" onPress={() => { set({ key: 'custom', from, to }); setOpen(false); }} />}>
        <Group>
          <DateField first label="De" value={from} max={to} onChange={(d) => d && setFrom(d)} />
          <DateField label="Até" value={to} min={from} max={today} onChange={(d) => d && setTo(d)} />
        </Group>
      </Sheet>
    </View>
  );
}

/** Uma única barra de período, que vale para tudo o que vem abaixo: setas para o vizinho, e o nome abre as opções. */
export function PeriodPicker({ state }: { state: PeriodState }) {
  const { c, isDark } = useTheme();
  const today = useToday();
  const first = useFirstDate();
  const [open, setOpen] = useState(false);
  const [ranging, setRanging] = useState(false);
  const { period, set } = state;
  const next = movePeriod(period, 1, today);
  const prev = period.from > first ? movePeriod(period, -1, today) : null;
  const name = periodName(period, today);
  return (
    <>
      <View style={[{ flexDirection: 'row', alignItems: 'center', backgroundColor: c.surface, borderRadius: radius.lg, borderCurve: 'continuous', paddingHorizontal: 4 }, elevation(c, isDark, 1)]}>
        <Arrow dir={-1} label="Período anterior" disabled={!prev} onPress={() => prev && set(prev)} />
        <Press accessibilityLabel={`Período: ${name}. Trocar`} feedback="select" onPress={() => setOpen(true)} style={{ flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Txt variant="headline" numberOfLines={1} accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>{name}</Txt>
            <Icon name="chevron-down" size={16} color={c.textSecondary} strokeWidth={2.2} />
          </View>
          <Txt variant="caption" tone="secondary" tabular>{periodDates(period, today)}</Txt>
        </Press>
        <Arrow dir={1} label="Próximo período" disabled={!next} onPress={() => next && set(next)} />
      </View>
      <Sheet visible={open} onClose={() => setOpen(false)} title="Período" footer={ranging ? <Button label={`Ver ${name.charAt(0).toLowerCase()}${name.slice(1)}`} onPress={() => setOpen(false)} /> : undefined}>
        <PeriodPanel key={String(open)} state={state} onDone={() => setOpen(false)} onRange={setRanging} />
      </Sheet>
    </>
  );
}

/** Atalhos, um mês ou um intervalo, tudo no mesmo lugar. Sem `onDone`, faz parte de uma folha maior. */
export function PeriodPanel({ state: { period, set }, onDone, onRange }: { state: PeriodState; onDone?: () => void; onRange?: (on: boolean) => void }) {
  const { c } = useTheme();
  const today = useToday();
  const first = useFirstDate();
  const month = today.slice(0, 7);
  const whole = monthPeriod(period.from.slice(0, 7), today);
  const isMonth = whole.from === period.from && whole.to === period.to;
  const quick: [string, Period][] = [
    ['Este mês', makePeriod('mes', today)], ['Mês passado', movePeriod(makePeriod('mes', today), -1, today)!], ['7 dias', makePeriod('7d', today)],
    ['3 meses', makePeriod('3m', today)], ['6 meses', makePeriod('6m', today)], ['12 meses', makePeriod('12m', today)], ['Este ano', yearPeriod(Number(today.slice(0, 4)), today)],
  ];
  const same = (p: Period) => p.key === period.key && p.from === period.from && p.to === period.to;
  const [mode, setMode] = useState<'mes' | 'intervalo'>(isMonth || quick.some(([, p]) => same(p)) ? 'mes' : 'intervalo');
  useEffect(() => onRange?.(mode === 'intervalo'), [mode, onRange]);
  const pick = (p: Period) => { set(p); onDone?.(); };
  return (
    <View style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        {quick.map(([label, p]) => <Chip key={label} label={label} selected={same(p)} onPress={() => pick(p)} />)}
      </View>
      <Segmented label="Escolher por" value={mode} onChange={setMode} options={[{ value: 'mes', label: 'Mês' }, { value: 'intervalo', label: 'Intervalo' }]} />
      {mode === 'mes' ? (
        <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.sm }}>
          <MonthGrid value={isMonth ? period.from.slice(0, 7) : undefined} min={first.slice(0, 7)} max={month} onPick={(m) => pick(monthPeriod(m, today))} />
        </View>
      ) : (
        <RangePicker from={period.from} to={period.to} max={today} onChange={(r) => set({ key: 'custom', ...r })} />
      )}
    </View>
  );
}
