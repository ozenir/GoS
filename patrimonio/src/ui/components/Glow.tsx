import { useId } from 'react';
import { View } from 'react-native';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { useLayout, useTheme } from '../theme';

/** Brilho lavanda e rosa nos cantos, assinatura visual da referência. Rola junto com o conteúdo. */
export function Glow({ height = 520, top = -140 }: { height?: number; top?: number }) {
  const { c, isDark } = useTheme();
  const { wide } = useLayout();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const strength = isDark ? 0.55 : 0.8;
  return (
    <View pointerEvents="none" aria-hidden importantForAccessibility="no-hide-descendants" style={{ position: 'absolute', left: 0, right: 0, top, height }}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={`a${id}`} cx="100%" cy="16%" rx="72%" ry="62%">
            <Stop offset="0" stopColor={c.glowA} stopOpacity={strength} />
            <Stop offset="0.45" stopColor={c.glowA} stopOpacity={strength * 0.38} />
            <Stop offset="1" stopColor={c.glowA} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient id={`b${id}`} cx={wide ? '30%' : '0%'} cy="34%" rx={wide ? '30%' : '52%'} ry="56%">
            <Stop offset="0" stopColor={c.glowB} stopOpacity={strength * 0.62} />
            <Stop offset="0.5" stopColor={c.glowB} stopOpacity={strength * 0.2} />
            <Stop offset="1" stopColor={c.glowB} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#a${id})`} />
        <Rect width="100%" height="100%" fill={`url(#b${id})`} />
      </Svg>
    </View>
  );
}
