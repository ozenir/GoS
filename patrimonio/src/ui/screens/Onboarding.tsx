import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { host, useFinance } from '@/core';

import { InlineError } from '../components/Bits';
import { Button } from '../components/Button';
import { AuthForm } from '../domain/AuthForm';
import { Icon, type IconName } from '../components/Icon';
import { errorMessage } from '../components/Feedback';
import { Glow } from '../components/Glow';
import { Logo } from '../components/Logo';
import { Press } from '../components/Press';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { KeyboardForm } from '../keyboard';
import { GUTTER, elevation, font, radius, space, useTheme } from '../theme';

/** Primeira abertura: nome e uma única escolha. */
export function Onboarding() {
  const { c, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const loadDemo = useFinance((s) => s.loadDemo);
  const startEmpty = useFinance((s) => s.startEmpty);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [server, setServer] = useState(false);

  const begin = (demo: boolean) => {
    setError(null);
    if (!demo && !name.trim()) {
      setError('Conte como podemos chamar você.');
      return;
    }
    try {
      if (demo) loadDemo(name.trim() || undefined);
      else startEmpty(name.trim());
      haptic.success();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const enter = (i: number) => (reduceMotion ? undefined : FadeInDown.delay(80 * i).duration(420));

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <KeyboardForm bottomOffset={96} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingTop: insets.top + space.huge, paddingBottom: insets.bottom + space.xxl }}>
        <Glow top={0} height={640} />
        <View style={{ width: '100%', maxWidth: 480, paddingHorizontal: GUTTER + 4, flex: 1, gap: space.xxxl }}>
          <Animated.View entering={enter(0)} style={{ gap: space.xxl }}>
            <Logo size={64} />
            <View style={{ gap: space.sm }}>
              <Txt variant="hero" accessibilityRole="header" style={{ fontSize: 38, lineHeight: 44 }}>Seu dinheiro,{'\n'}por inteiro.</Txt>
              <Txt variant="body" tone="secondary">Contas, cartões, investimentos, bens e dívidas em um só lugar, para você ver seu patrimônio de verdade.</Txt>
            </View>
          </Animated.View>

          <Animated.View entering={enter(1)} style={{ gap: space.sm }}>
            <Txt variant="sub" tone="secondary" style={{ marginLeft: space.xs }}>Como podemos chamar você?</Txt>
            <View style={[{ backgroundColor: c.surface, borderRadius: radius.lg, borderCurve: 'continuous' }, elevation(c, isDark, 1)]}>
              <TextInput
                accessibilityLabel="Seu nome"
                value={name}
                onChangeText={(t) => { setName(t); setError(null); }}
                placeholder="Seu nome"
                placeholderTextColor={c.textTertiary}
                selectionColor={c.accent}
                autoComplete="given-name"
                textContentType="givenName"
                autoCapitalize="words"
                keyboardAppearance={isDark ? 'dark' : 'light'}
                returnKeyType="done"
                maxLength={40}
                maxFontSizeMultiplier={1.5}
                style={{ fontFamily: font.semibold, fontSize: 18, color: c.text, paddingHorizontal: space.lg, minHeight: 56, ...({ outlineStyle: 'none' } as object) }}
              />
            </View>
            <InlineError message={error} />
          </Animated.View>

          <Animated.View entering={enter(2)} style={{ gap: space.md }}>
            <Choice primary icon="sprout" title="Começar do zero" body="Cadastre suas contas e veja tudo ganhar forma." onPress={() => begin(false)} />
            {host.hosted ? null : <Choice icon="sparkles" title="Explorar com dados de demonstração" body="Um ano de movimentações fictícias, sempre identificadas. Apague quando quiser." onPress={() => begin(true)} />}
            {host.kind === 'web' ? null : <Button kind="plain" label="Já uso em outro aparelho" onPress={() => setServer(true)} />}
          </Animated.View>

          <View style={{ flex: 1, justifyContent: 'flex-end' }}>
            <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="lock" size={15} color={c.textSecondary} />
              <Txt variant="caption" tone="secondary" style={{ flexShrink: 1 }}>{host.hosted ? 'Seus dados ficam no seu servidor.' : 'Seus dados ficam neste aparelho.'}</Txt>
            </View>
          </View>
        </View>
      </KeyboardForm>
      <Sheet visible={server} onClose={() => setServer(false)} title="Conectar ao meu servidor">
        <AuthForm onDone={() => setServer(false)} />
      </Sheet>
    </View>
  );
}

function Choice({ icon, title, body, onPress, primary }: { icon: IconName; title: string; body: string; onPress: () => void; primary?: boolean }) {
  const { c, isDark } = useTheme();
  const fg = primary ? c.onInk : c.text;
  return (
    <Press
      accessibilityLabel={`${title}. ${body}`}
      onPress={onPress}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: space.lg, padding: space.xl, borderRadius: radius.card, borderCurve: 'continuous', backgroundColor: primary ? c.ink : c.surface }, elevation(c, isDark, 1)]}>
      <Icon name={icon} size={26} color={fg} />
      <View style={{ flex: 1, gap: 3 }}>
        <Txt variant="headline" color={fg}>{title}</Txt>
        <Txt variant="sub" color={primary ? c.onInk : c.textSecondary} style={primary ? { opacity: 0.8 } : undefined}>{body}</Txt>
      </View>
      <Icon name="arrow-right" size={20} color={fg} />
    </Press>
  );
}
