import { Fragment } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatPct, useBudget, useCalendar, useFinance, useGoals, useHealthScore, useToday } from '@/core';
import { Gauge } from '@/ui/charts';
import { DemoNotice, EmptyState, ProgressBar, Tag } from '@/ui/components/Bits';
import { Card, Group, MoreLink, SectionHeader } from '@/ui/components/Card';
import { ColorIcon, Icon } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { TabScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { EventRow } from '@/ui/domain/EventRow';
import { useEvents } from '@/ui/domain/events';
import { GOAL_KIND } from '@/ui/domain/format';
import { SIMULATORS } from '@/ui/domain/simulators';
import { useOpenSpace } from '@/ui/domain/Spaces';
import { Money, useMoney } from '@/ui/money';
import { font, radius, space, useLayout, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Planejamento() {
  const { wide } = useLayout();
  const left = <><Spot id="planejar.orcamento"><BudgetCard /></Spot><Spot id="planejar.proximos"><UpcomingCard /></Spot></>;
  const right = <><Spot id="planejar.metas"><GoalsCard /></Spot><HealthRow /><Simulators /></>;
  return (
    <TabScreen title="Planejamento" maxWidth={wide ? 1240 : undefined}>
      <DemoNotice />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xxl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1, gap: space.xxl, minWidth: 0 }}>{left}</View>
          <View style={{ flex: 1, gap: space.xxl, minWidth: 0 }}>{right}</View>
        </View>
      ) : <>{left}{right}</>}
    </TabScreen>
  );
}

function BudgetCard() {
  const { c } = useTheme();
  const shared = useOpenSpace();
  const today = useToday();
  const b = useBudget(today.slice(0, 7));
  const { money, tint } = useMoney();
  const pct = b.budget ? b.spent / b.budget : 0;
  const left = b.budget - b.spent;
  if (!b.lines.length) {
    return <Card><EmptyState compact icon="chart-pie" title="Orçamento do mês" body="Dê um limite para cada categoria e veja quanto ainda pode gastar." {...(shared ? { action: 'Criar orçamento', onAction: () => router.push('/orcamento') } : { action: 'Montar com o Patrick', onAction: () => router.push('/plano'), secondary: 'Criar do meu jeito', onSecondary: () => router.push('/orcamento') })} /></Card>;
  }
  const over = b.lines.filter((l) => l.status === 'estourado').length;
  return (
    <Press accessibilityLabel={`Orçamento do mês, ${formatPct(pct, 0)} usado. Abrir`} to={0.985} onPress={() => router.push('/orcamento')}>
      <Card style={{ gap: space.md }}>
        <SectionHeader title="Orçamento do mês" right={<Icon name="chevron-right" size={20} color={c.textTertiary} />} />
        <View>
          <Txt variant="sub" tone="secondary">{left >= 0 ? 'Ainda pode gastar' : 'Acima do limite'}</Txt>
          <Money value={Math.abs(left)} variant="largeTitle" color={tint('uso', pct)} />
        </View>
        <ProgressBar value={pct} color={pct > 1 ? c.negative : c.accent} height={10} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: space.sm }}>
          <Txt variant="sub" tone="secondary">{money(b.spent)} de {money(b.budget)}</Txt>
          {over ? <Tag tone="negative" label={over === 1 ? '1 categoria acima' : `${over} categorias acima`} style={{ alignSelf: 'center' }} /> : null}
        </View>
      </Card>
    </Press>
  );
}

function UpcomingCard() {
  const { open, swipe, sheet } = useEvents();
  const today = useToday();
  const month = today.slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const nextMonth = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
  const days = [...useCalendar(month), ...useCalendar(nextMonth)];
  const events = days.flatMap((d) => d.events).filter((e) => e.date >= today && !e.done).slice(0, 4);
  return (
    <Card padded={false} style={{ paddingTop: space.xl, paddingBottom: space.md }}>
      <SectionHeader title="Próximos dias" right={<MoreLink label="Calendário" href="/calendario" />} style={{ paddingHorizontal: space.xl, marginBottom: space.sm }} />
      {events.length ? (
        // As linhas têm fundo próprio para deslizar: o recorte acompanha o canto do cartão.
        <View style={{ overflow: 'hidden', borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card, marginBottom: -space.md, paddingBottom: space.md }}>
          {events.map((e, i) => (
            <Fragment key={e.id}>{swipe(e, <EventRow e={e} first={i === 0} gutter={space.xl} dated onPress={open(e)} />)}</Fragment>
          ))}
        </View>
      ) : <Txt variant="callout" tone="secondary" style={{ paddingHorizontal: space.xl, paddingBottom: space.sm }}>Nada agendado. Cadastre contas fixas para prever seu saldo.</Txt>}
      {sheet}
    </Card>
  );
}

function GoalsCard() {
  const goals = useGoals();
  const { cat } = useTheme();
  const { money, tint } = useMoney();
  if (!goals.length) {
    return <Card><EmptyState compact icon="flag" title="Suas metas" body="Uma reserva, uma viagem, um imóvel. Diga quanto e até quando." action="Criar meta" onAction={() => router.push('/nova/meta')} /></Card>;
  }
  return (
    <Card style={{ gap: space.lg }}>
      <SectionHeader title="Metas" right={<MoreLink href="/metas" label="Todas" a11y="Todas as metas" />} />
      {goals.slice(0, 3).map((g) => {
        const k = GOAL_KIND[g.goal.kind];
        return (
          <Press key={g.goal.id} accessibilityLabel={`${g.goal.name}, ${formatPct(g.pct, 0)} concluída`} to={0.985} onPress={() => router.push(`/metas/${g.goal.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <Gauge full value={g.pct} size={56} thickness={6} label="" color={cat(k.slot)}>
              <ColorIcon name={k.icon} size={24} color={cat(k.slot)} />
            </Gauge>
            <View style={{ flex: 1 }}>
              <Txt variant="headline">{g.goal.name}</Txt>
              <Txt variant="sub" tone="secondary">{money(g.goal.saved, { compact: true })} de {money(g.goal.target, { compact: true })}</Txt>
            </View>
            <Txt variant="headline" color={tint(g.pct >= 1 ? 'resultado' : 'investido', g.pct)} style={{ fontFamily: font.bold }}>{formatPct(g.pct, 0)}</Txt>
          </Press>
        );
      })}
    </Card>
  );
}

function HealthRow() {
  const h = useHealthScore();
  const { tint } = useMoney();
  const { cat } = useTheme();
  const has = useFinance((s) => s.transactions.length > 0);
  if (!has) return null;
  return (
    <Group>
      <Row first icon="medidor" iconColor={cat(7)} title="Saúde financeira" sub={h.label} value={`${h.score}/100`} valueColor={tint('nota', h.score)} href="/saude" />
    </Group>
  );
}

function Simulators() {
  const { cat } = useTheme();
  return (
    <Group title="Simuladores">
      {SIMULATORS.slice(0, 4).map((s, i) => <Row key={s.id} first={i === 0} icon={s.icon} iconColor={cat(i)} title={s.title} sub={s.body} href={`/simuladores/${s.id}`} />)}
      <Row title="Ver todos os simuladores" href="/simuladores" />
    </Group>
  );
}
