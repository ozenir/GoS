import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';

import { changePassword, chooseData, type Choice, type Device, listDevices, removeDevice, removeServerAccount, signOut, syncNow, useFinance, useSync } from '@/core';
import { InlineError, Notice } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { confirm, errorMessage, toast } from '@/ui/components/Feedback';
import { TextField } from '@/ui/components/Form';
import { Icon } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt } from '@/ui/components/Txt';
import { DataChoice, ServerSignIn } from '@/ui/domain/ServerSignIn';
import { SYNC } from '@/ui/domain/syncLabel';
import { space, useTheme } from '@/ui/theme';

const when = (t: number) => {
  const d = new Date(t);
  const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  return d.toDateString() === new Date().toDateString() ? `hoje às ${time}` : `${d.toLocaleDateString('pt-BR')} às ${time}`;
};

export default function Servidor() {
  const linked = useFinance((s) => !!s.link);
  return <Screen title="Servidor" demoNotice={false}>{linked ? <Connected /> : <Disconnected />}</Screen>;
}

function Disconnected() {
  const demo = useFinance((s) => s.demo);
  return (
    <>
      <Txt variant="body" tone="secondary">Ligue este aparelho ao seu servidor para ter os mesmos dados no celular e no computador, com backup automático todo dia.</Txt>
      {demo ? <Notice>Os dados de demonstração não vão para o servidor: ao conectar, eles saem deste aparelho.</Notice> : null}
      <ServerSignIn onDone={() => toast('Servidor conectado')} />
      <Notice icon="shield-check">Seus dados ficam no seu PC e nos seus aparelhos. O caminho entre eles é criptografado.</Notice>
    </>
  );
}

function Connected() {
  const { c } = useTheme();
  const url = useFinance((s) => s.link?.url ?? '');
  const user = useFinance((s) => s.link?.user ?? '');
  const { status, lastSync, message } = useSync();
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<'senha' | 'apagar' | null>(null);
  const s = SYNC[status];
  const online = status === 'em-dia' || status === 'sincronizando';

  const load = useCallback(() => listDevices().then(setDevices, () => setDevices(null)), []);
  useEffect(() => { if (online) void load(); }, [online, load]);

  const attempt = async (f: () => Promise<unknown>) => {
    setError(null);
    setBusy(true);
    try { await f(); } catch (e) { setError(errorMessage(e)); }
    setBusy(false);
  };
  const drop = (d: Device) => attempt(async () => {
    if (!(await confirm({ title: `Desconectar ${d.nome}?`, message: 'Ele para de receber mudanças e vai pedir a senha para voltar. Os dados que já estão nele continuam lá.', confirmLabel: 'Desconectar', destructive: true }))) return;
    await removeDevice(d.id);
    await load();
  });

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
      {status === 'entrar' ? <ServerSignIn initial={{ url, user }} onDone={() => toast('Conectado de novo')} /> : null}
      {status === 'escolher' ? <Card><DataChoice busy={busy} error={error} onPick={(x: Choice) => attempt(() => chooseData(x))} /></Card> : <InlineError message={error} />}

      <Group title="Conta">
        <Row first title="Usuário" value={user} />
        <Row title="Endereço" sub={url.replace('https://', '')} />
        {online ? <Row title="Trocar senha" chevron onPress={() => setSheet('senha')} /> : null}
      </Group>
      {online && devices ? (
        <Group title="Aparelhos conectados" footer="Perdeu um aparelho? Desconecte-o aqui e troque a senha.">
          {devices.map((d, i) => (
            <Row key={d.id} first={i === 0} icon="smartphone" title={d.nome} sub={d.este ? 'Este aparelho' : `Visto ${when(d.vista)}`} trailing={d.este ? undefined : <Button small kind="plain" label="Desconectar" hint={d.nome} onPress={() => drop(d)} />} />
          ))}
        </Group>
      ) : null}
      <View style={{ gap: space.md }}>
        <Button
          kind="secondary" icon="unlink" label="Sair do servidor"
          onPress={() => attempt(async () => {
            if (await confirm({ title: 'Sair do servidor?', message: 'Seus dados continuam neste aparelho e no servidor, mas deixam de se atualizar um com o outro.', confirmLabel: 'Sair' })) { signOut(); toast('Este aparelho saiu do servidor'); }
          })}
        />
        {online ? <Button kind="danger" icon="trash-2" label="Apagar conta do servidor" onPress={() => setSheet('apagar')} /> : null}
      </View>
      <PasswordSheet mode={sheet} onClose={() => setSheet(null)} onDone={load} />
    </>
  );
}

function PasswordSheet({ mode, onClose, onDone }: { mode: 'senha' | 'apagar' | null; onClose: () => void; onDone: () => void }) {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const close = () => { setCurrent(''); setNext(''); setError(null); onClose(); };
  const erase = mode === 'apagar';
  const save = async () => {
    setError(null);
    setBusy(true);
    try {
      if (erase) await removeServerAccount(current);
      else await changePassword(current, next);
      toast(erase ? 'Conta apagada do servidor' : 'Senha trocada');
      close();
      onDone();
    } catch (e) {
      setError(errorMessage(e));
    }
    setBusy(false);
  };
  return (
    <Sheet visible={mode !== null} onClose={close} title={erase ? 'Apagar conta do servidor' : 'Trocar senha'}>
      <View style={{ gap: space.lg }}>
        <Txt variant="callout" tone="secondary">{erase ? 'A conta e os dados saem do servidor e os outros aparelhos param de sincronizar. O que está neste aparelho continua aqui. Os backups antigos do PC ainda guardam uma cópia até serem descartados.' : 'Os outros aparelhos vão pedir a senha nova.'}</Txt>
        <Group>
          <TextField first label={erase ? 'Senha' : 'Senha atual'} value={current} onChange={setCurrent} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password" />
          {erase ? null : <TextField label="Nova senha" value={next} onChange={setNext} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />}
        </Group>
        <InlineError message={error} />
        <Button kind={erase ? 'danger' : 'primary'} label={erase ? 'Apagar conta' : 'Trocar senha'} busy={busy} disabled={!current || (!erase && !next)} onPress={save} />
      </View>
    </Sheet>
  );
}
