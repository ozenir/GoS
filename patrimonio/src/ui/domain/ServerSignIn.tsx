import * as Device from 'expo-device';
import { useState } from 'react';
import { Platform, View } from 'react-native';

import { cancelChoice, chooseData, signIn, useFinance, type Choice, type SignInMode } from '@/core';

import { InlineError, Segmented } from '../components/Bits';
import { Button } from '../components/Button';
import { Group } from '../components/Card';
import { errorMessage } from '../components/Feedback';
import { TextField } from '../components/Form';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { space } from '../theme';

/** Nome que aparece na lista de aparelhos conectados. */
function deviceLabel(): string {
  if (Platform.OS !== 'web') return Device.modelName ?? (Platform.OS === 'ios' ? 'iPhone' : 'Android');
  const ua = navigator.userAgent;
  const kind = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'Navegador';
  const app = window.matchMedia('(display-mode: standalone)').matches ? 'app' : /Edg\//.test(ua) ? 'Edge' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : 'Safari';
  return `${kind}, ${app}`;
}

const SAVE: Record<SignInMode, string> = { entrar: 'Entrar', conta: 'Criar conta', recuperar: 'Trocar senha e entrar' };

/** Entrar, criar conta ou trocar a senha esquecida. Também resolve o encontro de dois conjuntos de dados. */
export function ServerSignIn({ onDone, initial }: { onDone: () => void; initial?: { url: string; user: string } }) {
  const [mode, setMode] = useState<SignInMode>('entrar');
  const [url, setUrl] = useState(initial?.url.replace('https://', '') ?? '');
  const [user, setUser] = useState(initial?.user ?? '');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [choosing, setChoosing] = useState(false);

  const attempt = async (f: () => Promise<boolean>) => {
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      if (await f()) { haptic.success(); onDone(); }
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusy(false);
  };
  const submit = () => attempt(async () => {
    const r = await signIn(mode, { url, user, password, code, device: deviceLabel() });
    if (r === 'escolher') setChoosing(true);
    return r === 'pronto';
  });

  if (choosing) {
    return <DataChoice busy={busy} error={error} onPick={(c) => attempt(async () => { await chooseData(c); return true; })} onCancel={() => { cancelChoice(); setChoosing(false); }} />;
  }
  const plain = { autoCapitalize: 'none', autoCorrect: false, spellCheck: false } as const;
  return (
    <View style={{ gap: space.lg }}>
      {mode === 'recuperar'
        ? <Txt variant="callout" tone="secondary">No painel do servidor, no PC, toque em Trocar senha ao lado da sua conta e use o código aqui.</Txt>
        : <Segmented label="Como conectar" value={mode} onChange={(m) => { setMode(m); setError(null); }} options={[{ value: 'entrar', label: 'Já tenho conta' }, { value: 'conta', label: 'Criar conta' }]} />}
      <Group footer={mode === 'entrar' ? undefined : mode === 'conta' ? 'O endereço e o código aparecem no painel do servidor, no PC. A senha precisa de 10 caracteres ou mais.' : 'A nova senha precisa de 10 caracteres ou mais. Os outros aparelhos vão pedir para entrar de novo.'}>
        <TextField first label="Endereço" value={url} onChange={setUrl} placeholder="pc.nome.ts.net" keyboardType="url" autoComplete="off" {...plain} />
        {mode === 'recuperar' ? null : <TextField label="Usuário" value={user} onChange={setUser} placeholder="ana" autoComplete="username" textContentType="username" maxLength={30} {...plain} />}
        {mode === 'entrar' ? null : <TextField label="Código" value={code} onChange={setCode} placeholder="ABCDE-12345" autoComplete="off" maxLength={14} {...plain} autoCapitalize="characters" />}
        <TextField
          label={mode === 'recuperar' ? 'Nova senha' : 'Senha'} value={password} onChange={setPassword} secureTextEntry onSubmitEditing={submit}
          autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} textContentType={mode === 'entrar' ? 'password' : 'newPassword'} {...plain}
        />
      </Group>
      <InlineError message={error} />
      <Button label={SAVE[mode]} busy={busy} onPress={submit} />
      {mode === 'conta' ? null : <Button kind="plain" label={mode === 'entrar' ? 'Esqueci a senha' : 'Voltar'} onPress={() => { setMode(mode === 'entrar' ? 'recuperar' : 'entrar'); setError(null); }} />}
    </View>
  );
}

/** Há dados aqui e no servidor, e só a pessoa sabe o que fazer com eles. */
export function DataChoice({ onPick, onCancel, busy, error }: { onPick: (c: Choice) => void; onCancel?: () => void; busy: boolean; error: string | null }) {
  const n = useFinance((s) => s.transactions.length + s.accounts.length + s.investments.length + s.goals.length);
  return (
    <View style={{ gap: space.lg }}>
      <Txt variant="headline">Há dados neste aparelho e no servidor</Txt>
      <Txt variant="callout" tone="secondary">
        <Txt variant="callout" style={{ fontWeight: '600' }}>Juntar</Txt> mantém os dois. Se você cadastrou as mesmas contas nos dois lugares, elas ficam repetidas.{'\n\n'}
        <Txt variant="callout" style={{ fontWeight: '600' }}>Usar os do servidor</Txt> apaga {n === 1 ? 'o registro' : `os ${n} registros`} deste aparelho.
      </Txt>
      <InlineError message={error} />
      <Button label="Juntar os dois" busy={busy} onPress={() => onPick('juntar')} />
      <Button kind="danger" label="Usar os do servidor" disabled={busy} onPress={() => onPick('servidor')} />
      {onCancel ? <Button kind="plain" label="Cancelar" disabled={busy} onPress={onCancel} /> : null}
    </View>
  );
}
