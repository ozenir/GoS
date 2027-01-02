import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { confirmIdentity, ServerError } from '@/core';

import { useAttempt } from '../domain/useAttempt';
import { space } from '../theme';
import { InlineError } from './Bits';
import { Button } from './Button';
import { SecretField } from './Field';
import { Sheet } from './Sheet';
import { Txt } from './Txt';

let ask: (() => Promise<boolean>) | null = null;

/** Faz a ação; se o servidor pedir a senha de novo, pergunta e repete. Devolve undefined quando a pessoa desiste. */
export async function secure<T>(f: () => Promise<T>): Promise<T | undefined> {
  try {
    return await f();
  } catch (e) {
    if (!(e instanceof ServerError) || e.code !== 'confirmar' || !ask) throw e;
    return (await ask()) ? f() : undefined;
  }
}

export function IdentityHost() {
  const [answer, setAnswer] = useState<((ok: boolean) => void) | null>(null);
  const [password, setPassword] = useState('');
  const { busy, error, attempt, setError } = useAttempt();
  useEffect(() => {
    ask = () => new Promise((ok) => { setPassword(''); setError(null); setAnswer(() => ok); });
    return () => { ask = null; };
  });
  const finish = (ok: boolean) => { answer?.(ok); setAnswer(null); setPassword(''); };
  const save = () => attempt(async () => { await confirmIdentity(password); finish(true); });
  return (
    <Sheet visible={!!answer} onClose={() => finish(false)} title="Confirme que é você">
      <View style={{ gap: space.lg }}>
        <Txt variant="callout" tone="secondary">Esta ação mexe com a segurança da conta. Digite sua senha para continuar.</Txt>
        <SecretField label="Senha" value={password} onChange={setPassword} returnKeyType="go" onSubmitEditing={() => { if (password) void save(); }} />
        <InlineError message={error} />
        <Button label="Continuar" busy={busy} disabled={!password} onPress={save} />
      </View>
    </Sheet>
  );
}
