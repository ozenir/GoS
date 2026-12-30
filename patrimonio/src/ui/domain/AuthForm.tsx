import { useRef, useState, type ComponentRef } from 'react';
import { type TextInput, View } from 'react-native';

import { cancelChoice, type Choice, chooseData, emailProblem, host, passwordProblem, requestReset, resetPassword, serverSendsMail, signIn, useFinance, userProblem } from '@/core';

import { InlineError, Notice, Toggle } from '../components/Bits';
import { Button } from '../components/Button';
import { Field, SecretField } from '../components/Field';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { space } from '../theme';
import { useAttempt } from './useAttempt';

export type AuthMode = 'entrar' | 'conta' | 'esqueci' | 'enviado' | 'codigo';
const SAVE: Record<AuthMode, string> = { entrar: 'Entrar', conta: 'Criar conta', esqueci: 'Enviar link', enviado: 'Voltar para entrar', codigo: 'Salvar nova senha' };
export const AUTH_TITLE: Record<AuthMode, [string, string]> = {
  entrar: ['Entre na sua conta', 'Seus dados ficam no seu servidor, só para você.'],
  conta: ['Crie sua conta', 'Use o código de convite que você recebeu.'],
  esqueci: ['Esqueceu a senha?', 'Informe seu e-mail ou usuário. O link para criar outra chega no e-mail cadastrado.'],
  enviado: ['Veja seu e-mail', 'Se houver uma conta com e-mail confirmado, o link chega em instantes. Ele vale por 30 minutos e só funciona uma vez.'],
  codigo: ['Escolha uma nova senha', 'Todos os aparelhos vão precisar entrar de novo.'],
};

interface Props {
  onDone: () => void;
  initial?: { url: string; user: string };
  onMode?: (m: AuthMode) => void;
  /** Código que veio no link do e-mail. */
  resetCode?: string;
}

/** Entrar, criar conta e recuperar a senha. Também resolve o encontro de dois conjuntos de dados. */
export function AuthForm({ onDone, initial, onMode, resetCode }: Props) {
  const [mode, setMode] = useState<AuthMode>(resetCode ? 'codigo' : 'entrar');
  const [url, setUrl] = useState(initial?.url.replace('https://', '') ?? '');
  const [user, setUser] = useState(initial?.user ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [keep, setKeep] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  /** Se o servidor envia e-mails; `null` enquanto não se sabe. */
  const [mails, setMails] = useState<boolean | null>(null);
  const [choosing, setChoosing] = useState(false);
  const { busy, error, attempt, setError } = useAttempt();
  const next = useRef<ComponentRef<typeof TextInput>>(null);

  const go = (m: AuthMode) => { setMode(m); setPassword(''); setCode(''); setError(null); setNotice(null); onMode?.(m); if (m === 'conta' || m === 'esqueci') serverSendsMail(url).then(setMails, () => {}); };
  const done = () => { haptic.success(); onDone(); };
  const own = [user, email.split('@')[0]];
  const ready = {
    entrar: !!user.trim() && !!password,
    conta: !!code.trim() && !userProblem(user) && (email.trim() ? !emailProblem(email) : mails === false) && !passwordProblem(password, own),
    esqueci: !!user.trim() && mails !== false,
    enviado: true,
    codigo: (!!resetCode || !!code.trim()) && !passwordProblem(password, own),
  }[mode] && (host.hosted || mode === 'enviado' || !!url.trim());

  const submit = () => {
    if (mode === 'enviado') return go('entrar');
    if (!ready) return;
    void attempt(async () => {
      if (mode === 'esqueci') { await requestReset(url, user.trim()); go('enviado'); return; }
      if (mode === 'codigo') {
        const r = await resetPassword(url, resetCode ?? code, password);
        go('entrar');
        setUser(r.usuario);
        setNotice('Senha trocada. Entre com ela para continuar.');
        return;
      }
      if (await signIn(mode, { url, user, password, code, email, keep }) === 'escolher') setChoosing(true);
      else done();
    });
  };

  const again = () => attempt(async () => { await requestReset(url, user.trim()); setNotice('Pedimos outro link. Só o último vale.'); });

  if (choosing) {
    return <DataChoice busy={busy} error={error} onPick={(c) => attempt(async () => { await chooseData(c); done(); })} onCancel={() => { cancelChoice(); setChoosing(false); }} />;
  }
  const askUser = mode === 'entrar' || mode === 'conta' || mode === 'esqueci';
  const askCode = mode === 'conta' || (mode === 'codigo' && !resetCode);
  return (
    <View style={{ gap: space.lg }}>
      {notice ? <Notice icon="circle-check" tone="positive">{notice}</Notice> : null}
      {mode === 'enviado' ? <Notice icon="mail">Não chegou? Veja a caixa de spam. Se a conta não tem e-mail confirmado, peça um código a quem administra o servidor.</Notice> : null}
      {mode === 'esqueci' && mails === false ? <Notice icon="info">Este servidor ainda não envia e-mails. Peça um código a quem administra e toque em Tenho um código.</Notice> : null}
      {host.hosted || mode === 'enviado' ? null : <Field label="Endereço do servidor" value={url} onChange={setUrl} placeholder="pc.nome.ts.net" keyboardType="url" autoComplete="off" />}
      {askCode ? <Field label="Código" value={code} onChange={setCode} placeholder="ABCD-1234-EFGH" autoComplete="off" autoCapitalize="characters" maxLength={20} /> : null}
      {askUser ? (
        <Field
          key={mode} label={mode === 'conta' ? 'Usuário' : 'E-mail ou usuário'} value={user} onChange={setUser} problem={mode === 'conta' ? userProblem(user) : null}
          autoComplete="username" textContentType="username" keyboardType={mode === 'conta' ? 'default' : 'email-address'} maxLength={mode === 'conta' ? 30 : 254}
          returnKeyType={mode === 'esqueci' ? 'send' : 'next'} submitBehavior="submit" onSubmitEditing={() => (mode === 'esqueci' ? submit() : next.current?.focus())}
        />
      ) : null}
      {mode === 'conta' ? <Field label={mails === false ? 'E-mail (opcional)' : 'E-mail'} value={email} onChange={setEmail} problem={emailProblem(email)} autoComplete="email" textContentType="emailAddress" keyboardType="email-address" maxLength={254} hint={<Txt variant="caption" tone="secondary" style={{ marginLeft: space.xs }}>{mails === false ? 'Para recuperar a senha quando o envio for ligado.' : 'Você recebe um link para confirmar a conta. É por ele que se recupera a senha.'}</Txt>} /> : null}
      {mode === 'esqueci' || mode === 'enviado' ? null : (
        <SecretField key={`s-${mode}`} inputRef={next} label={mode === 'codigo' ? 'Nova senha' : 'Senha'} fresh={mode !== 'entrar'} own={own} value={password} onChange={setPassword} maxLength={256} returnKeyType="go" onSubmitEditing={submit} />
      )}
      {host.hosted && (mode === 'entrar' || mode === 'conta') ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.xs }}>
          <View style={{ flex: 1 }}>
            <Txt variant="callout">Manter conectado</Txt>
            <Txt variant="caption" tone="secondary">{keep ? 'Por até 30 dias sem uso. Só em aparelho seu.' : 'Desligado, a sessão acaba ao fechar o navegador.'}</Txt>
          </View>
          <Toggle label="Manter conectado" value={keep} onChange={setKeep} />
        </View>
      ) : null}
      <InlineError message={error} />
      <Button label={SAVE[mode]} busy={busy} disabled={!ready} onPress={submit} />
      {mode === 'entrar' ? (
        <View style={{ gap: space.xs }}>
          <Button kind="plain" label="Esqueci minha senha" disabled={busy} onPress={() => go('esqueci')} />
          <Button kind="plain" label="Tenho um código de convite" disabled={busy} onPress={() => go('conta')} />
        </View>
      ) : mode === 'enviado' ? <Button kind="plain" label="Enviar outro link" disabled={busy} onPress={again} /> : (
        <View style={{ gap: space.xs }}>
          {mode === 'esqueci' ? <Button kind="plain" label="Tenho um código para trocar a senha" disabled={busy} onPress={() => go('codigo')} /> : null}
          <Button kind="plain" label="Voltar para entrar" disabled={busy} onPress={() => go('entrar')} />
        </View>
      )}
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
