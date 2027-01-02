import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { confirmEmail, emailLink, hideLink, host, leaveLink, useAccount, useFinance } from '@/core';

import { Notice } from '../components/Bits';
import { Button } from '../components/Button';
import { errorMessage } from '../components/Feedback';
import { Glow } from '../components/Glow';
import { Icon, type IconName } from '../components/Icon';
import { Logo } from '../components/Logo';
import { Txt } from '../components/Txt';
import { AUTH_TITLE, AuthForm, type AuthMode } from '../domain/AuthForm';
import { Install } from '../domain/Install';
import { KeyboardForm } from '../keyboard';
import { GUTTER, elevation, radius, space, useLayout, useTheme } from '../theme';

/** Porta de entrada quando o app é aberto no endereço do servidor. */
export function AuthScreen() {
  const { c, isDark } = useTheme();
  const { wide } = useLayout();
  const insets = useSafeAreaInsets();
  const user = useFinance((s) => s.link?.user ?? '');
  const notice = useAccount((s) => s.notice);
  const [link] = useState(emailLink);
  const [mode, setMode] = useState<AuthMode>(link?.kind === 'redefinir' ? 'codigo' : 'entrar');
  const [title, sub] = AUTH_TITLE[mode];
  useEffect(() => { const t = setTimeout(hideLink, 0); return () => clearTimeout(t); }, []);

  const form = link?.kind === 'confirmar-email' ? <ConfirmEmail code={link.code} /> : (
    <>
      <View style={{ gap: space.sm }}>
        <Txt variant="largeTitle" accessibilityRole="header">{title}</Txt>
        <Txt variant="body" tone="secondary">{sub}</Txt>
      </View>
      {notice ? <Notice icon="info">{notice}</Notice> : null}
      {user && mode === 'entrar' && !notice ? <Notice icon="lock">{`Sua sessão acabou. Entre como ${user} para continuar de onde parou.`}</Notice> : null}
      <AuthForm initial={{ url: host.origin, user }} onMode={setMode} resetCode={link?.code} onDone={() => { if (link) leaveLink(); }} />
    </>
  );
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
      {wide ? <Side /> : null}
      <View style={{ flex: 1 }}>
        <KeyboardForm bottomOffset={96} contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: wide ? 'center' : 'flex-start', paddingTop: insets.top + (wide ? space.xxl : space.huge), paddingBottom: insets.bottom + space.xxl }}>
          {wide ? null : <Glow top={0} height={560} />}
          <View style={[{ width: '100%', maxWidth: wide ? 440 : 480, paddingHorizontal: GUTTER + 4, gap: space.xxl }]}>
            {wide ? null : <Logo size={52} />}
            {wide || link ? null : <Install card />}
            {form}
          </View>
        </KeyboardForm>
      </View>
    </View>
  );

  function Side() {
    const points: [IconName, string][] = [['shield-check', 'Senhas e dados criptografados no seu servidor'], ['smartphone', 'Os mesmos números em todos os aparelhos'], ['eye-off', 'As finanças de cada pessoa só aparecem para ela']];
    return (
      <View style={[{ flex: 1, maxWidth: 620, margin: space.xl, marginRight: 0, borderRadius: radius.card, overflow: 'hidden', backgroundColor: c.surface, padding: space.huge, justifyContent: 'space-between' }, elevation(c, isDark, 1)]}>
        <Glow top={0} height={900} />
        <Logo size={64} />
        <View style={{ gap: space.xxxl }}>
          <Txt variant="hero">Seu dinheiro,{'\n'}por inteiro.</Txt>
          <View style={{ gap: space.lg }}>
            {points.map(([icon, text]) => (
              <View key={text} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
                <Icon name={icon} size={20} color={c.textSecondary} />
                <Txt variant="callout" tone="secondary" style={{ flex: 1 }}>{text}</Txt>
              </View>
            ))}
          </View>
        </View>
      </View>
    );
  }
}

function ConfirmEmail({ code }: { code: string }) {
  const { c } = useTheme();
  const [state, setState] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // Só com o toque: programas de e-mail abrem links sozinhos para verificar.
  const run = () => {
    setBusy(true);
    confirmEmail(code).then(() => setState({ ok: true, text: 'Agora ele serve para entrar e para recuperar a senha.' }), (e: unknown) => setState({ ok: false, text: errorMessage(e) })).finally(() => setBusy(false));
  };
  useEffect(() => () => setBusy(false), []);
  return (
    <View style={{ gap: space.xl }}>
      <Icon name={state ? (state.ok ? 'circle-check' : 'circle-alert') : 'mail'} size={36} color={state ? (state.ok ? c.positive : c.negative) : c.text} />
      <View style={{ gap: space.sm }} accessibilityLiveRegion="polite">
        <Txt variant="largeTitle" accessibilityRole="header">{state ? (state.ok ? 'E-mail confirmado' : 'Não foi possível confirmar') : 'Confirme seu e-mail'}</Txt>
        <Txt variant="body" tone="secondary">{state?.text ?? 'Toque no botão para ligar este e-mail à sua conta.'}</Txt>
      </View>
      {state ? <Button label="Abrir o app" onPress={leaveLink} /> : <Button label="Confirmar e-mail" busy={busy} onPress={run} />}
    </View>
  );
}
