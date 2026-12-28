import { useRef, type ComponentRef } from 'react';
import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';

import { type, useTheme, type Palette, type TextVariant } from '../theme';
import { useFit } from './fit';

export type Tone = 'primary' | 'secondary' | 'tertiary' | 'positive' | 'negative' | 'warning' | 'accent' | 'link' | 'onInk';

export const toneColor = (c: Palette, tone: Tone): string =>
  ({
    primary: c.text,
    secondary: c.textSecondary,
    tertiary: c.textTertiary,
    positive: c.positive,
    negative: c.negative,
    warning: c.warning,
    accent: c.accent,
    link: c.link,
    onInk: c.onInk,
  })[tone];

export interface TxtProps extends TextProps {
  variant?: TextVariant;
  tone?: Tone;
  color?: string;
  align?: TextStyle['textAlign'];
  /** Algarismos de mesma largura, para colunas de números. */
  tabular?: boolean;
  /** Uma linha só, reduzindo a fonte em vez de cortar. Use sempre em valores. */
  fit?: boolean;
}

export function Txt({ variant = 'body', tone = 'primary', color, align, tabular, fit, style, ...rest }: TxtProps) {
  const { c } = useTheme();
  const { cap, ...spec } = type[variant];
  const ref = useRef<ComponentRef<typeof Text>>(null);
  useFit(ref, fit ? (StyleSheet.flatten(style)?.fontSize ?? spec.fontSize ?? null) : null, String(rest.children));
  return (
    <Text
      ref={ref}
      maxFontSizeMultiplier={cap}
      {...(fit ? { numberOfLines: 1, adjustsFontSizeToFit: true, minimumFontScale: 0.5, ellipsizeMode: 'clip' as const } : null)}
      {...rest}
      style={[
        spec,
        { color: color ?? toneColor(c, tone) },
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    />
  );
}
