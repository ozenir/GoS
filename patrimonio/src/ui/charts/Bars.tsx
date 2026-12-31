import { useEffect, type ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';

import { Txt } from '../components/Txt';
import { useTheme } from '../theme';
import { niceScale } from './geometry';
import { letsScroll, useScrub, useWidth } from './useScrub';

const AXIS = 40;
const BOTTOM = 22;

function GrowBar({ height, width, color, dim, delay }: { height: number; width: number; color: string; dim: boolean; delay: number }) {
  const { reduceMotion } = useTheme();
  const h = useSharedValue(reduceMotion ? height : 0);
  useEffect(() => {
    h.set(reduceMotion ? height : withDelay(delay, withTiming(height, { duration: 420, easing: Easing.out(Easing.cubic) })));
  }, [height, delay, reduceMotion, h]);
  const style = useAnimatedStyle(() => ({ height: h.get() }));
  return <Animated.View style={[{ width, backgroundColor: color, borderTopLeftRadius: 4, borderTopRightRadius: 4, opacity: dim ? 0.32 : 1 }, style]} />;
}

export interface BarGroup { tick: string; values: number[] }

interface PairedBarsProps {
  groups: BarGroup[];
  colors: readonly string[];
  height?: number;
  formatAxis: (v: number) => string;
  summary: string;
  /** Leitura acima do gráfico para o grupo ativo (ou o último). */
  readout: (index: number) => ReactNode;
}

/** Barras lado a lado: tocar ou arrastar seleciona o mês, lido por extenso acima. */
export function PairedBars({ groups, colors, height = 200, formatAxis, summary, readout }: PairedBarsProps) {
  const { c } = useTheme();
  const [width, onLayout] = useWidth();
  const n = groups.length;
  const slot = Math.max(0, width - AXIS) / (n || 1);
  const { active, gesture, hover } = useScrub(groups.map((g) => g.tick), (x) => Math.floor((x - AXIS) / (slot || 1)));
  const scale = niceScale(0, Math.max(1, ...groups.flatMap((g) => g.values)), 3);
  const plotH = height - BOTTOM - 8;
  const barW = Math.min(14, Math.max(3, (slot * 0.62 - 2 * (colors.length - 1)) / colors.length));
  const every = Math.ceil(30 / (slot || 30));
  return (
    <View>
      {readout(active ?? n - 1)}
      <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={summary} style={{ height, marginTop: 14 }}>
        {width > 0 ? (
          <GestureDetector gesture={gesture}>
            <View {...hover} {...letsScroll} style={{ height, width }}>
              <View pointerEvents="none" style={{ height, width }}>
                {scale.ticks.map((t) => {
                  const y = 8 + plotH * (1 - t / scale.max);
                  return (
                    <View key={t} style={{ position: 'absolute', left: 0, right: 0, top: y - 7, flexDirection: 'row', alignItems: 'center', height: 14 }}>
                      <Txt variant="micro" tone="tertiary" tabular maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ width: AXIS, fontFamily: 'RedHatDisplay_500Medium' }}>{formatAxis(t)}</Txt>
                      <View style={{ flex: 1, height: 1, backgroundColor: c.grid }} />
                    </View>
                  );
                })}
                {groups.map((g, i) => (
                  <View key={i} style={{ position: 'absolute', left: AXIS + i * slot, width: slot, bottom: 0, height: height - 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2 }}>
                      {g.values.map((v, k) => (
                        <GrowBar key={k} width={barW} color={colors[k]} delay={i * 18} dim={active !== null && active !== i} height={v > 0 ? Math.max(2, (v / scale.max) * plotH) : 0} />
                      ))}
                    </View>
                    <View style={{ height: BOTTOM, justifyContent: 'flex-end' }}>
                      <Txt variant="micro" tone={active === i ? 'primary' : 'tertiary'} align="center" maxFontSizeMultiplier={1.05} numberOfLines={1} style={{ width: slot * every, fontFamily: 'RedHatDisplay_500Medium' }}>{(n - 1 - i) % every === 0 ? g.tick : ''}</Txt>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          </GestureDetector>
        ) : null}
      </View>
    </View>
  );
}

export interface Part { key: string; label: string; value: number; color: string }

/** Barra única dividida em partes, com 2px de respiro entre elas. */
export function StackedBar({ parts, height = 12, label }: { parts: Part[]; height?: number; label: string }) {
  const shown = parts.filter((p) => p.value > 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ flexDirection: 'row', gap: 2, height, borderRadius: height, overflow: 'hidden' }}>
      {shown.map((p) => (
        <View key={p.key} style={{ flexGrow: p.value, flexBasis: 0, minWidth: 4, backgroundColor: p.color, borderRadius: 3 }} />
      ))}
    </View>
  );
}
