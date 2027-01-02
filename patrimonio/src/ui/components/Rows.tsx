import type { ReactNode } from 'react';
import { View } from 'react-native';
import { router, type Href } from 'expo-router';

import { font, space, useLayout, useTheme } from '../theme';
import { Divider } from './Card';
import { Icon, Tile, type IconName } from './Icon';
import { Press } from './Press';
import { Txt, type Tone } from './Txt';

interface RowProps {
  title: string;
  sub?: string;
  icon?: IconName;
  iconColor?: string;
  leading?: ReactNode;
  /** Texto ou nó à direita. */
  value?: string;
  /** Cor do valor, vinda de `tint`, quando ele é um número com significado. */
  valueColor?: string;
  trailing?: ReactNode;
  tone?: Tone;
  href?: Href;
  onPress?: () => void;
  chevron?: boolean;
  first?: boolean;
  a11y?: string;
  selected?: boolean;
  /** Recuo lateral; use o do cartão quando a linha divide espaço com um título. */
  gutter?: number;
}

/** Linha padrão de lista: 44pt no mínimo, divisória alinhada ao texto. */
export function Row({ title, sub, icon, iconColor, leading, value, valueColor, trailing, tone, href, onPress, chevron, first, a11y, selected, gutter = space.lg }: RowProps) {
  const { c } = useTheme();
  const { bigText, width } = useLayout();
  // Em tela muito estreita, um valor comprido desce para não espremer o título.
  const stack = !!value && (bigText || (width < 360 && value.length > 8));
  const press = onPress ?? (href ? () => router.push(href) : undefined);
  const lead = leading ?? (icon ? <Tile icon={icon} color={iconColor ?? (tone === 'negative' ? c.negative : c.accent)} size={36} /> : null);
  const showChevron = chevron ?? !!href;
  const content = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: gutter, paddingVertical: 11, minHeight: 54 }}>
      {lead}
      <View style={{ flex: 1, flexDirection: stack ? 'column' : 'row', alignItems: stack ? 'flex-start' : 'center', gap: stack ? 2 : space.md }}>
        <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto', maxWidth: '100%' }}>
          <Txt variant="body" tone={tone ?? 'primary'}>{title}</Txt>
          {sub ? <Txt variant="caption" tone="secondary" style={{ marginTop: 1 }}>{sub}</Txt> : null}
        </View>
        {value ? <Txt variant="body" tone="secondary" color={valueColor} tabular style={{ fontFamily: valueColor ? font.semibold : font.regular, flexShrink: 0, maxWidth: '100%' }}>{value}</Txt> : null}
      </View>
      {trailing}
      {selected ? <Icon name="check" size={20} color={c.accent} /> : null}
      {showChevron ? <Icon name="chevron-right" size={18} color={c.textTertiary} /> : null}
    </View>
  );
  return (
    <View>
      {first ? null : <Divider inset={lead ? gutter + 48 : gutter} />}
      {press ? (
        <Press
          to={0.99}
          dim={0.6}
          accessibilityRole={href ? 'link' : 'button'}
          accessibilityLabel={a11y ?? [title, sub, value].filter(Boolean).join(', ')}
          accessibilityState={selected === undefined ? undefined : { selected }}
          onPress={press}
          android_ripple={{ color: c.fillPressed }}>
          {content}
        </Press>
      ) : trailing ? content : (
        <View accessible accessibilityLabel={a11y ?? [title, sub, value].filter(Boolean).join(', ')}>{content}</View>
      )}
    </View>
  );
}
