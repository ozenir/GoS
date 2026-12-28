import { useEffect } from 'react';
import { View } from 'react-native';
import { Image } from 'expo-image';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';

import { Txt } from '../components/Txt';
import { font, radius, space, useTheme } from '../theme';

/* eslint-disable @typescript-eslint/no-require-imports */
const FACES = { feliz: require('../../../assets/images/mascote/rosto-feliz.webp'), surpresa: require('../../../assets/images/mascote/rosto-surpresa.webp') };
type Face = keyof typeof FACES;

/** O rosto do Patrick em um círculo. As imagens têm 1,14 de altura: as orelhas saem por cima. */
export function PatrickFace({ face = 'feliz', size = 44 }: { face?: Face; size?: number }) {
  const { c } = useTheme();
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size * 1.14, justifyContent: 'flex-end' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.accentSoft }} />
      <Image source={FACES[face]} contentFit="contain" cachePolicy="memory-disk" style={{ position: 'absolute', width: size, height: size * 1.14 }} />
    </View>
  );
}

/** Quem está falando: rosto e nome sobre o balão da resposta. */
export function PatrickSays({ face }: { face?: Face }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, marginBottom: -space.xs }}>
      <PatrickFace face={face} />
      <Txt variant="sub" tone="secondary" style={{ fontFamily: font.semibold, marginBottom: space.sm + 2 }}>Patrick</Txt>
    </View>
  );
}

export function Thinking() {
  const { c, reduceMotion } = useTheme();
  const beat = useSharedValue(0);
  useEffect(() => {
    if (!reduceMotion) beat.set(withRepeat(withSequence(withTiming(1, { duration: 900 }), withDelay(120, withTiming(0, { duration: 0 }))), -1));
  }, [beat, reduceMotion]);
  return (
    <View accessible accessibilityLabel="Patrick está pensando" accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', flexDirection: 'row', gap: 5, backgroundColor: c.surface, borderRadius: radius.xl, borderTopLeftRadius: 7, paddingHorizontal: space.lg, paddingVertical: 17 }}>
      {[0, 1, 2].map((i) => <Dot key={i} i={i} beat={beat} color={c.textTertiary} />)}
    </View>
  );
}

function Dot({ i, beat, color }: { i: number; beat: SharedValue<number>; color: string }) {
  const style = useAnimatedStyle(() => {
    const up = Math.max(0, 1 - Math.abs(beat.get() * 4 - 1 - i));
    return { opacity: 0.5 + up * 0.5, transform: [{ translateY: -4 * up }] };
  });
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }, style]} />;
}
