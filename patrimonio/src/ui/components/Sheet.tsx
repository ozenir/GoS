import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useKeyboardHeight } from '../keyboard';
import { elevation, motion, space, useLayout, useTheme } from '../theme';
import { IconButton } from './Button';
import { Txt } from './Txt';

interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  scroll?: boolean;
}

/** No iOS uma tela só abre depois que a folha saiu de cena; navegue por aqui ao fechá-la. */
export const afterSheet = (run: () => void) => { setTimeout(run, 280); };

/** Folha inferior: arraste ou toque fora para fechar; em telas largas vira um diálogo central. */
export function Sheet({ visible, onClose, title, children, footer, scroll = true }: SheetProps) {
  const { c, isDark, reduceMotion } = useTheme();
  const { height, wide } = useLayout();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const y = useSharedValue(1);
  const drag = useSharedValue(0);
  const keyboard = useKeyboardHeight();

  if (visible && !mounted) setMounted(true);

  // Fecha só o teclado da tela de trás; o campo da folha ainda vai pedir o foco dele.
  useEffect(() => {
    if (visible && Platform.OS !== 'web') Keyboard.dismiss();
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      drag.set(0);
      y.set(reduceMotion ? withTiming(0, { duration: 120 }) : withSpring(0, { ...motion.gentle, overshootClamping: true }));
    } else {
      y.set(withTiming(1, { duration: 200 }, (done) => {
        if (done) runOnJS(setMounted)(false);
      }));
    }
  }, [visible, mounted, reduceMotion, y, drag]);

  const pan = usePanGesture({
    activeOffsetY: 8,
    onUpdate: (e) => {
      'worklet';
      drag.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      'worklet';
      if (e.translationY > 110 || e.velocityY > 900) runOnJS(onClose)();
      else drag.set(withSpring(0, motion.gentle));
    },
  });

  const panel = useAnimatedStyle(() => ({
    opacity: wide || reduceMotion ? 1 - y.get() : 1,
    transform: [{ translateY: (wide || reduceMotion ? y.get() * 24 : y.get() * height) + drag.get() }],
  }));
  // A folha cresce por trás do teclado e o conteúdo fica logo acima dele, no mesmo movimento.
  const rest = Math.max(insets.bottom, footer ? space.lg : space.xl) - space.md;
  const lift = useAnimatedStyle(() => {
    const k = keyboard.get();
    return { paddingBottom: wide ? 0 : Math.max(0, k - rest), maxHeight: `${92 + 8 * Math.min(1, k / 200)}%` };
  });
  const room = useAnimatedStyle(() => ({ paddingBottom: wide ? keyboard.get() : 0 }));
  const scrim = useAnimatedStyle(() => ({ opacity: 1 - y.get() }));

  const body = <View style={{ paddingHorizontal: space.xl, paddingBottom: footer ? space.md : Math.max(insets.bottom, space.xl) }}>{children}</View>;

  return (
    <Modal visible={mounted} transparent animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }, scrim]}>
          <Pressable accessibilityLabel="Fechar" accessibilityRole="button" style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>
        <Animated.View pointerEvents="box-none" style={[{ flex: 1, justifyContent: wide ? 'center' : 'flex-end', alignItems: 'center', paddingTop: insets.top + space.sm }, room]}>
          <Animated.View
            accessibilityViewIsModal
            style={[
              {
                width: '100%',
                maxWidth: wide ? 480 : 640,
                backgroundColor: isDark ? '#101014' : c.bg,
                borderTopLeftRadius: 32,
                borderTopRightRadius: 32,
                borderBottomLeftRadius: wide ? 32 : 0,
                borderBottomRightRadius: wide ? 32 : 0,
                borderCurve: 'continuous',
              },
              elevation(c, isDark, 3),
              lift,
              panel,
            ]}>
            <GestureDetector gesture={pan}>
              <View style={{ paddingTop: 10, paddingHorizontal: space.xl, paddingBottom: space.md }}>
                {wide ? null : <View style={{ width: 38, height: 5, borderRadius: 3, backgroundColor: c.muted, opacity: 0.6, alignSelf: 'center', marginBottom: 10 }} />}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
                  <Txt variant="title2" accessibilityRole="header" style={{ flex: 1 }}>{title}</Txt>
                  <IconButton icon="x" label="Fechar" onPress={onClose} size={40} />
                </View>
              </View>
            </GestureDetector>
            {scroll ? (
              <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false} style={{ flexShrink: 1 }}>{body}</ScrollView>
            ) : body}
            {footer ? <View style={{ paddingHorizontal: space.xl, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.lg) }}>{footer}</View> : null}
          </Animated.View>
        </Animated.View>
      </GestureHandlerRootView>
    </Modal>
  );
}
