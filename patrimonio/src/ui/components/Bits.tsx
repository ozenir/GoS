import { useEffect, useState, type ReactNode } from 'react';
import { Switch as NativeSwitch, View, type StyleProp, type ViewStyle } from 'react-native';
import { useFinance } from '@/core';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming } from 'react-native-reanimated';

import { font, motion, radius, space, useTheme } from '../theme';
import { Button } from './Button';
import { Card } from './Card';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt, type Tone } from './Txt';

export function Chip({ label, selected, onPress, icon, onClear }: { label: string; selected?: boolean; onPress: () => void; icon?: IconName; onClear?: () => void }) {
  const { c } = useTheme();
  const fg = selected ? c.onInk : c.textSecondary;
  return (
    <Press
      accessibilityLabel={label}
      accessibilityState={{ selected: !!selected }}
      onPress={onPress}
      feedback="select"
      hitSlop={{ top: 4, bottom: 4 }}
      style={{ minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.2, borderColor: selected ? c.ink : c.hairline, backgroundColor: selected ? c.ink : c.surface, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {icon ? <Icon name={icon} size={15} color={fg} strokeWidth={1.9} /> : null}
      <Txt variant="sub" color={fg} maxFontSizeMultiplier={1.3} style={{ fontFamily: font.semibold }}>{label}</Txt>
      {onClear ? (
        <Press accessibilityLabel={`Remover filtro ${label}`} onPress={onClear} hitSlop={12} style={{ marginRight: -4 }}>
          <Icon name="x" size={14} color={fg} strokeWidth={2.2} />
        </Press>
      ) : null}
    </Press>
  );
}

export type SegmentOption<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({ options, value, onChange, label }: { options: SegmentOption<T>[]; value: T; onChange: (v: T) => void; label: string }) {
  const { c, isDark, reduceMotion } = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(0, options.findIndex((o) => o.value === value));
  const cell = (width - 6) / options.length;
  const x = useSharedValue(0);
  useEffect(() => {
    if (cell > 0) x.set(reduceMotion ? index * cell : withSpring(index * cell, motion.gentle));
  }, [cell, index, reduceMotion, x]);
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }] }));
  return (
    <View
      accessibilityRole="tablist"
      accessibilityLabel={label}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flexDirection: 'row', backgroundColor: c.fill, borderRadius: radius.md + 1, padding: 3 }}>
      {width > 0 ? (
        <Animated.View style={[{ position: 'absolute', left: 3, top: 3, bottom: 3, width: cell, borderRadius: radius.md - 2, backgroundColor: isDark ? '#4A4A55' : c.surface, boxShadow: '0px 1px 4px rgba(10,10,30,0.12)' }, thumb]} />
      ) : null}
      {options.map((o) => (
        <Press
          key={o.value}
          accessibilityRole="tab"
          accessibilityLabel={o.label}
          accessibilityState={{ selected: o.value === value }}
          to={1}
          feedback="select"
          hitSlop={{ top: 4, bottom: 4 }}
          onPress={() => onChange(o.value)}
          style={{ flex: 1, minHeight: 38, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="sub" fit tone={o.value === value ? 'primary' : 'secondary'} align="center" maxFontSizeMultiplier={1.2} style={{ fontFamily: font.semibold, width: '100%' }}>{o.label}</Txt>
        </Press>
      ))}
    </View>
  );
}

const softOf = (tone: Tone, c: ReturnType<typeof useTheme>['c']) =>
  ({ positive: c.positiveSoft, negative: c.negativeSoft, warning: c.warningSoft, accent: c.accentSoft }[tone as 'positive'] ?? c.fill);

/** Etiqueta de estado: sempre texto, com ícone quando há sentido de bom ou ruim. */
export function Tag({ label, tone = 'secondary', icon, style }: { label: string; tone?: Tone; icon?: IconName; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme();
  const fg = { positive: c.positive, negative: c.negative, warning: c.warning, accent: c.accent }[tone as 'positive'] ?? c.textSecondary;
  return (
    <View style={[{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 9, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: softOf(tone, c) }, style]}>
      {icon ? <Icon name={icon} size={12} color={fg} strokeWidth={2.2} /> : null}
      <Txt variant="micro" color={fg}>{label}</Txt>
    </View>
  );
}

export function DemoTag({ label = 'Dados de demonstração' }: { label?: string }) {
  return <Tag label={label} icon="info" tone="accent" />;
}

/** Aviso visível apenas enquanto o app mostra dados fictícios. */
export function DemoNotice() {
  const demo = useFinance((s) => s.demo);
  return demo ? <DemoTag /> : null;
}

/** Variação com seta e sinal: a cor nunca é o único indicador. */
export function Delta({ value, text, goodWhenUp = true, suffix, variant = 'sub' }: { value: number | null; text: string; goodWhenUp?: boolean; suffix?: string; variant?: 'sub' | 'caption' | 'headline' }) {
  const { c } = useTheme();
  if (value === null) return null;
  const flat = Math.abs(value) < 0.0005;
  const good = flat ? null : value > 0 === goodWhenUp;
  const color = good === null ? c.textSecondary : good ? c.positive : c.negative;
  return (
    <View accessible accessibilityLabel={`${flat ? 'Estável' : value > 0 ? 'Alta de' : 'Queda de'} ${text.replace(/^[+\-−]/, '')}${suffix ? ` ${suffix}` : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, flexWrap: 'wrap' }}>
      <Icon name={flat ? 'minus' : value > 0 ? 'arrow-up-right' : 'arrow-down-right'} size={variant === 'headline' ? 18 : 15} color={color} strokeWidth={2.2} />
      <Txt variant={variant} color={color} style={{ fontFamily: font.semibold }}>{text}</Txt>
      {suffix ? <Txt variant={variant === 'headline' ? 'sub' : variant} tone="secondary">{suffix}</Txt> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body, action, onAction, secondary, onSecondary, compact }: { icon: IconName; title: string; body: string; action?: string; onAction?: () => void; secondary?: string; onSecondary?: () => void; compact?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: compact ? space.lg : space.huge, paddingHorizontal: space.lg, gap: space.sm }}>
      <View style={{ width: 64, height: 64, borderRadius: 22, borderCurve: 'continuous', backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm }}>
        <Icon name={icon} size={28} color={c.accent} strokeWidth={1.5} />
      </View>
      <Txt variant="title2" align="center" accessibilityRole="header">{title}</Txt>
      <Txt variant="callout" tone="secondary" align="center" style={{ maxWidth: 320 }}>{body}</Txt>
      {action && onAction ? <Button label={action} onPress={onAction} style={{ marginTop: space.md }} /> : null}
      {secondary && onSecondary ? <Button label={secondary} onPress={onSecondary} kind="plain" /> : null}
    </View>
  );
}

export function EmptyCard(props: Parameters<typeof EmptyState>[0]) {
  return <Card><EmptyState compact {...props} /></Card>;
}

export function InlineError({ message }: { message: string | null }) {
  const { c } = useTheme();
  if (!message) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, backgroundColor: c.negativeSoft, alignItems: 'flex-start' }}>
      <View style={{ marginTop: 1 }}><Icon name="circle-alert" size={18} color={c.negative} strokeWidth={1.9} /></View>
      <Txt variant="callout" tone="negative" style={{ flex: 1 }}>{message}</Txt>
    </View>
  );
}

export function Notice({ icon = 'info', children, tone = 'secondary' }: { icon?: IconName; children: ReactNode; tone?: Tone }) {
  const { c } = useTheme();
  const fg = { warning: c.warning, accent: c.accent }[tone as 'warning'] ?? c.textSecondary;
  return (
    <View style={{ flexDirection: 'row', gap: space.sm + 2, padding: space.md + 2, borderRadius: radius.lg, backgroundColor: softOf(tone, c), alignItems: 'flex-start' }}>
      <View style={{ marginTop: 1 }}><Icon name={icon} size={18} color={fg} strokeWidth={1.8} /></View>
      <Txt variant="sub" color={tone === 'secondary' ? c.textSecondary : c.text} style={{ flex: 1 }}>{children}</Txt>
    </View>
  );
}

export function Toggle({ value, onChange, label, disabled }: { value: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  const { c, isDark } = useTheme();
  return (
    <NativeSwitch
      accessibilityLabel={label}
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ true: isDark ? '#8A4FD6' : c.accent, false: c.fillPressed }}
      thumbColor="#FFFFFF"
      ios_backgroundColor={c.fillPressed}
      {...({ activeThumbColor: '#FFFFFF' } as object)}
    />
  );
}

export function Skeleton({ height, width = '100%', r = radius.md }: { height: number; width?: number | `${number}%`; r?: number }) {
  const { c, reduceMotion } = useTheme();
  const o = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) o.set(withRepeat(withTiming(0.5, { duration: 800 }), -1, true));
  }, [o, reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: o.get() }));
  return <Animated.View style={[{ height, width, borderRadius: r, backgroundColor: c.fill }, style]} />;
}

export function ProgressBar({ value, color, track, height = 8, label }: { value: number; color: string; track?: string; height?: number; label?: string }) {
  const { c, reduceMotion } = useTheme();
  const pct = Math.max(0, Math.min(1, value));
  const w = useSharedValue(reduceMotion ? pct : 0);
  useEffect(() => {
    w.set(reduceMotion ? pct : withSpring(pct, { ...motion.gentle, overshootClamping: true }));
  }, [pct, reduceMotion, w]);
  const fill = useAnimatedStyle(() => ({ width: `${w.get() * 100}%` }));
  return (
    <View
      accessible={!!label}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      style={{ height, borderRadius: height, backgroundColor: track ?? c.fill, overflow: 'hidden' }}>
      <Animated.View style={[{ height, minWidth: pct > 0 ? height : 0, borderRadius: height, backgroundColor: color }, fill]} />
    </View>
  );
}
