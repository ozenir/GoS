import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import {
  formatMonth, useAlerts, useBudget, useCards, useDashboard, useFinance, useHealthScore, useMonthlyFlow, useNetWorthHistory,
  useToday, useTransactions, type DashboardSummary,
} from '@/core';
import { AreaChart, Gauge, LegendItem, PairedBars, Sparkline } from '@/ui/charts';
import { Delta, DemoNotice, EmptyCard, ProgressBar, Segmented } from '@/ui/components/Bits';
import { ActionTile, IconButton } from '@/ui/components/Button';
import { Card, MoreLink, SectionHeader } from '@/ui/components/Card';
import { Icon } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { TabScreen } from '@/ui/components/Screen';
import { Avatar } from '@/ui/components/Avatar';
import { Txt } from '@/ui/components/Txt';
import { CategoryDonut } from '@/ui/domain/CategoryDonut';
import { CardStack } from '@/ui/domain/CreditCard';
import { EmailReminder } from '@/ui/domain/EmailReminder';
import { PeriodChips, periodDates, usePeriodState, type PeriodState } from '@/ui/domain/PeriodPicker';
import { useMode, useOpenSpace } from '@/ui/domain/Spaces';
import { SpendingChart } from '@/ui/domain/SpendingChart';
import { TransactionRow } from '@/ui/domain/TransactionRow';
import { Money, useMoney } from '@/ui/money';
import { font, radius, space, useLayout, useTheme } from '@/ui/theme';
import { PlanCard } from '@/ui/plan/PlanCard';
import { PatrickFace } from '@/ui/tour/Patrick';
import { Spot } from '@/ui/tour/Spot';

export default function Inicio() {
  const { wide } = useLayout();
  const hasMoney = useFinance((s) => s.accounts.length > 0 || s.transactions.length > 0);
  const hasMovement = useFinance((s) => s.transactions.length > 0);
  const state = usePeriodState('mes');
  const today = useToday();

  if (!hasMoney) {
    return (
      <TabScreen title="Início" header={<Header />}>
        <EmailReminder home />
        <Spot id="inicio.primeiros"><FirstSteps /></Spot>
      </TabScreen>
    );
  }

  const main = (
    <>
      <Hero />
      <QuickActions />
      <Cards />
    </>
  );
  const summary = (
    <View style={{ gap: space.lg }}>
      <SectionHeader title="Resumo" right={<Txt variant="sub" tone="secondary">{periodDates(state.period, today)}</Txt>} />
      <Spot id="inicio.resumo" style={{ gap: space.lg }}>
        <PeriodChips state={state} />
        <Kpis state={state} />
      </Spot>
      <Spot id="inicio.grafico"><SpendingChart period={state.period} /></Spot>
    </View>
  );
  const side = (
    <>
      <Spot id="inicio.categorias"><CategoryDonut period={state.period} /></Spot>
      <Recent />
    </>
  );
  const rest = (
    <>
      <Evolution />
      <Health />
      <BudgetMini />
      <AssistantEntry />
    </>
  );

  return (
    <TabScreen title="Início" header={<Header />} maxWidth={wide ? 1240 : undefined}>
      <DemoNotice />
      <EmailReminder home />
      {!hasMovement ? (
        <>
          <Hero />
          <QuickActions />
          <EmptyCard icon="extrato" title="Nenhuma movimentação ainda" body="Registre a primeira compra ou importe o extrato do seu banco. Os gráficos aparecem a partir daí." action="Adicionar movimentação" onAction={() => router.push('/nova/transacao')} secondary="Importar extrato" onSecondary={() => router.push('/importar')} />
        </>
      ) : wide ? (
        <View style={{ flexDirection: 'row', gap: space.xxl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.08, gap: space.xxl, minWidth: 0 }}>{main}{summary}<Evolution /></View>
          <View style={{ flex: 1, gap: space.xxl, minWidth: 0 }}>{side}<Health /><BudgetMini /><AssistantEntry /></View>
        </View>
      ) : (
        <>{main}{summary}{side}{rest}</>
      )}
    </TabScreen>
  );
}

function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

function Header() {
  const name = useFinance((s) => s.profile.name);
  const hidden = useFinance((s) => s.settings.hideValues);
  const setSettings = useFinance((s) => s.setSettings);
  const mode = useMode();
  const { wide } = useLayout();
  const { c } = useTheme();
  const urgent = useAlerts().filter((a) => a.severity !== 'info').length;
  const search = () => router.navigate({ pathname: '/movimentacoes', params: { busca: '1' } });
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <Spot id="inicio.foto" radius={20} style={{ flex: 1 }}>
      <Press accessibilityLabel={`${name}, abrir configurações${mode ? `. Conta no modo ${mode.name}` : ''}`} onPress={() => router.push('/configuracoes')} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flex: 1, minHeight: 48 }}>
        {wide ? null : <Avatar name={name} mode />}
        <View style={{ flex: 1 }}>
          <Txt variant="caption" tone="secondary" numberOfLines={1}>{greeting()}</Txt>
          <Txt variant={wide ? 'title' : 'headline'} numberOfLines={1}>{name}</Txt>
        </View>
      </Press>
      </Spot>
      {wide ? (
        <Press accessibilityLabel="Buscar movimentações" onPress={search} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 320, height: 48, borderRadius: radius.lg, paddingHorizontal: space.lg, backgroundColor: c.surface }}>
          <Icon name="search" size={19} color={c.textSecondary} />
          <Txt variant="callout" tone="secondary">Buscar movimentações</Txt>
        </Press>
      ) : <IconButton classic="search" label="Buscar movimentações" onPress={search} />}
      <Spot id="inicio.olho" radius={20}><IconButton classic={hidden ? 'eye-off' : 'eye'} label={hidden ? 'Mostrar valores' : 'Ocultar valores'} onPress={() => setSettings({ hideValues: !hidden })} /></Spot>
      <Spot id="inicio.sino" radius={20}><IconButton classic="bell" label="Alertas" badge={urgent} onPress={() => router.push('/alertas')} /></Spot>
    </View>
  );
}

function Hero() {
  const state = usePeriodState('mes');
  const d = useDashboard(state.period);
  const history = useNetWorthHistory(12);
  const { money } = useMoney();
  const prev = history.at(-2);
  const diff = prev ? d.netWorth - prev.net : null;
  return (
    <View style={{ gap: space.xl }}>
      <Spot id="inicio.patrimonio">
      <Press accessibilityLabel="Patrimônio líquido, ver detalhes" to={0.99} onPress={() => router.navigate('/patrimonio')} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.md }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="callout" tone="secondary">Patrimônio líquido</Txt>
          <Money value={d.netWorth} variant="hero" />
          {diff !== null ? <Delta value={diff} text={money(diff, { signed: true })} suffix="neste mês" /> : <Txt variant="sub" tone="secondary">A evolução aparece no próximo mês</Txt>}
        </View>
        {history.length > 2 ? <View style={{ paddingBottom: 4 }}><Sparkline values={history.map((h) => h.net)} /></View> : null}
      </Press>
      </Spot>
      <Spot id="inicio.saldos"><Balances d={d} /></Spot>
    </View>
  );
}

function Balances({ d }: { d: DashboardSummary }) {
  const { c } = useTheme();
  const { say } = useMoney();
  const items = [
    { label: 'Disponível', value: d.available, href: '/contas' as const, means: 'saldo' as const },
    { label: 'Investido', value: d.invested, href: '/investimentos' as const, means: 'investido' as const },
    { label: 'Dívidas', value: d.debts, href: '/patrimonio' as const, means: 'divida' as const },
  ];
  return (
    <Card padded={false} style={{ flexDirection: 'row' }}>
      {items.map((it, i) => (
        <Press key={it.label} accessibilityLabel={`${it.label}: ${say(it.value)}`} onPress={() => router.push(it.href)} style={{ flex: 1, paddingVertical: space.lg, paddingHorizontal: space.md, gap: 3, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: c.hairline }}>
          <Txt variant="caption" tone="secondary" numberOfLines={1}>{it.label}</Txt>
          <Money value={it.value} means={it.means} compact variant="headline" align="center" style={{ width: '100%', fontFamily: font.bold }} />
        </Press>
      ))}
    </Card>
  );
}

function QuickActions() {
  return (
    <Spot id="inicio.atalhos" style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
      <ActionTile icon="receipt-text" label="Importar" onPress={() => router.push('/importar')} />
      <ActionTile icon="link" label="Conexões" onPress={() => router.push('/contas')} />
      <ActionTile icon="calendar-days" label="Calendário" onPress={() => router.push('/calendario')} />
      <ActionTile icon="calculator" label="Simular" onPress={() => router.push('/simuladores')} />
      <ActionTile icon="sparkles" label="Assistente" onPress={() => router.push('/assistente')} />
    </Spot>
  );
}

function Cards() {
  const cards = useCards();
  if (!cards.length) return null;
  return (
    <Spot id="inicio.cartoes" style={{ gap: space.lg }}>
      <SectionHeader title="Meus cartões" right={<MoreLink href="/cartoes" a11y="Todos os cartões" />} />
      <CardStack cards={cards} />
    </Spot>
  );
}

function Kpis({ state }: { state: PeriodState }) {
  const d = useDashboard(state.period);
  const { pct, tint } = useMoney();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
      <Kpi label="Receitas" value={<Money value={d.income} means="receita" variant="title2" />} foot={<Delta variant="caption" value={d.incomeChange} text={pct(Math.abs(d.incomeChange ?? 0), 0)} suffix="vs. anterior" />} />
      <Kpi label="Despesas" value={<Money value={d.expense} means="despesa" variant="title2" />} foot={<Delta variant="caption" goodWhenUp={false} value={d.expenseChange} text={pct(Math.abs(d.expenseChange ?? 0), 0)} suffix="vs. anterior" />} />
      <Kpi label="Taxa de poupança" value={<Txt variant="title2" color={d.savingsRate === null ? undefined : tint('resultado', d.savingsRate)}>{d.savingsRate === null ? 'Sem receita' : pct(d.savingsRate, 0)}</Txt>} foot={<Txt variant="caption" tone="secondary">do que você recebeu</Txt>} />
      <Kpi label="Rendimentos" value={<Money value={d.investmentIncome} means="resultado" variant="title2" />} foot={<Txt variant="caption" tone="secondary">dos investimentos</Txt>} />
    </View>
  );
}

function Kpi({ label, value, foot }: { label: string; value: ReactNode; foot: ReactNode }) {
  return (
    <Card style={{ flexGrow: 1, flexBasis: '45%', padding: space.lg, gap: 3, borderRadius: radius.xl }}>
      <Txt variant="sub" tone="secondary">{label}</Txt>
      {value}
      {foot}
    </Card>
  );
}

function Recent() {
  const list = useTransactions({}).slice(0, 5);
  return (
    <Card padded={false} style={{ paddingTop: space.xl, paddingBottom: space.sm }}>
      <SectionHeader title="Últimas movimentações" right={<MoreLink href="/movimentacoes" a11y="Todas as movimentações" label="Todas" />} style={{ paddingHorizontal: space.xl, marginBottom: space.sm }} />
      {list.map((t, i) => <TransactionRow key={t.id} t={t} first={i === 0} showDate gutter={space.xl} />)}
    </Card>
  );
}

/** Duas leituras da mesma história em um cartão: patrimônio e fluxo mensal. */
function Evolution() {
  const [view, setView] = useState<'patrimonio' | 'fluxo'>('patrimonio');
  const { c } = useTheme();
  const { money, axis, say, tint } = useMoney();
  const history = useNetWorthHistory(12);
  const flow = useMonthlyFlow(12);
  const tick = (m: string) => formatMonth(m, 'curto').slice(0, 3);
  return (
    <Card>
      <SectionHeader title="Evolução em 12 meses" />
      <View style={{ marginTop: space.lg, marginBottom: space.lg }}>
        <Segmented label="Gráfico" value={view} onChange={setView} options={[{ value: 'patrimonio', label: 'Patrimônio' }, { value: 'fluxo', label: 'Receitas e despesas' }]} />
      </View>
      {view === 'patrimonio' ? (
        history.length > 1 ? (
          <AreaChart
            points={history.map((h) => ({ value: h.net, tick: tick(h.month), label: formatMonth(h.month) }))}
            zero={false}
            rest="last"
            format={(v) => money(v, { compact: true })}
            formatAxis={axis}
            summary={`Patrimônio líquido em ${history.length} meses, de ${say(history[0].net)} para ${say(history[history.length - 1].net)}.`}
          />
        ) : <Txt variant="callout" tone="secondary">O gráfico começa a se formar no próximo mês.</Txt>
      ) : (
        <PairedBars
          groups={flow.map((f) => ({ tick: tick(f.month), values: [f.income, f.expense] }))}
          colors={c.flow}
          formatAxis={axis}
          summary={`Receitas e despesas por mês. No mês atual, receitas de ${say(flow[flow.length - 1]?.income ?? 0)} e despesas de ${say(flow[flow.length - 1]?.expense ?? 0)}.`}
          readout={(i) => flow[i] ? (
            <View style={{ gap: 6 }}>
              <Txt variant="caption" tone="secondary">{formatMonth(flow[i].month, 'longo')}</Txt>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg, rowGap: 4 }}>
                <LegendItem color={c.flow[0]} label="Receitas" valueColor={tint('receita', flow[i].income)} value={money(flow[i].income)} />
                <LegendItem color={c.flow[1]} label="Despesas" valueColor={tint('despesa', flow[i].expense)} value={money(flow[i].expense)} />
              </View>
            </View>
          ) : null}
        />
      )}
    </Card>
  );
}

function Health() {
  const h = useHealthScore();
  const { tint } = useMoney();
  const weakest = [...h.criteria].filter((x) => !x.noData).sort((a, b) => a.score - b.score)[0];
  return (
    <Press accessibilityLabel={`Índice de saúde financeira: ${h.score} de 100, ${h.label}. Ver detalhes`} to={0.985} onPress={() => router.push('/saude')}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <Gauge value={h.score / 100} size={104} thickness={11} label="">
          <Txt variant="title" color={tint('nota', h.score)} maxFontSizeMultiplier={1.1}>{h.score}</Txt>
        </Gauge>
        <View style={{ flex: 1, gap: 3 }}>
          <Txt variant="sub" tone="secondary">Saúde financeira</Txt>
          <Txt variant="title2">{h.label}</Txt>
          {weakest ? <Txt variant="sub" tone="secondary">{weakest.hint}</Txt> : null}
        </View>
      </Card>
    </Press>
  );
}

function BudgetMini() {
  const today = useToday();
  const b = useBudget(today.slice(0, 7));
  const { cat, c } = useTheme();
  const { money, say, tint } = useMoney();
  if (!b.lines.length) return null;
  const top = [...b.lines].sort((x, y) => y.usedPct - x.usedPct).slice(0, 3);
  return (
    <Card style={{ gap: space.lg }}>
      <SectionHeader title="Orçamento do mês" right={<MoreLink href="/orcamento" label="Ver" a11y="Ver orçamento" />} />
      <Txt variant="callout" tone="secondary" accessibilityLabel={`Gasto ${say(b.spent)} de ${say(b.budget)}`}>
        <Txt variant="callout" color={tint('uso', b.budget ? b.spent / b.budget : 0)} style={{ fontFamily: font.bold }}>{money(b.spent)}</Txt> de {money(b.budget)}
      </Txt>
      {top.map((l) => (
        <View key={l.category.id} style={{ gap: 7 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
            <Txt variant="sub">{l.category.name}</Txt>
            <Txt variant="sub" color={tint('uso', l.usedPct)} tabular style={{ fontFamily: font.semibold }}>{Math.round(l.usedPct * 100)}%{l.status === 'estourado' ? ' · acima' : ''}</Txt>
          </View>
          <ProgressBar label={`${l.category.name}: ${Math.round(l.usedPct * 100)}% usado`} value={l.usedPct} color={l.status === 'estourado' ? c.negative : cat(l.category.colorSlot)} />
        </View>
      ))}
    </Card>
  );
}

function AssistantEntry() {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel="Assistente: pergunte ao Patrick" to={0.985} onPress={() => router.push('/assistente')}>
      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <PatrickFace size={50} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="headline">Pergunte ao Patrick</Txt>
          <Txt variant="sub" tone="secondary">“Quanto gastei com alimentação?”</Txt>
        </View>
        <Icon name="chevron-right" size={20} color={c.textTertiary} />
      </Card>
    </Press>
  );
}

function FirstSteps() {
  const shared = useOpenSpace();
  const { c } = useTheme();
  const steps = [
    { icon: 'wallet' as const, title: 'Cadastre sua conta', body: 'Informe o saldo de hoje. É o ponto de partida.', href: '/nova/conta' as const },
    { icon: 'credit-card' as const, title: 'Inclua seus cartões', body: 'Acompanhe limite, faturas e parcelas.', href: '/nova/cartao' as const },
    { icon: 'chart-line' as const, title: 'Some seus investimentos', body: 'Patrimônio é mais do que saldo em conta.', href: '/nova/investimento' as const },
    { icon: 'alvo' as const, title: 'Defina uma meta', body: 'Uma reserva, uma viagem, um imóvel.', href: '/nova/meta' as const },
  ];
  return (
    <View style={{ gap: space.xl }}>
      <View style={{ gap: space.sm }}>
        <Txt variant="largeTitle" accessibilityRole="header">{shared ? `Vamos montar: ${shared.name}` : 'Vamos montar seu patrimônio'}</Txt>
        <Txt variant="body" tone="secondary">{shared ? 'Comece pela conta que paga as despesas de todos. Quem participa vê o que for registrado aqui.' : 'Comece pela conta que você mais usa. O resto pode vir aos poucos.'}</Txt>
      </View>
      {shared ? null : <PlanCard />}
      {steps.map((s, i) => (
        <Press key={s.title} accessibilityLabel={`${s.title}. ${s.body}`} onPress={() => router.push(s.href)} to={0.985}>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: i === 0 ? c.ink : c.fill, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={s.icon} size={23} color={i === 0 ? c.onInk : c.text} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="headline">{s.title}</Txt>
              <Txt variant="sub" tone="secondary">{s.body}</Txt>
            </View>
            <Icon name="chevron-right" size={20} color={c.textTertiary} />
          </Card>
        </Press>
      ))}
    </View>
  );
}
