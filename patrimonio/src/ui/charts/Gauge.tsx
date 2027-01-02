import { useEffect, useId, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useTheme } from '../theme';
import { arcPath } from './geometry';

const AnimatedPath = Animated.createAnimatedComponent(Path);

/** Anel de 270° (pontuação) ou completo (progresso de meta). */
export function Gauge({ value, size = 160, thickness = 14, label, full, children, color }: { value: number; size?: number; thickness?: number; label: string; full?: boolean; children?: ReactNode; color?: string }) {
  const { c, isDark, reduceMotion } = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const pct = Math.max(0, Math.min(1, value));
  const R = size / 2;
  const rad = R - thickness / 2 - 1;
  const start = full ? 0 : (-135 * Math.PI) / 180;
  const sweep = full ? Math.PI * 2 : (270 * Math.PI) / 180;
  const length = rad * sweep;
  const p = useSharedValue(reduceMotion ? pct : 0);
  useEffect(() => {
    p.set(reduceMotion ? pct : withTiming(pct, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [pct, reduceMotion, p]);
  const props = useAnimatedProps(() => ({ strokeDashoffset: length * (1 - p.get()) }));
  // Um arco de 360° se anula em SVG: o anel completo é feito de duas metades.
  const d = full ? `M${R},${R - rad}A${rad},${rad} 0 0 1 ${R},${R + rad}A${rad},${rad} 0 0 1 ${R},${R - rad}` : arcPath(R, R, rad, start, start + sweep);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute' }}>
        <Svg width={size} height={size}>
          <Defs>
            <LinearGradient id={`q${id}`} x1="0" y1="1" x2="1" y2="0">
              <Stop offset="0" stopColor={isDark ? '#6C8BFF' : '#0B1EF2'} />
              <Stop offset="1" stopColor={isDark ? '#C08BFF' : '#8A0FD8'} />
            </LinearGradient>
          </Defs>
          <Path d={d} stroke={c.fill} strokeWidth={thickness} strokeLinecap="round" fill="none" />
          {pct > 0 ? <AnimatedPath d={d} stroke={color ?? `url(#q${id})`} strokeWidth={thickness} strokeLinecap="round" fill="none" strokeDasharray={`${length} ${length + thickness * 2}`} animatedProps={props} /> : null}
        </Svg>
      </View>
      {children}
    </View>
  );
}
