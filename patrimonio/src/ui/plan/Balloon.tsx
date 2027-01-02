import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';

import { Rich } from '../components/Rich';
import { Txt } from '../components/Txt';
import { elevation, font, motion, radius, space, useLayout, useTheme } from '../theme';
import type { Pose } from '../tour/chapters';
import { ART, Mascot } from '../tour/Mascot';

/** O balão do tutorial, agora parado na página: o Patrick aparece por trás da borda e faz a pergunta. */
export function Balloon({ pose, caption, title, body, children }: { pose: Pose; caption?: string; title: string; body?: string; children?: ReactNode }) {
  const { c, isDark, reduceMotion } = useTheme();
  const { width, height } = useLayout();
  const art = ART[pose];
  const small = width < 375 || height < 700;
  const scale = art.ledge ? (small ? 0.38 : 0.46) : small ? 0.25 : 0.29;
  const show = useSharedValue(reduceMotion ? 1 : 0);
  const peek = useSharedValue(reduceMotion ? 1 : 0);
  useEffect(() => {
    if (reduceMotion) return;
    show.set(withSpring(1, motion.gentle));
    peek.set(withDelay(120, withSpring(1, { damping: 13, stiffness: 170, mass: 0.8 })));
  }, [show, peek, reduceMotion]);
  const enter = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get()), transform: [{ translateY: (1 - show.get()) * 14 }] }));
  const rise = useAnimatedStyle(() => {
    const p = peek.get();
    return art.ledge
      ? { opacity: Math.min(1, p * 2), transform: [{ translateY: (1 - p) * 46 }] }
      : { opacity: Math.min(1, p * 2), transform: [{ translateX: (1 - p) * 40 }, { rotate: `${(1 - p) * 5}deg` }] };
  });
  const shape = { borderRadius: radius.card, borderTopRightRadius: art.ledge ? radius.card : 12, borderCurve: 'continuous' as const };
  return (
    <View style={{ paddingTop: art.ledge ? (art.h - art.drop) * scale : Math.max(0, art.h * scale - 104) }}>
      {art.ledge ? (
        <Animated.View pointerEvents="none" style={[{ alignItems: 'center', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 2 }, rise]}><Mascot pose={pose} scale={scale} /></Animated.View>
      ) : null}
      <Animated.View style={[{ backgroundColor: c.surface }, shape, elevation(c, isDark, 1), enter]}>
        <View style={{ minHeight: art.ledge ? 0 : 104, justifyContent: 'center', gap: 6, paddingLeft: space.lg, paddingRight: art.ledge ? space.lg : (art.w - art.side) * scale + 4, paddingTop: art.ledge ? art.drop * scale + space.md : space.md, paddingBottom: space.md }}>
          <LinearGradient pointerEvents="none" colors={c.glassBand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, shape, body || children ? { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 } : null]} />
          {caption ? <Txt variant="caption" tone="accent" align={art.ledge ? 'center' : undefined} maxFontSizeMultiplier={1.2} style={{ fontFamily: font.bold }}>{caption}</Txt> : null}
          <Txt variant="title2" align={art.ledge ? 'center' : undefined} accessibilityRole="header" maxFontSizeMultiplier={1.3}>{title}</Txt>
          {art.ledge ? null : (
            <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -art.side * scale, bottom: 0, transformOrigin: 'bottom right' }, rise]}><Mascot pose={pose} scale={scale} /></Animated.View>
          )}
        </View>
        {body || children ? (
          <View style={{ padding: space.lg, gap: space.md }}>
            {body ? <Txt variant="callout"><Rich text={body} /></Txt> : null}
            {children}
          </View>
        ) : null}
      </Animated.View>
    </View>
  );
}
