import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, View } from 'react-native';

import { refreshMe, resendEmail, useAccount, useFinance } from '@/core';

import { InlineError } from '../components/Bits';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { toast } from '../components/Feedback';
import { ColorIcon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { space, useTheme } from '../theme';
import { useAttempt } from './useAttempt';

let later = false;

/** Lembra de confirmar ou cadastrar o e-mail. No início, some até o app abrir de novo com "Agora não". */
export function EmailReminder({ home, onAdd }: { home?: boolean; onAdd?: () => void }) {
  const { c } = useTheme();
  const linked = useFinance((s) => !!s.link && !s.demo);
  const me = useAccount((s) => s.me);
  const [gone, setGone] = useState(home && later);
  const { busy, error, attempt } = useAttempt();
  const waiting = me?.emailPendente;
  const show = linked && !!me?.correio && !gone && (!me.email || (!home && !!waiting));
  // O link costuma abrir em outro app: ao voltar para cá, confere se já foi confirmado.
  useEffect(() => {
    if (!show) return;
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refreshMe().catch(() => {}); });
    return () => sub.remove();
  }, [show]);
  if (!show) return null;
  const act = () => {
    if (!waiting) { if (onAdd) onAdd(); else router.push('/servidor?email=1'); return; }
    void attempt(async () => { await resendEmail(); toast('Outro link a caminho do seu e-mail'); });
  };
  return (
    <Card style={{ gap: space.lg }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
        <ColorIcon name="mail" size={28} color={c.text} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="headline">{waiting ? 'Confirme seu e-mail' : 'Cadastre seu e-mail'}</Txt>
          <Txt variant="sub" tone="secondary">{waiting ? `Abra a mensagem que enviamos para ${waiting} e toque no botão. Não achou? Veja o spam ou peça outro link.` : 'Se você esquecer a senha, é nele que chega o link para criar outra.'}</Txt>
        </View>
      </View>
      <InlineError message={error} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
        <Button small label={waiting ? 'Enviar outro link' : 'Cadastrar e-mail'} busy={busy} onPress={act} />
        {home ? <Button small kind="plain" label="Agora não" disabled={busy} onPress={() => { later = true; setGone(true); }} /> : null}
      </View>
    </Card>
  );
}
