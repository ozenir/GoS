import { useState, type ReactNode } from 'react';
import { Keyboard, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeInLeft, FadeInRight, runOnJS } from 'react-native-reanimated';

import { formatDate, formatMonth, useToday, type DateISO, type MonthISO } from '@/core';

import { font, radius, space, useTheme } from '../theme';
import { haptic } from '../haptics';
import { Chip } from './Bits';
import { Button } from './Button';
import { FieldShell } from './Form';
import { Icon } from './Icon';
import { Press } from './Press';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

const pad = (n: number) => String(n).padStart(2, '0');
/** Dezembro 2026 */
const monthTitle = (m: MonthISO) => cap(formatMonth(m, 'longo').replace(' de ', ' '));
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const WEEKDAYS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const CELL = `${100 / 7}%` as const;

export function monthGrid(month: MonthISO): (DateISO | null)[] {
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const count = new Date(y, m, 0).getDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)];
}

export const shiftMonth = (month: MonthISO, by: number): MonthISO => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};
/** O mesmo dia `by` meses depois, ou o último do mês quando ele não existe lá. */
const shiftDate = (d: DateISO, by: number): DateISO => {
  const month = shiftMonth(d.slice(0, 7), by);
  const last = monthGrid(month).at(-1)!;
  const same = `${month}-${d.slice(8)}`;
  return same > last ? last : same;
};
const shiftDay = (d: DateISO, by: number): DateISO => {
  const [y, m, day] = d.split('-').map(Number);
  const x = new Date(y, m - 1, day + by, 12);
  return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}`;
};

export function Arrow({ dir, label, disabled, onPress, size = 44 }: { dir: -1 | 1; label: string; disabled?: boolean; onPress: () => void; size?: number }) {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel={label} disabled={disabled} feedback="select" onPress={onPress} hitSlop={{ top: (44 - size) / 2, bottom: (44 - size) / 2 }} style={{ width: 44, height: size, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
      <Icon name={dir < 0 ? 'chevron-left' : 'chevron-right'} size={22} color={c.text} strokeWidth={1.9} />
    </Press>
  );
}

// ───────────── Mês ─────────────

interface MonthLimits { min?: MonthISO; max?: MonthISO }

/** Doze meses de um ano à vista: qualquer mês fica a dois toques. */
export function MonthGrid({ value, onPick, min, max }: MonthLimits & { value?: MonthISO; onPick: (m: MonthISO) => void }) {
  const { c } = useTheme();
  const current = useToday().slice(0, 7);
  const [year, setYear] = useState(Number((value ?? current).slice(0, 4)));
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Arrow dir={-1} label="Ano anterior" disabled={min !== undefined && `${year - 1}-12` < min} onPress={() => setYear(year - 1)} />
        <Txt variant="headline" tabular accessibilityLiveRegion="polite">{year}</Txt>
        <Arrow dir={1} label="Próximo ano" disabled={max !== undefined && `${year + 1}-01` > max} onPress={() => setYear(year + 1)} />
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingVertical: space.xs }}>
        {Array.from({ length: 12 }, (_, i) => `${year}-${pad(i + 1)}`).map((m) => {
          const on = m === value;
          const off = (min !== undefined && m < min) || (max !== undefined && m > max);
          return (
            <View key={m} style={{ width: '33.333%', padding: 4 }}>
              <Press
                accessibilityLabel={`${formatMonth(m, 'longo')}${m === current ? ', mês atual' : ''}`}
                accessibilityState={{ selected: on }}
                disabled={off}
                feedback="select"
                onPress={() => onPick(m)}
                style={{ minHeight: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : c.fill, borderWidth: 1.4, borderColor: m === current && !on ? c.accent : 'transparent', opacity: off ? 0.35 : 1 }}>
                <Txt variant="callout" tone={on ? 'onInk' : 'primary'} maxFontSizeMultiplier={1.3} style={{ fontFamily: font.semibold }}>{cap(formatMonth(m, 'longo').split(' ')[0].slice(0, 3))}</Txt>
              </Press>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Setas para o mês vizinho; tocar no nome abre os doze meses, ou faz o que `onTitle` disser. */
export function MonthNav({ month, onChange, min, max, onTitle, open }: MonthLimits & { month: MonthISO; onChange: (m: MonthISO) => void; onTitle?: () => void; open?: boolean }) {
  const { c } = useTheme();
  const current = useToday().slice(0, 7);
  const [picking, setPicking] = useState(false);
  const allowed = (m: MonthISO) => (min === undefined || m >= min) && (max === undefined || m <= max);
  const go = (m: MonthISO) => { setPicking(false); onChange(m); };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Arrow dir={-1} label="Mês anterior" disabled={!allowed(shiftMonth(month, -1))} onPress={() => onChange(shiftMonth(month, -1))} />
      <Press accessibilityLabel={`${formatMonth(month, 'longo')}. Escolher outro mês`} accessibilityState={onTitle ? { expanded: !!open } : undefined} feedback="select" onPress={onTitle ?? (() => setPicking(true))} style={{ flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.sm }}>
        <Txt variant="headline" accessibilityLiveRegion="polite" numberOfLines={1}>{monthTitle(month)}</Txt>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={17} color={c.textSecondary} strokeWidth={2.2} />
      </Press>
      <Arrow dir={1} label="Próximo mês" disabled={!allowed(shiftMonth(month, 1))} onPress={() => onChange(shiftMonth(month, 1))} />
      {onTitle ? null : (
        <Sheet visible={picking} onClose={() => setPicking(false)} title="Escolher mês" footer={month !== current && allowed(current) ? <Button kind="secondary" label="Ir para o mês atual" onPress={() => go(current)} /> : undefined}>
          <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.sm }}><MonthGrid value={month} min={min} max={max} onPick={go} /></View>
        </Sheet>
      )}
    </View>
  );
}

/** Deslizar para os lados troca o mês; na vertical, a tela rola como sempre. */
export function MonthSwipe({ month, onChange, min, max, children }: MonthLimits & { month: MonthISO; onChange: (m: MonthISO) => void; children: ReactNode }) {
  const { reduceMotion } = useTheme();
  const [shown, setShown] = useState({ month, back: false });
  if (shown.month !== month) setShown({ month, back: month < shown.month });
  const move = (dir: -1 | 1) => {
    const to = shiftMonth(month, dir);
    if ((min !== undefined && to < min) || (max !== undefined && to > max)) return;
    haptic.select();
    onChange(to);
  };
  const pan = usePanGesture({
    activeOffsetX: [-18, 18],
    failOffsetY: [-14, 14],
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > 48 || Math.abs(e.velocityX) > 500) runOnJS(move)(e.translationX > 0 ? -1 : 1);
    },
  });
  return (
    <GestureDetector gesture={pan} touchAction="pan-y">
      <View collapsable={false} style={{ overflow: 'hidden' }}>
        <Animated.View key={month} entering={reduceMotion ? undefined : (shown.back ? FadeInLeft : FadeInRight).duration(190)}>{children}</Animated.View>
      </View>
    </GestureDetector>
  );
}

// ───────────── Dia e intervalo ─────────────

interface DayLimits { min?: DateISO; max?: DateISO }

/** Um dia ou, com `range`, o começo e o fim no mesmo calendário. */
function Calendar({ range, onPick, min, max, start }: DayLimits & { range: { from?: DateISO; to?: DateISO }; onPick: (d: DateISO) => void; start?: DateISO }) {
  const { c } = useTheme();
  const today = useToday();
  const [month, setMonth] = useState((start || today).slice(0, 7));
  const [months, setMonths] = useState(false);
  const limits = { min: min?.slice(0, 7), max: max?.slice(0, 7) };
  const { from, to = from } = range;
  const current = today.slice(0, 7);
  const canReturn = month !== current && (!limits.min || current >= limits.min) && (!limits.max || current <= limits.max);
  return (
    <View style={{ backgroundColor: c.surface, borderRadius: radius.xl, padding: space.sm }}>
      {months ? (
        <>
          <Press accessibilityLabel="Voltar aos dias" feedback="select" onPress={() => setMonths(false)} style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Txt variant="headline">{monthTitle(month)}</Txt>
            <Icon name="chevron-up" size={17} color={c.textSecondary} strokeWidth={2.2} />
          </Press>
          <MonthGrid value={month} {...limits} onPick={(m) => { setMonth(m); setMonths(false); }} />
        </>
      ) : (
        <>
          <MonthNav month={month} onChange={setMonth} {...limits} onTitle={() => setMonths(true)} />
          <View style={{ flexDirection: 'row' }}>
            {WEEKDAYS.map((d, i) => <View key={i} aria-hidden style={{ width: CELL, alignItems: 'center', paddingVertical: 6 }}><Txt variant="micro" tone="tertiary">{d}</Txt></View>)}
          </View>
          <MonthSwipe month={month} onChange={setMonth} {...limits}>
            {/* Seis semanas sempre: a folha não muda de altura ao trocar de mês. */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignContent: 'flex-start', minHeight: 44 * 6 }}>
              {monthGrid(month).map((d, i) => {
                if (!d) return <View key={`v${i}`} style={{ width: CELL, height: 44 }} />;
                const off = (min !== undefined && d < min) || (max !== undefined && d > max);
                const on = d === from || d === to;
                const inside = !!from && !!to && from < to && d >= from && d <= to;
                return (
                  <View key={d} style={{ width: CELL, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    {inside ? <View style={{ position: 'absolute', top: 4, bottom: 4, left: d === from ? '50%' : 0, right: d === to ? '50%' : 0, backgroundColor: c.accentSoft }} /> : null}
                    <Press
                      accessibilityLabel={`${formatDate(d, 'longa')}${d === today ? ', hoje' : ''}`}
                      accessibilityState={{ selected: on || inside }}
                      disabled={off}
                      feedback="select"
                      onPress={() => onPick(d)}
                      hitSlop={3}
                      style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent', borderWidth: d === today && !on ? 1.4 : 0, borderColor: c.accent, opacity: off ? 0.3 : 1 }}>
                      <Txt variant="callout" tone={on ? 'onInk' : 'primary'} tabular maxFontSizeMultiplier={1.2}>{Number(d.slice(8))}</Txt>
                    </Press>
                  </View>
                );
              })}
            </View>
          </MonthSwipe>
          <View style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
            {canReturn ? <Press accessibilityLabel="Voltar ao mês atual" onPress={() => setMonth(current)} hitSlop={6} style={{ paddingHorizontal: space.lg, minHeight: 36, justifyContent: 'center' }}><Txt variant="sub" tone="link" style={{ fontFamily: font.semibold }}>Voltar ao mês atual</Txt></Press> : null}
          </View>
        </>
      )}
    </View>
  );
}

/** O primeiro toque marca o começo e o segundo, o fim. Tocar de novo recomeça. */
export function RangePicker({ from, to, onChange, min, max }: DayLimits & { from: DateISO; to: DateISO; onChange: (r: { from: DateISO; to: DateISO }) => void }) {
  const { c } = useTheme();
  const [first, setFirst] = useState<DateISO | null>(null);
  const pick = (d: DateISO) => {
    if (!first) { setFirst(d); return; }
    setFirst(null);
    onChange(d < first ? { from: d, to: first } : { from: first, to: d });
  };
  const box = (label: string, value: string, on: boolean) => (
    <View accessible accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, backgroundColor: c.surface, borderRadius: radius.lg, borderWidth: 1.6, borderColor: on ? c.accent : 'transparent', paddingVertical: 9, paddingHorizontal: space.md }}>
      <Txt variant="caption" tone="secondary">{label}</Txt>
      <Txt variant="callout" tabular style={{ fontFamily: font.semibold }}>{value}</Txt>
    </View>
  );
  return (
    <View style={{ gap: space.md }}>
      <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', gap: space.sm }}>
        {box('De', formatDate(first ?? from, 'curta'), !first)}
        {box('Até', first ? 'Toque no dia' : formatDate(to, 'curta'), !!first)}
      </View>
      <Calendar range={first ? { from: first } : { from, to }} start={to} onPick={pick} min={min} max={max} />
    </View>
  );
}

const QUICK = {
  passado: (t: DateISO): [string, DateISO][] => [['Hoje', t], ['Ontem', shiftDay(t, -1)], ['Anteontem', shiftDay(t, -2)], ['Há 7 dias', shiftDay(t, -7)]],
  futuro: (t: DateISO): [string, DateISO][] => [['Hoje', t], ['Amanhã', shiftDay(t, 1)], ['Em 7 dias', shiftDay(t, 7)], ['Fim do mês', monthGrid(t.slice(0, 7)).at(-1)!], ['Em 1 mês', shiftDate(t, 1)]],
  prazo: (t: DateISO): [string, DateISO][] => [['6 meses', shiftDate(t, 6)], ['1 ano', shiftDate(t, 12)], ['2 anos', shiftDate(t, 24)], ['3 anos', shiftDate(t, 36)], ['5 anos', shiftDate(t, 60)], ['10 anos', shiftDate(t, 120)]],
};

interface DateFieldProps extends DayLimits {
  label: string;
  value: DateISO | undefined;
  onChange: (d: DateISO | undefined) => void;
  first?: boolean;
  error?: string;
  optional?: boolean;
  /** Atalhos acima do calendário. */
  quick?: keyof typeof QUICK;
  /** Setas na própria linha para o dia vizinho. */
  steps?: boolean;
}

export function DateField({ label, value, onChange, first, min, max, error, optional, quick, steps }: DateFieldProps) {
  const { c } = useTheme();
  const today = useToday();
  const [open, setOpen] = useState(false);
  const shown = value ? cap(formatDate(value, 'relativa')) : optional ? 'Sem data' : 'Escolher';
  const show = () => { Keyboard.dismiss(); setOpen(true); };
  const pick = (d: DateISO | undefined) => { onChange(d); setOpen(false); };
  const allowed = (d: DateISO) => (!min || d >= min) && (!max || d <= max);
  const chips = quick ? QUICK[quick](today).filter(([, d]) => allowed(d)) : [];
  const text = (
    <>
      <Txt variant="body" align="right" tone={value ? 'primary' : 'tertiary'} style={{ flexShrink: 1 }}>{shown}</Txt>
      <Icon name="calendar" size={17} color={c.textTertiary} />
    </>
  );
  const a11y = `${label}: ${value ? formatDate(value, 'longa') : shown}`;
  return (
    <>
      {steps && value ? (
        <FieldShell label={label} first={first} error={error} onFocusField={show}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginRight: -space.md }}>
            <Arrow dir={-1} size={36} label="Dia anterior" disabled={!allowed(shiftDay(value, -1))} onPress={() => onChange(shiftDay(value, -1))} />
            <Press accessibilityLabel={a11y} onPress={show} style={{ flexShrink: 1, minWidth: 96, minHeight: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>{text}</Press>
            <Arrow dir={1} size={36} label="Dia seguinte" disabled={!allowed(shiftDay(value, 1))} onPress={() => onChange(shiftDay(value, 1))} />
          </View>
        </FieldShell>
      ) : (
        <FieldShell label={label} first={first} error={error} a11y={a11y} onPress={show}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8 }}>{text}</View>
        </FieldShell>
      )}
      <Sheet
        visible={open}
        onClose={() => setOpen(false)}
        title={label}
        footer={optional && value ? <Button label="Limpar data" kind="secondary" onPress={() => pick(undefined)} /> : undefined}>
        <View style={{ gap: space.lg }}>
          {chips.length ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>{chips.map(([name, d]) => <Chip key={name} label={name} selected={d === value} onPress={() => pick(d)} />)}</View> : null}
          <Calendar key={String(open)} range={{ from: value }} start={value} min={min} max={max} onPick={pick} />
        </View>
      </Sheet>
    </>
  );
}
