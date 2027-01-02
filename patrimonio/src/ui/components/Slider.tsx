import { useState } from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';

import { letsScroll, useWidth } from '../charts/useScrub';
import { haptic } from '../haptics';
import { font, space, useTheme } from '../theme';
import { Txt } from './Txt';

const THUMB = 28;

interface SliderProps { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number; format: (v: number) => string }

/** Controle deslizante com o valor sempre à vista; ajustável por leitor de tela e teclado. */
export function Slider({ label, value, onChange, min, max, step, format }: SliderProps) {
  const { c, isDark } = useTheme();
  const [width, onLayout] = useWidth();
  const [active, setActive] = useState(false);
  const usable = Math.max(1, width - THUMB);
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const clamp = (v: number) => Math.max(min, Math.min(max, Number((Math.round((v - min) / step) * step + min).toFixed(6))));
  const set = (v: number) => {
    const next = clamp(v);
    if (next === value) return;
    if (next === min || next === max) haptic.light();
    onChange(next);
  };
  const at = (x: number) => set(min + ((x - THUMB / 2) / usable) * (max - min));
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-4, 4],
    failOffsetY: [-12, 12],
    onActivate: () => setActive(true),
    onUpdate: (e) => at(e.x),
    onFinalize: () => setActive(false),
  });
  const tap = useTapGesture({ runOnJS: true, onActivate: (e) => at(e.x) });
  const gesture = useSimultaneousGestures(pan, tap);
  const keys = Platform.OS === 'web'
    ? ({ tabIndex: 0, onKeyDown: (e: { key: string; preventDefault: () => void }) => {
        const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (by) { e.preventDefault(); set(value + by * step); }
      } } as object)
    : null;
  return (
    <View style={{ gap: 2 }}>
      <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md, flexWrap: 'wrap' }}>
        <Txt variant="callout" tone="secondary">{label}</Txt>
        <Txt variant="headline" tabular style={{ fontFamily: font.bold }}>{format(value)}</Txt>
      </View>
      <GestureDetector gesture={gesture}>
        <View
          {...keys}
          {...letsScroll}
          onLayout={onLayout}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now: value, text: format(value) }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => set(value + (e.nativeEvent.actionName === 'increment' ? step : -step))}
          style={{ height: 44, justifyContent: 'center' }}>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: isDark ? '#3A3A45' : c.fillPressed, overflow: 'hidden' }}>
            <View style={{ height: 6, width: THUMB / 2 + pct * usable, backgroundColor: c.accent }} />
          </View>
          <View pointerEvents="none" style={{ position: 'absolute', left: pct * usable, width: THUMB, height: THUMB, borderRadius: THUMB / 2, backgroundColor: '#FFFFFF', boxShadow: '0px 2px 8px rgba(10,10,40,0.25), 0px 0px 1px rgba(10,10,40,0.3)', transform: [{ scale: active ? 1.12 : 1 }] }} />
        </View>
      </GestureDetector>
    </View>
  );
}
