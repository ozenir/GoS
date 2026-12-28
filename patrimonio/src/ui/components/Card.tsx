import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { router, type Href } from 'expo-router';

import { HIT, elevation, radius, space, useTheme, useLayout } from '../theme';
import { Icon } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

export function Card({ children, style, padded = true, level = 1 }: { children: ReactNode; style?: StyleProp<ViewStyle>; padded?: boolean; level?: 0 | 1 | 2 }) {
  const { c, isDark } = useTheme();
  return (
    <View
      style={[
        { backgroundColor: c.surface, borderRadius: radius.card, borderCurve: 'continuous' },
        padded && { padding: space.xl },
        elevation(c, isDark, level),
        style,
      ]}>
      {children}
    </View>
  );
}

/** "Todos ›" com a seta dentro de um círculo. */
export function MoreLink({ label = 'Todos', href, onPress, icon = 'chevron-right', a11y }: { label?: string; href?: Href; onPress?: () => void; icon?: 'chevron-right' | 'plus'; a11y?: string }) {
  const { c } = useTheme();
  return (
    <Press
      accessibilityRole={href ? 'link' : 'button'}
      accessibilityLabel={a11y ?? label}
      onPress={onPress ?? (() => href && router.push(href))}
      hitSlop={{ top: 8, bottom: 8, left: 12, right: 8 }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 28 }}>
      <Txt variant="sub" tone="secondary" maxFontSizeMultiplier={1.3}>{label}</Txt>
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1.4, borderColor: c.outline, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={13} color={c.textSecondary} strokeWidth={2} />
      </View>
    </Press>
  );
}

export function SectionHeader({ title, sub, right, style }: { title: string; sub?: string; right?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { bigText } = useLayout();
  return (
    <View style={[bigText && right ? { gap: space.sm, alignItems: 'flex-start' } : { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }, style]}>
      <View style={{ flex: bigText && right ? undefined : 1 }}>
        <Txt variant="title2" accessibilityRole="header">{title}</Txt>
        {sub ? <Txt variant="sub" tone="secondary" style={{ marginTop: 1 }}>{sub}</Txt> : null}
      </View>
      {right}
    </View>
  );
}

/** Lista agrupada: cartão com divisórias alinhadas ao texto. */
export function Group({ title, footer, children, style }: { title?: string; footer?: string; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c, isDark } = useTheme();
  return (
    <View style={style}>
      {title ? <Txt variant="sub" tone="secondary" accessibilityRole="header" style={{ marginBottom: space.sm, marginLeft: space.lg }}>{title}</Txt> : null}
      <View style={[{ backgroundColor: c.surface, borderRadius: radius.xl, borderCurve: 'continuous', overflow: 'hidden' }, elevation(c, isDark, 1)]}>{children}</View>
      {footer ? <Txt variant="caption" tone="tertiary" style={{ marginTop: space.sm, marginHorizontal: space.lg }}>{footer}</Txt> : null}
    </View>
  );
}

export function Divider({ inset = space.lg }: { inset?: number }) {
  const { c } = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.hairline, marginLeft: inset }} />;
}

export { HIT };
