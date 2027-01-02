import type { ReactNode } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import { Txt } from '../components/Txt';
import { useTheme } from '../theme';
import { niceScale, pickTicks, smoothPath } from './geometry';
import { letsScroll, useScrub, useWidth } from './useScrub';

export interface LineSeries { key: string; label: string; color: string; values: number[]; dashed?: boolean }

interface MultiLineProps {
  series: LineSeries[];
  ticks: string[];
  height?: number;
  formatAxis: (v: number) => string;
  summary: string;
  readout?: (index: number, scrubbing: boolean) => ReactNode;
  /** Multiplica antes de arredondar a escala (séries com casas decimais). */
  precision?: number;
  axisWidth?: number;
}

/** Várias séries no mesmo eixo; a legenda fica na leitura, com valores do ponto ativo. */
export function MultiLine({ series, ticks, height = 210, formatAxis, summary, readout, precision = 1, axisWidth: minAxis = 34 }: MultiLineProps) {
  const { c } = useTheme();
  const [width, onLayout] = useWidth();
  const n = ticks.length;
  const plotH = height - 34;
  const all = series.flatMap((s) => s.values).map((v) => v * precision);
  const scale = niceScale(Math.min(...all), Math.max(...all) || 10000, 4);
  const axisWidth = Math.max(minAxis, ...scale.ticks.map((t) => formatAxis(t / precision).length * 6.7 + 10));
  const plotW = Math.max(0, width - axisWidth - 16);
  const xAt = (i: number) => axisWidth + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
  const yAt = (v: number) => 10 + plotH * (1 - (v * precision - scale.min) / (scale.max - scale.min || 1));
  const { active, gesture, hover } = useScrub(ticks, (x) => Math.round(((x - axisWidth) / (plotW || 1)) * (n - 1)));
  if (n === 0) return null;
  const at = active ?? n - 1;
  const labels = pickTicks(n, Math.max(2, Math.floor(plotW / 52)));
  return (
    <View>
      {readout?.(at, active !== null)}
      <View onLayout={onLayout} accessible accessibilityRole="image" accessibilityLabel={summary} style={{ height, marginTop: readout ? 12 : 0 }}>
        {width > 0 ? (
          <GestureDetector gesture={gesture}>
            <View {...hover} {...letsScroll} style={{ height, width }}>
              <View pointerEvents="none">
                <Svg width={width} height={height}>
                  {scale.ticks.map((t) => <Line key={t} x1={axisWidth} x2={width} y1={yAt(t / precision)} y2={yAt(t / precision)} stroke={c.grid} strokeWidth={1} />)}
                  {active !== null ? <Line x1={xAt(at)} x2={xAt(at)} y1={4} y2={10 + plotH} stroke={c.textTertiary} strokeOpacity={0.5} strokeWidth={1} /> : null}
                  {series.map((s) => (
                    <Path key={s.key} d={smoothPath(s.values.map((v, i) => ({ x: xAt(i), y: yAt(v) })))} stroke={s.color} strokeWidth={2.2} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dashed ? '5 5' : undefined} />
                  ))}
                  {series.map((s) => <Circle key={s.key} cx={xAt(at)} cy={yAt(s.values[at])} r={5} fill={s.color} stroke={c.surface} strokeWidth={2} />)}
                </Svg>
                {scale.ticks.map((t) => (
                  <Txt key={t} variant="micro" tone="tertiary" tabular maxFontSizeMultiplier={1.1} numberOfLines={1} style={{ position: 'absolute', left: 0, width: axisWidth - 6, top: yAt(t / precision) - 7, fontFamily: 'RedHatDisplay_500Medium' }}>{formatAxis(t / precision)}</Txt>
                ))}
                {labels.map((i) => (
                  <Txt key={i} variant="micro" tone="tertiary" align="center" maxFontSizeMultiplier={1.05} numberOfLines={1} style={{ position: 'absolute', width: 56, left: Math.max(0, Math.min(width - 44, xAt(i) - 28)), top: height - 15, fontFamily: 'RedHatDisplay_500Medium' }}>{ticks[i]}</Txt>
                ))}
              </View>
            </View>
          </GestureDetector>
        ) : null}
      </View>
    </View>
  );
}

/** Item de legenda: marca colorida, nome e valor em texto neutro. */
export function LegendItem({ color, label, value, valueColor, line }: { color: string; label: string; value?: string; valueColor?: string; line?: boolean }) {
  return (
    <View accessible accessibilityLabel={value ? `${label}: ${value}` : label} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View style={{ width: line ? 14 : 10, height: line ? 3 : 10, borderRadius: 5, backgroundColor: color }} />
      <Txt variant="caption" tone="secondary">{label}</Txt>
      {value ? <Txt variant="caption" color={valueColor} tabular style={{ fontFamily: 'RedHatDisplay_600SemiBold' }}>{value}</Txt> : null}
    </View>
  );
}
