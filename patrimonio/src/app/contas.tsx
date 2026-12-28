import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatDate, INSTITUTIONS, institutionById, useAccountBalances, useFinance, useToday, type Connection } from '@/core';
import { DemoTag, EmptyState, InlineError, Notice, Tag } from '@/ui/components/Bits';
import { Button } from '@/ui/components/Button';
import { Card, Group, MoreLink, SectionHeader } from '@/ui/components/Card';
import { confirm, errorMessage, toast } from '@/ui/components/Feedback';
import { Icon, type IconName } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Sheet } from '@/ui/components/Sheet';
import { Txt, type Tone } from '@/ui/components/Txt';
import { BankBadge } from '@/ui/domain/Bank';
import { ACCOUNT_KIND } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { font, radius, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const STATUS: Record<Connection['status'], { label: string; tone: Tone; icon: IconName }> = {
  ativa: { label: 'Ativa', tone: 'positive', icon: 'check' },
  sincronizando: { label: 'Atualizando', tone: 'accent', icon: 'refresh-cw' },
  expirada: { label: 'Expirada', tone: 'warning', icon: 'clock' },
  erro: { label: 'Com erro', tone: 'negative', icon: 'circle-alert' },
};

function lastSync(iso: string | undefined): string {
  if (!iso) return 'Ainda não sincronizada';
  const d = new Date(iso);
  const minutes = Math.round((Date.now() - d.getTime()) / 60000);
  if (minutes < 1) return 'Atualizada agora';
  if (minutes < 60) return `Atualizada há ${minutes} min`;
  if (minutes < 60 * 24) return `Atualizada há ${Math.floor(minutes / 60)} h`;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `Atualizada em ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

export default function Contas() {
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const connections = useFinance((s) => s.connections);
  const sync = useFinance((s) => s.syncConnection);
  const balances = useAccountBalances();
  const { money, say } = useMoney();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const total = accounts.reduce((s, a) => s + (balances[a.id] ?? 0), 0);
  const connection = connections.find((x) => x.id === open) ?? null;

  return (
    <Screen
      title="Contas"
      onRefresh={connections.length ? async () => { await Promise.allSettled(connections.filter((x) => x.status !== 'expirada').map((x) => sync(x.id))); } : undefined}>
      <Spot id="contas.lista" style={{ gap: space.xxl }}>
      {accounts.length ? (
        <>
          <View>
            <Txt variant="callout" tone="secondary">Saldo em contas</Txt>
            <Money value={total} variant="hero" />
          </View>
          <View style={{ gap: space.md }}>
            <SectionHeader title="Suas contas" right={<MoreLink label="Adicionar" icon="plus" href="/nova/conta" a11y="Adicionar conta" />} />
            <Group>
              {accounts.map((a, i) => (
                <Row
                  key={a.id}
                  first={i === 0}
                  leading={a.kind === 'dinheiro' ? <CashBadge /> : <BankBadge institutionId={a.institutionId} />}
                  title={a.name}
                  sub={ACCOUNT_KIND[a.kind].label}
                  chevron
                  a11y={`${a.name}, ${ACCOUNT_KIND[a.kind].label}, saldo ${say(balances[a.id] ?? 0)}`}
                  onPress={() => router.push({ pathname: '/nova/conta', params: { id: a.id } })}
                  value={money(balances[a.id] ?? 0)}
                />
              ))}
            </Group>
          </View>
        </>
      ) : (
        <Card>
          <EmptyState compact icon="wallet" title="Nenhuma conta ainda" body="Cadastre a conta que você mais usa com o saldo de hoje." action="Cadastrar conta" onAction={() => router.push('/nova/conta')} />
        </Card>
      )}
      </Spot>

      <Spot id="contas.conexoes" style={{ gap: space.md }}>
        <SectionHeader title="Minhas conexões" right={<MoreLink label="Conectar" icon="plus" onPress={() => setAdding(true)} a11y="Conectar instituição" />} />
        <DemoTag label="Open Finance simulado" />
        {connections.length ? (
          <Group footer="Nenhum banco real é acessado nesta versão. As conexões mostram como a sincronização funciona.">
            {connections.map((x, i) => {
              const st = STATUS[x.status];
              return (
                <Row
                  key={x.id}
                  first={i === 0}
                  leading={<BankBadge institutionId={x.institutionId} />}
                  title={institutionById(x.institutionId).name}
                  sub={lastSync(x.lastSync)}
                  trailing={<Tag label={st.label} tone={st.tone} icon={st.icon} />}
                  chevron
                  a11y={`${institutionById(x.institutionId).name}, conexão simulada ${st.label.toLowerCase()}, ${lastSync(x.lastSync)}`}
                  onPress={() => setOpen(x.id)}
                />
              );
            })}
          </Group>
        ) : (
          <Card>
            <EmptyState compact icon="link" title="Conecte uma instituição" body="Veja como contas e movimentações chegam sozinhas. Nesta versão a conexão é uma simulação." action="Conectar" onAction={() => setAdding(true)} />
          </Card>
        )}
      </Spot>

      <ConnectSheet visible={adding} onClose={() => setAdding(false)} />
      <ConnectionSheet connection={connection} onClose={() => setOpen(null)} />
    </Screen>
  );
}

function CashBadge() {
  const { c } = useTheme();
  return <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: c.positiveSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name="banknote" size={21} color={c.positive} /></View>;
}

function Point({ icon, title, body }: { icon: IconName; title: string; body: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: space.md }}>
      <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Icon name={icon} size={19} color={c.accent} /></View>
      <View style={{ flex: 1 }}>
        <Txt variant="callout" style={{ fontFamily: font.semibold }}>{title}</Txt>
        <Txt variant="sub" tone="secondary">{body}</Txt>
      </View>
    </View>
  );
}

/** Escolha da instituição e consentimento explícito antes de qualquer conexão. */
function ConnectSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const connect = useFinance((s) => s.connectInstitution);
  const connected = useFinance((s) => s.connections).map((x) => x.institutionId);
  const [bank, setBank] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const close = () => { if (!busy) { onClose(); setTimeout(() => { setBank(null); setError(null); }, 250); } };
  const go = async () => {
    if (!bank) return;
    setBusy(true);
    setError(null);
    try {
      await connect(bank);
      haptic.success();
      toast(`${institutionById(bank).name} conectado (simulação)`);
      setBusy(false);
      onClose();
      setBank(null);
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  };
  return (
    <Sheet
      visible={visible}
      onClose={close}
      title={bank ? `Conectar ${institutionById(bank).name}` : 'Escolha a instituição'}
      footer={bank ? (
        <View style={{ gap: space.sm }}>
          <Button label="Autorizar conexão simulada" onPress={go} busy={busy} />
          <Button label="Voltar" kind="plain" disabled={busy} onPress={() => { setBank(null); setError(null); }} />
        </View>
      ) : undefined}>
      {bank ? (
        <View style={{ gap: space.lg }}>
          <DemoTag label="Simulação: nenhum banco real é acessado" />
          <Point icon="lock" title="Nunca pedimos sua senha" body="No Open Finance, você autoriza no app do próprio banco. Aqui não há campo de senha." />
          <Point icon="eye" title="Somente leitura" body="Saldos, movimentações e faturas. Nenhum pagamento pode ser feito por aqui." />
          <Point icon="clock" title="Válido por 12 meses" body="Depois disso é preciso autorizar de novo." />
          <Point icon="unlink" title="Você está no controle" body="Desconecte quando quiser em Contas, Minhas conexões." />
          <InlineError message={error} />
        </View>
      ) : (
        <Group>
          {INSTITUTIONS.filter((x) => x.id !== 'outra').map((x, i) => {
            const on = connected.includes(x.id);
            return <Row key={x.id} first={i === 0} leading={<BankBadge institutionId={x.id} />} title={x.name} sub={on ? 'Já conectada' : undefined} chevron={!on} onPress={on ? undefined : () => { haptic.select(); setBank(x.id); }} />;
          })}
        </Group>
      )}
    </Sheet>
  );
}

function ConnectionSheet({ connection, onClose }: { connection: Connection | null; onClose: () => void }) {
  const [last, setLast] = useState(connection);
  if (connection && connection !== last) setLast(connection);
  const sync = useFinance((s) => s.syncConnection);
  const disconnect = useFinance((s) => s.disconnect);
  const today = useToday();
  const { c } = useTheme();
  const [error, setError] = useState<string | null>(null);
  const x = connection ?? last;
  if (!x) return null;
  const st = STATUS[x.status];
  const name = institutionById(x.institutionId).name;
  const refresh = async () => {
    setError(null);
    try {
      await sync(x.id);
      haptic.success();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  const drop = async () => {
    if (!(await confirm({ title: `Desconectar ${name}?`, message: 'O histórico já importado continua no app. Novas movimentações deixam de chegar.', confirmLabel: 'Desconectar', destructive: true }))) return;
    try {
      disconnect(x.id);
      toast(`${name} desconectado`);
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <Sheet visible={!!connection} onClose={onClose} title={name}>
      <View style={{ gap: space.xl }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <BankBadge institutionId={x.institutionId} size={52} />
          <View style={{ flex: 1, gap: 4 }}>
            <Tag label={st.label} tone={st.tone} icon={st.icon} />
            <Txt variant="sub" tone="secondary">{lastSync(x.lastSync)}</Txt>
          </View>
        </View>
        {x.status === 'expirada' ? <Notice tone="warning" icon="clock">A autorização venceu. Atualize para renovar.</Notice> : null}
        <Group title="Permissões concedidas">
          {x.permissions.map((p, i) => <Row key={p} first={i === 0} title={p} trailing={<Icon name="check" size={18} color={c.positive} strokeWidth={2.2} />} />)}
          {x.consentExpires ? <Row title="Consentimento" value={`${x.consentExpires < today ? 'venceu' : 'até'} ${formatDate(x.consentExpires, 'curta')}`} /> : null}
        </Group>
        {x.demo ? <Notice>Conexão simulada para demonstração. Nenhum dado real é lido.</Notice> : null}
        <InlineError message={error} />
        <View style={{ gap: space.sm, borderRadius: radius.lg }}>
          <Button icon="refresh-cw" label="Atualizar agora" busy={x.status === 'sincronizando'} onPress={refresh} />
          <Button kind="danger" icon="unlink" label="Desconectar" onPress={drop} />
        </View>
      </View>
    </Sheet>
  );
}
