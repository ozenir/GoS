import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '../theme';
import type { Part } from './Bars';
import { sectorPath } from './geometry';

interface DonutProps {
  parts: Part[];
  size?: number;
  thickness?: number;
  summary: string;
  active?: string | null;
  onPick?: (key: string) => void;
  children?: ReactNode;
}

/** Rosca espessa com espaços e cantos arredondados. A legenda ao lado sempre traz nome e valor. */
export function Donut({ parts, size = 184, thickness = 42, summary, active, onPick, children }: DonutProps) {
  const { c, reduceMotion } = useTheme();
  const shown = parts.filter((p) => p.value > 0);
  const total = shown.reduce((s, p) => s + p.value, 0);
  const t = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    t.set(reduceMotion ? 1 : withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }));
  }, [reduceMotion, t]);
  const spin = useAnimatedStyle(() => ({ opacity: t.get(), transform: [{ rotate: `${(t.get() - 1) * 50}deg` }, { scale: 0.92 + t.get() * 0.08 }] }));

  const R = size / 2;
  // Fatias minúsculas ganham um arco mínimo para continuarem visíveis e tocáveis.
  const floor = 0.028;
  const raw = shown.map((p) => Math.max(floor, total ? p.value / total : 0));
  const sum = raw.reduce((a, b) => a + b, 0);
  let angle = 0;
  const arcs = shown.map((p, i) => {
    const start = angle;
    angle += (raw[i] / sum) * Math.PI * 2;
    return { p, start, end: angle };
  });

  return (
    <View accessible accessibilityRole="image" accessibilityLabel={summary} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute' }, spin]}>
        <Svg width={size} height={size}>
          {arcs.length <= 1 ? (
            <Circle cx={R} cy={R} r={R - thickness / 2} stroke={arcs[0]?.p.color ?? c.fill} strokeWidth={thickness} fill="none" />
          ) : (
            arcs.map(({ p, start, end }) => (
              <Path
                key={p.key}
                d={sectorPath(R, R, R - thickness, R, start, end, 3.5, 4)}
                fill={p.color}
                stroke={p.color}
                strokeWidth={8}
                strokeLinejoin="round"
                opacity={active && active !== p.key ? 0.25 : 1}
                onPress={onPick ? () => onPick(p.key) : undefined}
              />
            ))
          )}
        </Svg>
      </Animated.View>
      <View pointerEvents="none" style={{ width: (size - thickness * 2) * 0.86, alignItems: 'center' }}>{children}</View>
    </View>
  );
}
