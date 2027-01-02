import { useEffect, useId } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Txt } from '../components/Txt';
import { motion, useTheme } from '../theme';
import { niceScale, pickTicks, smoothPath } from './geometry';
import { letsScroll, useScrub, useWidth } from './useScrub';

const AnimatedRect = Animated.createAnimatedComponent(Rect);

export interface AreaPoint {
  value: number;
  /** Rótulo curto do eixo. */
  tick: string;
  /** Rótulo completo na pílula. */
  label: string;
}

interface AreaChartProps {
  points: AreaPoint[];
  height?: number;
  format: (v: number) => string;
  formatAxis: (v: number) => string;
  /** Resumo falado do gráfico. */
  summary: string;
  /** Ponto destacado em repouso. */
  rest?: 'max' | 'last' | 'none';
  /** Eixo começa em zero (gastos) ou acompanha os dados (patrimônio). */
  zero?: boolean;
  maxTicks?: number;
}

const TOP = 46;
/** Folga para o marcador e o último rótulo não encostarem na borda. */
const RIGHT = 18;
const BOTTOM = 26;

export function AreaChart({ points, height = 240, format, formatAxis, summary, rest = 'max', zero = true, maxTicks }: AreaChartProps) {
  const { c, reduceMotion } = useTheme();
  const [width, onLayout] = useWidth();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');

  const values = points.map((p) => p.value);
  const lo = Math.min(...values);
  const hi = Math.max(...values, zero ? 1 : -Infinity);
  const scale = niceScale(zero ? Math.min(0, lo) : lo, hi, 4);
  const AXIS = Math.max(34, ...scale.ticks.map((t) => formatAxis(t).length * 6.7 + 10));
  const plotW = Math.max(0, width - AXIS - RIGHT);
  const plotH = height - TOP - BOTTOM;
  const n = points.length;
  const xAt = (i: number) => AXIS + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const yAt = (v: number) => TOP + plotH * (1 - (v - scale.min) / (scale.max - scale.min || 1));
  const pts = points.map((p, i) => ({ x: xAt(i), y: yAt(p.value) }));

  const { active, gesture, hover } = useScrub(points.map((p) => p.label), (x) => Math.round(((x - AXIS) / (plotW || 1)) * (n - 1)));

  const reveal = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (width > 0) reveal.set(reduceMotion ? 1 : withTiming(1, { duration: motion.duration.reveal, easing: Easing.out(Easing.cubic) }));
  }, [width, reduceMotion, reveal]);
  const clip = useAnimatedProps(() => ({ width: reveal.get() * width }));

  if (n === 0) return null;

  const restIndex = rest === 'none' ? null : rest === 'last' ? n - 1 : values.indexOf(Math.max(...values));
  const shown = active ?? restIndex;
  const line = smoothPath(pts);
  const base = TOP + plotH;
  const area = `${line}L${pts[n - 1].x},${base}L${pts[0].x},${base}Z`;
  const ticks = pickTicks(n, maxTicks ?? Math.min(8, Math.floor(plotW / 38)));
  const mark = shown !== null ? pts[shown] : null;
  const pill = shown !== null ? format(points[shown].value) : '';
  const pillW = Math.max(76, pill.length * 7.6 + 24, points[shown ?? 0].label.length * 6.2 + 24);
  const pillX = mark ? Math.max(0, Math.min(width - pillW, mark.x - pillW / 2)) : 0;
  // A pílula sobe até ficar acima de tudo o que cobre, para nunca esconder a linha.
  const covered = pts.filter((p) => p.x >= pillX - 4 && p.x <= pillX + pillW + 4).map((p) => p.y - 52);
  const pillY = mark ? Math.max(0, Math.min(mark.y - 60, ...covered)) : 0;

  return (
    <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={summary} style={{ height }}>
      {width > 0 ? (
        <GestureDetector gesture={gesture}>
          <View {...hover} {...letsScroll} style={{ height, width, cursor: 'auto' }}>
            <View pointerEvents="none">
              <Svg width={width} height={height}>
                <Defs>
                  <LinearGradient id={`f${id}`} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={c.chartFill} stopOpacity={0.4} />
                    <Stop offset="0.55" stopColor={c.chartFill} stopOpacity={0.12} />
                    <Stop offset="1" stopColor={c.chartFill} stopOpacity={0} />
                  </LinearGradient>
                  <RadialGradient id={`g${id}`} cx="50%" cy="50%" r="50%">
                    <Stop offset="0" stopColor={c.chartLine} stopOpacity={0.55} />
                    <Stop offset="1" stopColor={c.chartLine} stopOpacity={0} />
                  </RadialGradient>
                  <ClipPath id={`c${id}`}>
                    <AnimatedRect x={0} y={0} height={height} animatedProps={clip} />
                  </ClipPath>
                </Defs>
                {ticks.map((i) => (
                  <Line key={i} x1={xAt(i)} x2={xAt(i)} y1={TOP - 22} y2={base} stroke={c.guide} strokeWidth={1} strokeDasharray="1.5 4" strokeLinecap="round" />
                ))}
                <G clipPath={`url(#c${id})`}>
                  <Path d={area} fill={`url(#f${id})`} />
                  <Path d={line} stroke={c.chartLine} strokeWidth={2.6} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                </G>
                {mark ? (
                  <>
                    {active !== null ? <Line x1={mark.x} x2={mark.x} y1={TOP - 22} y2={base} stroke={c.chartLine} strokeOpacity={0.45} strokeWidth={1} /> : null}
                    <Circle cx={mark.x} cy={mark.y} r={17} fill={`url(#g${id})`} />
                    <Circle cx={mark.x} cy={mark.y} r={6.5} fill={c.chartLine} stroke={c.surface} strokeWidth={2.4} />
                  </>
                ) : null}
              </Svg>
              {scale.ticks.map((t) => (
                <Txt key={t} variant="micro" tone="tertiary" tabular maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ position: 'absolute', left: 0, width: AXIS - 6, top: yAt(t) - 7, fontFamily: 'RedHatDisplay_500Medium' }}>{formatAxis(t)}</Txt>
              ))}
              {ticks.map((i) => (
                <Txt key={i} variant="micro" tone="tertiary" tabular align="center" maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ position: 'absolute', width: 48, left: Math.max(0, Math.min(width - 42, xAt(i) - 24)), top: height - 16, fontFamily: 'RedHatDisplay_500Medium' }}>{points[i].tick}</Txt>
              ))}
              {mark && shown !== null ? (
                <View style={{ position: 'absolute', left: pillX, top: pillY, width: pillW, alignItems: 'center', backgroundColor: c.ink, borderRadius: 13, paddingVertical: 6 }}>
                  <Txt variant="sub" tone="onInk" maxFontSizeMultiplier={1} style={{ fontFamily: 'RedHatDisplay_600SemiBold', lineHeight: 17 }}>{pill}</Txt>
                  <Txt variant="micro" tone="onInk" maxFontSizeMultiplier={1} style={{ opacity: 0.72, lineHeight: 13 }}>{points[shown].label}</Txt>
                </View>
              ) : null}
            </View>
          </View>
        </GestureDetector>
      ) : null}
    </View>
  );
}

export function Sparkline({ values, width = 84, height = 30, color }: { values: number[]; width?: number; height?: number; color?: string }) {
  const { c } = useTheme();
  if (values.length < 2) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pts = values.map((v, i) => ({ x: 3 + (i * (width - 9)) / (values.length - 1), y: 4 + (height - 8) * (1 - (v - lo) / (hi - lo || 1)) }));
  const last = pts[pts.length - 1];
  const stroke = color ?? c.chartLine;
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Svg width={width} height={height}>
        <Path d={smoothPath(pts)} stroke={stroke} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <Circle cx={last.x} cy={last.y} r={3} fill={stroke} />
      </Svg>
    </View>
  );
}
