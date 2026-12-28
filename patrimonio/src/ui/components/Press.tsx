import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { motion, useTheme } from '../theme';
import { haptic } from '../haptics';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Escala ao tocar; 1 desliga. */
  to?: number;
  dim?: number;
  feedback?: keyof typeof haptic;
}

/** Toque com resposta de mola, no lugar do esmaecimento padrão. */
export function Press({ children, style, to = 0.97, dim = 1, feedback, onPress, onPressIn, onPressOut, disabled, ...rest }: PressProps) {
  const { reduceMotion } = useTheme();
  const p = useSharedValue(0);
  const own = StyleSheet.flatten(style)?.opacity;
  const idle = typeof own === 'number' ? own : 1;
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: reduceMotion ? 1 : 1 - p.get() * (1 - to) }],
    opacity: idle * (1 - p.get() * (1 - (reduceMotion ? 0.7 : dim))),
  }));
  return (
    <AnimatedPressable
      accessibilityRole="button"
      {...rest}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled, ...rest.accessibilityState }}
      onPressIn={(e) => {
        p.set(Platform.OS === 'web' ? withTiming(1, { duration: 80 }) : withSpring(1, motion.press));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        p.set(withSpring(0, motion.press));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feedback) haptic[feedback]();
        onPress?.(e);
      }}
      style={[style, animated]}>
      {children}
    </AnimatedPressable>
  );
}
