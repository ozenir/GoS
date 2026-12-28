import { useEffect, useState } from 'react';
import { Alert, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { elevation, radius, space, useTheme } from '../theme';
import { haptic } from '../haptics';
import { Button } from './Button';
import { Icon } from './Icon';
import { Txt } from './Txt';

interface ConfirmOptions { title: string; message?: string; confirmLabel: string; cancelLabel?: string; destructive?: boolean; altLabel?: string }
type ConfirmResult = 'confirm' | 'alt' | null;
type Pending = ConfirmOptions & { resolve: (r: ConfirmResult) => void };

let showDialog: ((p: Pending) => void) | null = null;
let showToast: ((m: string) => void) | null = null;

/** Alerta do sistema no iOS/Android; diálogo próprio na web, onde ele não existe. */
export function choose(o: ConfirmOptions): Promise<ConfirmResult> {
  return new Promise((resolve) => {
    if (o.destructive) haptic.warning();
    if (Platform.OS === 'web') {
      if (showDialog) showDialog({ ...o, resolve });
      else resolve(null);
      return;
    }
    Alert.alert(
      o.title,
      o.message,
      [
        { text: o.cancelLabel ?? 'Cancelar', style: 'cancel', onPress: () => resolve(null) },
        ...(o.altLabel ? [{ text: o.altLabel, style: o.destructive ? ('destructive' as const) : ('default' as const), onPress: () => resolve('alt') }] : []),
        { text: o.confirmLabel, style: o.destructive ? 'destructive' : 'default', onPress: () => resolve('confirm') },
      ],
      { cancelable: true, onDismiss: () => resolve(null) },
    );
  });
}

export const confirm = async (o: ConfirmOptions) => (await choose(o)) === 'confirm';
export const toast = (message: string) => showToast?.(message);

export const errorMessage = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Algo não saiu como esperado. Tente de novo.');

export function FeedbackHost() {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => {
    let n = 0;
    showDialog = setPending;
    showToast = (text) => setMessage({ id: ++n, text });
    return () => {
      showDialog = null;
      showToast = null;
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(null), 2800);
    return () => clearTimeout(t);
  }, [message]);

  const finish = (r: ConfirmResult) => {
    pending?.resolve(r);
    setPending(null);
  };

  return (
    <>
      {message ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 96, alignItems: 'center', paddingHorizontal: space.xl }}>
          <Animated.View
            key={message.id}
            entering={FadeInDown.duration(220)}
            exiting={FadeOutDown.duration(180)}
            accessibilityLiveRegion="polite"
            style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: c.ink, paddingVertical: 12, paddingHorizontal: 18, borderRadius: radius.pill }, elevation(c, isDark, 2)]}>
            <Icon name="check" size={17} color={c.onInk} strokeWidth={2.4} />
            <Txt variant="sub" tone="onInk" style={{ flexShrink: 1 }}>{message.text}</Txt>
          </Animated.View>
        </View>
      ) : null}
      {pending ? (
        <Modal transparent visible animationType="fade" onRequestClose={() => finish(null)}>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
            <Pressable accessibilityLabel="Cancelar" style={[StyleSheet.absoluteFill, { backgroundColor: c.scrim }]} onPress={() => finish(null)} />
            <View accessibilityRole="alert" style={[{ width: '100%', maxWidth: 340, backgroundColor: c.raised, borderRadius: radius.card, padding: space.xxl, gap: space.sm }, elevation(c, isDark, 3)]}>
              <Txt variant="headline" align="center">{pending.title}</Txt>
              {pending.message ? <Txt variant="sub" tone="secondary" align="center">{pending.message}</Txt> : null}
              <View style={{ gap: space.sm, marginTop: space.md }}>
                <Button label={pending.confirmLabel} kind={pending.destructive ? 'danger' : 'primary'} onPress={() => finish('confirm')} />
                {pending.altLabel ? <Button label={pending.altLabel} kind={pending.destructive ? 'danger' : 'secondary'} onPress={() => finish('alt')} /> : null}
                <Button label={pending.cancelLabel ?? 'Cancelar'} kind="plain" onPress={() => finish(null)} />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </>
  );
}
