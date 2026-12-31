import { ActivityIndicator, View, type StyleProp, type ViewStyle } from 'react-native';

import { elevation, font, radius, space, useTheme } from '../theme';
import type { haptic } from '../haptics';
import { ClassicIcon, type ClassicName, Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

type Kind = 'primary' | 'secondary' | 'plain' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  icon?: IconName;
  disabled?: boolean;
  busy?: boolean;
  small?: boolean;
  feedback?: keyof typeof haptic;
  style?: StyleProp<ViewStyle>;
  hint?: string;
}

export function Button({ label, onPress, kind = 'primary', icon, disabled, busy, small, feedback, style, hint }: ButtonProps) {
  const { c } = useTheme();
  const bg = { primary: c.ink, secondary: c.fill, plain: 'transparent', danger: c.negativeSoft }[kind];
  const fg = { primary: c.onInk, secondary: c.text, plain: c.link, danger: c.negative }[kind];
  return (
    <Press
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ busy: !!busy }}
      disabled={disabled || busy}
      onPress={onPress}
      feedback={feedback}
      hitSlop={small ? 6 : 0}
      style={[
        {
          minHeight: small ? 36 : 52,
          paddingHorizontal: small ? space.lg : space.xxl,
          paddingVertical: small ? 6 : 12,
          borderRadius: radius.pill,
          backgroundColor: bg,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.sm,
          opacity: disabled && !busy ? 0.4 : 1,
        },
        style,
      ]}>
      {busy ? <ActivityIndicator size="small" color={fg} /> : icon ? <Icon name={icon} size={small ? 16 : 19} color={fg} strokeWidth={1.9} /> : null}
      <Txt variant={small ? 'sub' : 'headline'} color={fg} align="center" maxFontSizeMultiplier={1.4} style={{ fontFamily: font.semibold, flexShrink: 1 }}>
        {label}
      </Txt>
    </Press>
  );
}

/** Quadrado branco arredondado com ícone fino, como os botões da referência. */
export function IconButton({ icon, classic, label, onPress, size = 44, badge, flat, color, selected }: { label: string; onPress: () => void; size?: number; badge?: number; flat?: boolean; color?: string; selected?: boolean } & ({ icon: IconName; classic?: undefined } | { /** Só no alto do Início. */ classic: ClassicName; icon?: undefined })) {
  const { c, isDark } = useTheme();
  return (
    <Press
      accessibilityLabel={badge ? `${label}, ${badge} ${badge === 1 ? 'novo' : 'novos'}` : label}
      accessibilityState={selected === undefined ? undefined : { selected }}
      onPress={onPress}
      to={0.92}
      style={[
        { width: size, height: size, borderRadius: radius.md + 1, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: flat ? 'transparent' : c.surface },
        flat ? null : elevation(c, isDark, 1),
      ]}>
      {icon ? <Icon name={icon} size={22} color={color} /> : <ClassicIcon name={classic} size={21} color={color} />}
      {badge ? (
        <View style={{ position: 'absolute', top: 7, right: 7, minWidth: 15, height: 15, paddingHorizontal: 3, borderRadius: 8, backgroundColor: isDark ? '#FF7D98' : c.negative, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="micro" color={isDark ? '#1B0A10' : '#FFFFFF'} maxFontSizeMultiplier={1} style={{ fontSize: 9.5, lineHeight: 12, letterSpacing: 0 }}>
            {badge > 9 ? '9+' : badge}
          </Txt>
        </View>
      ) : null}
    </Press>
  );
}

/** Ação rápida: quadrado + legenda. */
export function ActionTile({ icon, label, onPress }: { icon: ClassicName; label: string; onPress: () => void }) {
  const { c, isDark } = useTheme();
  return (
    <Press accessibilityLabel={label} onPress={onPress} to={0.94} style={{ flex: 1, alignItems: 'center', gap: 8 }}>
      <View style={[{ width: 56, height: 56, borderRadius: 18, borderCurve: 'continuous', backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }, elevation(c, isDark, 1)]}>
        <ClassicIcon name={icon} size={23} />
      </View>
      <Txt variant="caption" tone="secondary" align="center" fit maxFontSizeMultiplier={1.15} style={{ width: '100%' }}>{label}</Txt>
    </Press>
  );
}
