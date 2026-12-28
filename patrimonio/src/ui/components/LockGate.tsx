import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState, Modal, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { lock, useFinance } from '@/core';

import { space, useTheme } from '../theme';
import { Button } from './Button';
import { errorMessage } from './Feedback';
import { Glow } from './Glow';
import { Logo } from './Logo';
import { Txt } from './Txt';

/**
 * Bloqueio do app. Enquanto o app está inativo o conteúdo fica coberto (seletor de apps);
 * depois de ir ao segundo plano, exige biometria ou senha do aparelho.
 */
export function LockGate({ children }: { children: ReactNode }) {
  const enabled = useFinance((s) => s.settings.appLock && s.profile.onboarded);
  const [locked, setLocked] = useState(enabled);
  const [covered, setCovered] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asking = useRef(false);

  const unlock = useCallback(async () => {
    if (asking.current) return;
    asking.current = true;
    setError(null);
    try {
      if (await lock.authenticate()) setLocked(false);
      else setError('Não foi possível confirmar sua identidade.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      asking.current = false;
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'background' && !asking.current) setLocked(true);
      setCovered(state !== 'active');
    });
    return () => sub.remove();
  }, [enabled]);

  // Pede a identificação ao abrir e ao voltar para o app.
  useEffect(() => {
    if (!enabled || !locked || covered) return;
    const t = setTimeout(unlock, 0);
    return () => clearTimeout(t);
  }, [enabled, locked, covered, unlock]);

  const hide = enabled && (locked || covered);
  const cover = hide ? <LockCover error={error} onUnlock={locked && !covered ? unlock : undefined} /> : null;
  return (
    <>
      <View style={{ flex: 1 }} aria-hidden={hide} importantForAccessibility={hide ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={hide}>{children}</View>
      {cover === null ? null : Platform.OS === 'ios' ? (
        <FullWindowOverlay>{cover}</FullWindowOverlay>
      ) : Platform.OS === 'android' ? (
        <Modal visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={() => {}}>{cover}</Modal>
      ) : cover}
    </>
  );
}

function LockCover({ error, onUnlock }: { error: string | null; onUnlock?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: space.xxxl, gap: space.lg }]}>
      <Glow top={0} height={600} />
      <Logo size={72} />
      <Txt variant="title">Patrimônio</Txt>
      {onUnlock ? (
        <>
          <Txt variant="callout" tone="secondary" align="center" accessibilityLiveRegion="polite">{error ?? 'Seus dados estão protegidos.'}</Txt>
          <Button label="Desbloquear" icon="lock-open" onPress={onUnlock} style={{ marginTop: space.md }} />
        </>
      ) : null}
    </View>
  );
}
