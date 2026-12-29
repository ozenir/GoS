import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatDate, useCalendar, useFinance, useToday, type CalendarDay, type CalendarEvent } from '@/core';
import { AreaChart } from '@/ui/charts';
import { EmptyState, Notice } from '@/ui/components/Bits';
import { IconButton } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { errorMessage, toast } from '@/ui/components/Feedback';
import { monthGrid, MonthNav, MonthSwipe, shiftMonth } from '@/ui/components/Dates';
import { Icon, type IconName } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { capitalize } from '@/ui/domain/format';
import { haptic } from '@/ui/haptics';
import { Money, useMoney } from '@/ui/money';
import { font, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const EVENT: Record<CalendarEvent['type'], { icon: IconName; label: string }> = {
  pagar: { icon: 'circle-arrow-up', label: 'A pagar' },
  receber: { icon: 'circle-arrow-down', label: 'A receber' },
  aplicacao: { icon: 'sprout', label: 'Aplicação' },
  fatura: { icon: 'credit-card', label: 'Fatura' },
  parcela: { icon: 'layers', label: 'Parcela' },
};

export default function Calendario() {
  const today = useToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [picked, setPicked] = useState(today);
  const days = useCalendar(month);
  const hasAccounts = useFinance((s) => s.accounts.some((a) => !a.archived));
  const scheduled = useFinance((s) => s.scheduled);
  const toggle = useFinance((s) => s.toggleScheduledDone);
  const { c } = useTheme();
  const { money, axis, say } = useMoney();
  const byDate = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const selected = byDate.get(picked) ?? days[0];
  const change = (m: string) => { setMonth(m); setPicked(m === today.slice(0, 7) ? today : `${m}-01`); };
  const limits = { min: shiftMonth(today.slice(0, 7), -14), max: shiftMonth(today.slice(0, 7), 12) };
  const lowest = days.filter((d) => d.date >= today).reduce<CalendarDay | null>((m, d) => (!m || d.projectedBalance < m.projectedBalance ? d : m), null);

  const mark = (e: CalendarEvent) => {
    if (!e.scheduledId) return;
    try {
      toggle(e.scheduledId, e.date);
      haptic.success();
      toast(e.done ? 'Desmarcado' : 'Concluído e lançado');
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  return (
    <Screen title="Calendário" right={<IconButton icon="plus" label="Novo compromisso" onPress={() => router.push('/nova/compromisso')} />}>
      {lowest && lowest.projectedBalance < 0 ? <Notice tone="warning" icon="triangle-alert">Em {formatDate(lowest.date, 'curta').slice(0, 5)} o saldo previsto é de {money(lowest.projectedBalance)}.</Notice> : null}
      <Spot id="calendario.mes">
      <Card style={{ padding: space.sm, paddingBottom: space.md }}>
        <MonthNav month={month} onChange={change} {...limits} />
        <View style={{ flexDirection: 'row' }}>
          {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <View key={i} aria-hidden style={{ width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 6 }}><Txt variant="micro" tone="tertiary">{d}</Txt></View>)}
        </View>
        <MonthSwipe month={month} onChange={change} {...limits}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {monthGrid(month).map((d, i) => {
            if (!d) return <View key={`v${i}`} style={{ width: `${100 / 7}%`, height: 52 }} />;
            const day = byDate.get(d);
            const on = d === selected?.date;
            const inn = day?.events.some((e) => e.type === 'receber');
            const out = day?.events.some((e) => e.type !== 'receber');
            return (
              <View key={d} style={{ width: `${100 / 7}%`, alignItems: 'center' }}>
                <Press
                  accessibilityLabel={`${formatDate(d, 'longa')}${d === today ? ', hoje' : ''}. ${day?.events.length ? `${day.events.length} ${day.events.length === 1 ? 'evento' : 'eventos'}` : 'Sem eventos'}`}
                  accessibilityState={{ selected: on }}
                  feedback="select"
                  onPress={() => setPicked(d)}
                  style={{ width: 44, height: 52, alignItems: 'center', gap: 3, paddingTop: 2 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.ink : 'transparent', borderWidth: d === today && !on ? 1.4 : 0, borderColor: c.accent }}>
                    <Txt variant="callout" tabular tone={on ? 'onInk' : d < today ? 'secondary' : 'primary'} maxFontSizeMultiplier={1.2} style={d === today ? { fontFamily: font.bold } : undefined}>{Number(d.slice(8))}</Txt>
                  </View>
                  <View style={{ flexDirection: 'row', gap: 3, height: 5 }}>
                    {inn ? <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: c.positive }} /> : null}
                    {out ? <View style={{ width: 10, height: 4, borderRadius: 2, backgroundColor: c.negative }} /> : null}
                  </View>
                </Press>
              </View>
            );
          })}
        </View>
        </MonthSwipe>
        <View style={{ flexDirection: 'row', gap: space.lg, justifyContent: 'center', marginTop: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.positive }} /><Txt variant="caption" tone="secondary">Entra</Txt></View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={{ width: 11, height: 4, borderRadius: 2, backgroundColor: c.negative }} /><Txt variant="caption" tone="secondary">Sai</Txt></View>
        </View>
      </Card>
      </Spot>

      {selected ? (
        <View style={{ gap: space.md }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: space.md }}>
            <Txt variant="title2" accessibilityRole="header" style={{ flex: 1 }}>{capitalize(formatDate(selected.date, 'relativa'))}</Txt>
            {hasAccounts ? (
              <View style={{ alignItems: 'flex-end', flexShrink: 1 }}>
                <Txt variant="caption" tone="secondary">{selected.date < today ? 'Saldo no dia' : 'Saldo previsto'}</Txt>
                <Money value={selected.projectedBalance} variant="headline" tone={selected.projectedBalance < 0 ? 'negative' : 'primary'} />
              </View>
            ) : null}
          </View>
          {selected.events.length ? (
            <Group>
              {selected.events.map((e, i) => {
                const income = e.type === 'receber';
                const item = scheduled.find((s) => s.id === e.scheduledId);
                return (
                  <Row
                    key={`${e.id}${e.date}`}
                    first={i === 0}
                    icon={EVENT[e.type].icon}
                    iconColor={income ? c.positive : c.textSecondary}
                    title={e.title}
                    sub={e.done ? 'Concluído' : EVENT[e.type].label}
                    value={`${income ? '+' : '-'}${money(e.amount)}`}
                    a11y={`${e.title}, ${EVENT[e.type].label}, ${say(e.amount)}${e.done ? ', concluído' : ''}`}
                    onPress={item ? () => router.push({ pathname: '/nova/compromisso', params: { id: item.id } }) : undefined}
                    trailing={e.scheduledId ? (
                      <Press accessibilityRole="checkbox" accessibilityLabel={`Concluir ${e.title}`} accessibilityState={{ checked: e.done }} onPress={() => mark(e)} hitSlop={10} style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
                        <Icon name={e.done ? 'circle-check' : 'circle'} size={25} color={e.done ? c.positive : c.muted} strokeWidth={e.done ? 2 : 1.6} />
                      </Press>
                    ) : undefined}
                  />
                );
              })}
            </Group>
          ) : <Txt variant="callout" tone="secondary">Nada agendado para este dia.</Txt>}
        </View>
      ) : null}

      {hasAccounts ? (
        <Spot id="calendario.saldo">
        <Card>
          <Txt variant="title2" accessibilityRole="header">Saldo ao longo do mês</Txt>
          <Txt variant="sub" tone="secondary" style={{ marginBottom: space.sm }}>Contas, faturas e compromissos conhecidos. Gastos do dia a dia não entram.</Txt>
          <AreaChart
            points={days.map((d) => ({ value: d.projectedBalance, tick: String(Number(d.date.slice(8))), label: formatDate(d.date, 'curta').slice(0, 5) }))}
            zero={false}
            rest="last"
            format={(v) => money(v)}
            formatAxis={axis}
            summary={`Saldo previsto. Termina o mês em ${say(days[days.length - 1]?.projectedBalance ?? 0)}.${lowest ? ` Menor saldo: ${say(lowest.projectedBalance)} em ${formatDate(lowest.date, 'longa')}.` : ''}`}
          />
        </Card>
        </Spot>
      ) : <EmptyState compact icon="calendar-days" title="Preveja seu saldo" body="Cadastre uma conta e seus compromissos fixos para ver o saldo de cada dia." action="Cadastrar conta" onAction={() => router.push('/nova/conta')} />}
    </Screen>
  );
}
