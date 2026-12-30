import { useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Spot } from '@/ui/tour/Spot';

import {
  changeEmail, changePassword, chooseData, type Choice, confirmIdentity, type Device, emailProblem, type Exported, exportServerData, host, listDevices, passwordProblem, refreshMe, removeDevice, removeOtherDevices,
  removeServerAccount, serverUrl, signOut, syncNow, useAccount, useFinance, useSync,
} from '@/core';
import { InlineError, Notice } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { confirm, errorMessage, toast } from '@/ui/components/Feedback';
import { Field, SecretField } from '@/ui/components/Field';
import { Icon } from '@/ui/components/Icon';
import { secure } from '@/ui/components/Identity';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { ROLE } from '@/ui/domain/accountText';
import { AuthForm, DataChoice } from '@/ui/domain/AuthForm';
import { EmailReminder } from '@/ui/domain/EmailReminder';
import { ExportResult } from '@/ui/domain/ExportResult';
import { SYNC } from '@/ui/domain/syncLabel';
import { useAttempt } from '@/ui/domain/useAttempt';
import { day, when } from '@/ui/domain/when';
import { space, useTheme } from '@/ui/theme';

export default function Servidor() {
  const linked = useFinance((s) => !!s.link);
  return <Screen title={linked ? 'Conta e segurança' : 'Servidor'} demoNotice={false}>{linked ? <Connected /> : host.kind === 'web' ? <OpenServer /> : <Disconnected />}</Screen>;
}

/** Navegadores só guardam a sessão com segurança no endereço do próprio servidor: é lá que o app precisa ser aberto. */
function OpenServer() {
  const [url, setUrl] = useState('');
  const { error, attempt } = useAttempt();
  const open = () => attempt(async () => { window.location.assign(serverUrl(url)); });
  return (
    <>
      <Txt variant="body" tone="secondary">Com o servidor no seu PC, o app abre no endereço dele, com sua conta, os mesmos dados em todos os aparelhos e backup todo dia.</Txt>
      <Field label="Endereço do servidor" value={url} onChange={setUrl} placeholder="pc.nome.ts.net" keyboardType="url" autoComplete="off" returnKeyType="go" onSubmitEditing={open} />
      <InlineError message={error} />
      <Button label="Abrir meu servidor" icon="arrow-right" disabled={!url.trim()} onPress={open} />
      <Notice icon="info">Para levar o que já está aqui: em Configurações, exporte um backup e depois restaure esse arquivo no app aberto pelo servidor.</Notice>
      <Notice icon="smartphone">No iPhone, abra o endereço no Safari e use Adicionar à Tela de Início para ter o ícone do novo app.</Notice>
    </>
  );
}

function Disconnected() {
  const demo = useFinance((s) => s.demo);
  return (
    <>
      <Txt variant="body" tone="secondary">Ligue este aparelho ao seu servidor para ter os mesmos dados no celular e no computador, com backup automático todo dia.</Txt>
      {demo ? <Notice>Os dados de demonstração não vão para o servidor: ao conectar, eles saem deste aparelho.</Notice> : null}
      <AuthForm onDone={() => toast('Servidor conectado')} />
      <Notice icon="shield-check">Seus dados ficam no seu PC e nos seus aparelhos. O caminho entre eles é criptografado.</Notice>
    </>
  );
}

type Dialog = 'senha' | 'email' | 'apagar' | null;

function Connected() {
  const { c } = useTheme();
  const { email: ask } = useLocalSearchParams<{ email?: string }>();
  const url = useFinance((s) => s.link?.url ?? '');
  const user = useFinance((s) => s.link?.user ?? '');
  const me = useAccount((s) => s.me);
  const { status, lastSync, message } = useSync();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [out, setOut] = useState<Exported | null>(null);
  const [dialog, setDialog] = useState<Dialog>(ask ? 'email' : null);
  const { busy, error, attempt, setError } = useAttempt();
  const s = SYNC[status];
  const online = status === 'em-dia' || status === 'sincronizando';

  const load = useCallback(() => Promise.all([refreshMe().catch(() => {}), listDevices().then(setDevices, () => setDevices(null))]), []);
  useEffect(() => { if (online) void load(); }, [online, load]);

  const drop = (d: Device) => attempt(async () => {
    if (!(await confirm({ title: `Desconectar ${d.nome}?`, message: 'Os dados saem dele assim que ele falar com o servidor. O que ainda não foi enviado se perde.', confirmLabel: 'Desconectar', destructive: true }))) return;
    if (await secure(() => removeDevice(d.id))) toast('Aparelho desconectado');
    await load();
  });
  const others = devices?.filter((d) => !d.este).length ?? 0;
  const leave = () => attempt(async () => {
    const ok = await confirm(host.hosted
      ? { title: 'Sair da conta?', message: 'Suas últimas mudanças são enviadas e os dados saem deste navegador.', confirmLabel: 'Sair' }
      : { title: 'Sair do servidor?', message: 'Seus dados continuam neste aparelho e no servidor, mas deixam de se atualizar um com o outro.', confirmLabel: 'Sair' });
    if (ok) { await signOut(); toast(host.hosted ? 'Você saiu da conta' : 'Este aparelho saiu do servidor'); }
  });
  const may = (p: string) => !!me?.permissoes.includes(p);

  return (
    <>
      <Card style={{ gap: space.lg }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <Icon name={s.icon} size={26} color={{ positive: c.positive, negative: c.negative, warning: c.warning, secondary: c.textSecondary }[s.tone]} />
          <View style={{ flex: 1, gap: 2 }} accessibilityLiveRegion="polite">
            <Txt variant="headline">{s.label}</Txt>
            <Txt variant="sub" tone="secondary">{message ?? (lastSync ? `Atualizado ${when(lastSync)}` : 'Pode continuar usando o app normalmente.')}</Txt>
          </View>
        </View>
        {status === 'entrar' || status === 'escolher' ? null : <Button kind="secondary" icon="refresh-cw" label="Sincronizar agora" busy={busy} onPress={() => attempt(syncNow)} />}
      </Card>
      {status === 'entrar' ? <AuthForm initial={{ url, user }} onDone={() => toast('Conectado de novo')} /> : null}
      {status === 'escolher' ? <Card><DataChoice busy={busy} error={error} onPick={(x: Choice) => attempt(() => chooseData(x))} /></Card> : <InlineError message={error} />}

      {online ? <EmailReminder onAdd={() => setDialog('email')} /> : null}
      <Spot id="conta.dados">
      <Group title="Conta" footer={me && !me.correio ? 'O servidor ainda não envia e-mails. Quem administra liga em Envio de e-mail, no painel do PC. Até lá, a senha se recupera com um código.' : undefined}>
        <Row first title="Usuário" value={user} />
        {me ? <Row title="Função" value={ROLE[me.papel].label} /> : null}
        {online && me ? <Row title="E-mail" sub={me.emailPendente ? `Falta confirmar ${me.emailPendente}` : undefined} value={me.email ?? (me.emailPendente ? undefined : 'Adicionar')} chevron onPress={() => setDialog('email')} /> : null}
        {online && me ? <Row title="Senha" sub={`Trocada em ${day(me.senhaEm)}`} chevron onPress={() => setDialog('senha')} /> : null}
        {host.hosted ? null : <Row title="Endereço" sub={url.replace('https://', '')} />}
      </Group>
      </Spot>

      {online && may('usuarios:ver') ? (
        <Group title={me?.organizacao}>
          <Row first icon="users" title="Usuários" href="/usuarios" />
          {may('auditoria:ver') ? <Row icon="file-text" title="Auditoria" href="/atividade?tudo=1" /> : null}
        </Group>
      ) : null}

      {online && devices ? (
        <Spot id="conta.aparelhos">
        <Group title="Onde sua conta está aberta" footer="Não reconhece algum? Desconecte-o e troque a senha.">
          {devices.map((d, i) => (
            <Row
              key={d.id} first={i === 0} icon={/Mac|Windows|Navegador/.test(d.nome) ? 'monitor' : 'smartphone'} title={d.nome} sub={`${d.este ? 'Este aparelho' : `Visto ${when(d.vista)}`} · ${d.ip}`}
              trailing={d.este ? undefined : <Button small kind="plain" label="Desconectar" hint={d.nome} onPress={() => drop(d)} />}
            />
          ))}
          {others > 1 ? <Row icon="unlink" title="Desconectar todos os outros" onPress={() => attempt(async () => {
            if (!(await confirm({ title: `Desconectar ${others} aparelhos?`, message: 'Os dados saem deles, e o que ainda não foi enviado se perde.', confirmLabel: 'Desconectar', destructive: true }))) return;
            if (await secure(removeOtherDevices)) toast('Os outros foram desconectados');
            await load();
          })} /> : null}
          <Row icon="clock" title="Atividade da conta" href="/atividade" />
        </Group>
        </Spot>
      ) : null}

      {online ? (
        <View style={{ gap: space.md }}>
          <Group title="Seus dados no servidor" footer="O arquivo traz tudo o que o servidor guarda sobre você: conta, finanças, aparelhos e atividade.">
            <Row first icon="download" title="Baixar meus dados" chevron onPress={() => attempt(async () => { setOut(null); setOut(await secure(exportServerData) ?? null); })} />
          </Group>
          <ExportResult value={out} onChange={setOut} onError={(e) => setError(errorMessage(e))} />
        </View>
      ) : null}
      <View style={{ gap: space.md }}>
        <Button kind="secondary" icon="log-out" label={host.hosted ? 'Sair da conta' : 'Sair do servidor'} onPress={leave} />
        {online ? <Button kind="danger" icon="trash-2" label="Excluir minha conta" onPress={() => setDialog('apagar')} /> : null}
      </View>
      <AccountSheet mode={dialog} email={me?.email ?? me?.emailPendente ?? ''} user={user} onClose={() => setDialog(null)} onDone={load} />
    </>
  );
}

const TEXT = {
  senha: ['Trocar senha', 'Trocar senha', 'Os outros aparelhos vão precisar entrar de novo com a senha nova.'],
  email: ['E-mail', 'Salvar', 'Enviamos um link para confirmar que ele é seu.'],
  apagar: ['Excluir minha conta', 'Excluir conta', 'A conta e todos os dados saem do servidor agora, e os outros aparelhos são desconectados. Um espaço compartilhado continua para as outras pessoas. Os backups que já existem no PC guardam uma cópia criptografada até serem descartados.'],
} as const;

function AccountSheet({ mode, email, user, onClose, onDone }: { mode: Dialog; email: string; user: string; onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [address, setAddress] = useState<string | null>(null);
  const [shown, setShown] = useState<Exclude<Dialog, null>>('senha');
  const { busy, error, attempt, setError } = useAttempt();
  if (mode && mode !== shown) setShown(mode);
  const mail = address ?? email;
  const own = [user, email.split('@')[0]];
  const ready = !!current && (shown !== 'senha' || !passwordProblem(next, own)) && (shown !== 'email' || (mail.trim() ? !emailProblem(mail) : !!email));
  const close = () => { setCurrent(''); setNext(''); setAddress(null); setError(null); onClose(); };
  const save = () => attempt(async () => {
    if (!ready) return;
    if (shown === 'apagar') { await removeServerAccount(current); toast('Conta excluída'); close(); return; }
    if (shown === 'senha') await changePassword(current, next);
    else { await confirmIdentity(current); await changeEmail(mail.trim()); }
    toast(shown === 'senha' ? 'Senha trocada' : mail.trim() ? 'Veja o link no seu e-mail' : 'E-mail removido');
    close();
    onDone();
  });
  const [title, label, text] = TEXT[shown];
  return (
    <Sheet visible={mode !== null} onClose={close} title={title}>
      <View style={{ gap: space.lg }}>
        <Txt variant="callout" tone="secondary">{text}{shown === 'email' && email ? ' Até lá, vale o atual. Deixe em branco para remover.' : ''}{shown === 'apagar' && !host.hosted ? ' O que está neste aparelho continua aqui.' : ''}</Txt>
        {shown === 'email' ? <Field label="E-mail" value={mail} onChange={setAddress} problem={mail.trim() ? emailProblem(mail) : null} keyboardType="email-address" autoComplete="email" textContentType="emailAddress" maxLength={254} /> : null}
        <SecretField label={shown === 'senha' ? 'Senha atual' : 'Sua senha'} value={current} onChange={setCurrent} />
        {shown === 'senha' ? <SecretField fresh own={own} label="Nova senha" value={next} onChange={setNext} returnKeyType="go" onSubmitEditing={save} /> : null}
        <InlineError message={error} />
        <Button kind={shown === 'apagar' ? 'danger' : 'primary'} label={label} busy={busy} disabled={!ready} onPress={save} />
      </View>
    </Sheet>
  );
}
