import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatMonth, formatPct, useAccountBalances, useCards, useFinance, useNetWorthBreakdown, useNetWorthHistory, usePortfolio } from '@/core';
import { AreaChart, StackedBar } from '@/ui/charts';
import { Delta, DemoNotice, EmptyState } from '@/ui/components/Bits';
import { IconButton } from '@/ui/components/Button';
import { Card, Group, MoreLink, SectionHeader } from '@/ui/components/Card';
import { Row } from '@/ui/components/Rows';
import { TabScreen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { DebtSheet } from '@/ui/domain/DebtSheet';
import { ASSET_KIND, DEBT_KIND } from '@/ui/domain/format';
import { Money, useMoney } from '@/ui/money';
import { font, type Means, space, useLayout, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Patrimonio() {
  const { cat, c } = useTheme();
  const { wide } = useLayout();
  const { money, axis, say, tint } = useMoney();
  const b = useNetWorthBreakdown();
  const history = useNetWorthHistory(12);
  const portfolio = usePortfolio();
  const balances = useAccountBalances();
  const accounts = useFinance((s) => s.accounts).filter((a) => !a.archived);
  const cards = useCards();
  const assets = useFinance((s) => s.assets);
  const debts = useFinance((s) => s.debts);
  const [debtId, setDebtId] = useState<string | null>(null);
  const investments = useFinance((s) => s.investments);
  const totalAssets = b.assets.reduce((s, x) => s + x.value, 0);
  const totalDebts = b.liabilities.reduce((s, x) => s + x.value, 0);
  const cash = accounts.reduce((s, a) => s + (balances[a.id] ?? 0), 0);
  const empty = !accounts.length && !assets.length && !debts.length && !investments.length && !cards.length;
  const prev = history.at(-2);
  const diff = prev ? b.net - prev.net : null;

  if (empty) {
    return (
      <TabScreen title="Patrimônio">
        <Spot id="patrimonio.vazio"><Card><EmptyState compact icon="gem" title="Seu patrimônio, por inteiro" body="Some contas, investimentos e bens, desconte as dívidas. É esse número que importa." action="Adicionar conta" onAction={() => router.push('/nova/conta')} secondary="Adicionar bem" onSecondary={() => router.push('/nova/bem')} /></Card></Spot>
      </TabScreen>
    );
  }

  const chart = (
    <Spot id="patrimonio.evolucao">
    <Card>
      <Txt variant="callout" tone="secondary">Patrimônio líquido</Txt>
      <Money value={b.net} variant="hero" />
      {diff !== null ? <Delta value={diff} text={money(diff, { signed: true })} suffix="neste mês" /> : null}
      {history.length > 1 ? (
        <View style={{ marginTop: space.lg }}>
          <AreaChart
            points={history.map((h) => ({ value: h.net, tick: formatMonth(h.month).slice(0, 3), label: formatMonth(h.month) }))}
            zero={false}
            rest="last"
            format={(v) => money(v, { compact: true })}
            formatAxis={axis}
            summary={`Evolução do patrimônio líquido, de ${say(history[0].net)} para ${say(b.net)}.`}
          />
        </View>
      ) : null}
    </Card>
    </Spot>
  );

  const balance = (
    <Spot id="patrimonio.composicao">
    <Card style={{ gap: space.lg }}>
      <SectionHeader title="O que compõe" />
      <Side means="saldo" title="Ativos" total={totalAssets} items={b.assets} colors={[2, 0, 4, 1, 5]} />
      <Side means="divida" title="Passivos" total={totalDebts} items={b.liabilities} colors={[3, 5, 6, 1]} empty="Nenhuma dívida registrada." />
    </Card>
    </Spot>
  );

  const used = cards.reduce((s, x) => s + x.used, 0);
  const lists = (
    <>
      <Group>
        <Row first icon="wallet" iconColor={cat(2)} title="Contas" sub={accounts.length === 1 ? '1 conta' : `${accounts.length} contas`} value={money(cash)} valueColor={tint('saldo', cash)} href="/contas" />
        <Row icon="chart-line" iconColor={cat(0)} title="Investimentos" sub={investments.length ? `${formatPct(portfolio.returnTotal)} de retorno` : 'Nenhum ainda'} value={money(portfolio.current)} valueColor={tint('investido', portfolio.current)} href="/investimentos" />
        <Row icon="credit-card" iconColor={cat(3)} title="Cartões" sub={cards.length === 1 ? '1 cartão' : `${cards.length} cartões`} value={money(used)} valueColor={tint('divida', used)} href="/cartoes" />
      </Group>

      <Spot id="patrimonio.bens" style={{ gap: space.xxl }}>
      <View style={{ gap: space.md }}>
        <SectionHeader title="Bens" right={<MoreLink label="Adicionar" icon="plus" href="/nova/bem" a11y="Adicionar bem" />} />
        {assets.length ? (
          <Group>
            {assets.map((a, i) => <Row key={a.id} first={i === 0} icon={ASSET_KIND[a.kind].icon} iconColor={cat(4)} title={a.name} sub={ASSET_KIND[a.kind].label} value={money(a.value)} valueColor={tint('saldo', a.value)} chevron onPress={() => router.push({ pathname: '/nova/bem', params: { id: a.id } })} />)}
          </Group>
        ) : <Txt variant="callout" tone="secondary">Imóvel, carro, algo de valor. Também contam.</Txt>}
      </View>

      <View style={{ gap: space.md }}>
        <SectionHeader title="Dívidas" right={<MoreLink label="Adicionar" icon="plus" href="/nova/divida" a11y="Adicionar dívida" />} />
        {debts.length ? (
          <Group>
            {debts.map((d, i) => <Row key={d.id} first={i === 0} icon="hand-coins" iconColor={c.negative} title={d.name} sub={d.balance > 0 ? `${DEBT_KIND[d.kind]} · ${d.remainingInstallments}x de ${money(d.monthlyPayment)}` : 'Quitada'} value={money(d.balance)} valueColor={tint('divida', d.balance)} chevron onPress={() => setDebtId(d.id)} />)}
          </Group>
        ) : <Txt variant="callout" tone="secondary">Nenhuma dívida registrada.</Txt>}
      </View>
      </Spot>
    </>
  );

  return (
    <TabScreen title="Patrimônio" maxWidth={wide ? 1240 : undefined} right={<IconButton icon="sprout" label="Novo investimento" onPress={() => router.push('/nova/investimento')} />}>
      <DemoNotice />
      {wide ? (
        <View style={{ flexDirection: 'row', gap: space.xxl, alignItems: 'flex-start' }}>
          <View style={{ flex: 1.1, gap: space.xxl, minWidth: 0 }}>{chart}{balance}</View>
          <View style={{ flex: 1, gap: space.xxl, minWidth: 0 }}>{lists}</View>
        </View>
      ) : <>{chart}{balance}{lists}</>}
      <DebtSheet debt={debts.find((d) => d.id === debtId) ?? null} onClose={() => setDebtId(null)} />
    </TabScreen>
  );
}

function Side({ means, title, total, items, colors, empty }: { means: Means; title: string; total: number; items: { label: string; value: number }[]; colors: number[]; empty?: string }) {
  const { cat } = useTheme();
  const { money, say, tint } = useMoney();
  const shown = items.filter((x) => x.value > 0);
  return (
    <View style={{ gap: space.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md }}>
        <Txt variant="headline">{title}</Txt>
        <Txt variant="headline" color={tint(means, total)} tabular>{money(total)}</Txt>
      </View>
      {shown.length ? (
        <>
          <StackedBar label={`${title}: ${shown.map((x) => `${x.label} ${say(x.value)}`).join(', ')}`} parts={shown.map((x, i) => ({ key: x.label, label: x.label, value: x.value, color: cat(colors[i % colors.length]) }))} />
          <View style={{ gap: 8 }}>
            {shown.map((x, i) => (
              <View key={x.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
                <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: cat(colors[i % colors.length]) }} />
                <Txt variant="sub" tone="secondary" style={{ flex: 1 }}>{x.label}</Txt>
                <Txt variant="sub" color={tint(x.label === 'Investimentos' ? 'investido' : means, x.value)} tabular style={{ fontFamily: font.semibold }}>{money(x.value)}</Txt>
              </View>
            ))}
          </View>
        </>
      ) : <Txt variant="sub" tone="secondary">{empty ?? 'Nada por aqui ainda.'}</Txt>}
    </View>
  );
}
