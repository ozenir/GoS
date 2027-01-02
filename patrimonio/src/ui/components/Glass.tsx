import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { useTheme } from '../theme';
import { Glow } from './Glow';

const web = Platform.OS === 'web';
const BLUR = 'blur(26px) saturate(180%)';
/** Na web, o desfoque e a opacidade ficam no mesmo elemento: um pai em transição apagaria o fundo do vidro. */
const frost = { backdropFilter: BLUR, WebkitBackdropFilter: BLUR } as unknown as ViewStyle;

/** Quem pede menos transparência nos ajustes do aparelho recebe uma superfície cheia. */
function useOpaque() {
  const [on, setOn] = useState(Platform.OS === 'android' || (web && !!globalThis.matchMedia?.('(prefers-reduced-transparency: reduce)').matches));
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    AccessibilityInfo.isReduceTransparencyEnabled().then(setOn, () => {});
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setOn);
    return () => sub.remove();
  }, []);
  return on;
}

/** Fundo de vidro com brilho em volta. Preenche o elemento em que está; `show` controla a entrada. */
export function Glass({ shape, show }: { shape: ViewStyle; show: { get: () => number } }) {
  const { c, isDark } = useTheme();
  const opaque = useOpaque();
  const fade = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, show.get())) }));
  const bloom = isDark
    ? '0px 24px 60px rgba(0,0,0,0.55), 0px 0px 72px rgba(150,96,255,0.42), 0px 0px 22px rgba(120,130,255,0.30)'
    : '0px 24px 60px rgba(27,16,70,0.30), 0px 0px 76px rgba(186,140,255,0.62), 0px 0px 24px rgba(255,255,255,0.45)';
  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shape, { boxShadow: bloom }, web && !opaque ? frost : null, fade]}>
      <View style={[StyleSheet.absoluteFill, shape, { overflow: 'hidden' }]}>
        {web || opaque ? null : <BlurView intensity={70} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: opaque ? c.raised : c.glass }]} />
        <Glow top={-40} height={460} />
      </View>
      <View style={[StyleSheet.absoluteFill, shape, { borderWidth: 1, borderColor: c.glassEdge }]} />
    </Animated.View>
  );
}
