import { useState } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';

import { formatMonth, formatPct, useFinance, useMonthlyReport, useSubscriptions, useToday } from '@/core';
import { Delta, EmptyState, ProgressBar } from '@/ui/components/Bits';
import { Card, Group, SectionHeader } from '@/ui/components/Card';
import { MonthNav } from '@/ui/components/Dates';
import { CategoryTile, Icon } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { capitalize, signedPct } from '@/ui/domain/format';
import { Money, useMoney } from '@/ui/money';
import { font, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function RelatorioMensal() {
  const { cat, c } = useTheme();
  const today = useToday();
  const current = today.slice(0, 7);
  const first = useFinance((s) => s.transactions.reduce<string>((m, t) => (t.date.slice(0, 7) < m ? t.date.slice(0, 7) : m), current));
  const has = useFinance((s) => s.transactions.length > 0);
  const [month, setMonth] = useState(current);
  const r = useMonthlyReport(month);
  const subs = useSubscriptions();
  const { money, mask, say, tint } = useMoney();
  if (!has) return <Screen title="Relatório mensal"><EmptyState icon="file-chart-column" title="Seu primeiro relatório vem aí" body="Registre movimentações e volte aqui: o resumo do mês se escreve sozinho." action="Adicionar movimentação" onAction={() => router.push('/nova/transacao')} /></Screen>;
  const max = Math.max(1, ...r.topCategories.map((x) => x.total));
  const name = capitalize(formatMonth(month, 'longo').split(' ')[0]);
  const subTotal = subs.reduce((s, x) => s + x.monthly, 0);
  return (
    <Screen title="Relatório mensal">
      <MonthNav month={month} onChange={setMonth} min={first} max={current} />
      <Spot id="relatorio.resumo">
      <Card style={{ gap: space.lg }}>
        <View>
          <Txt variant="callout" tone="secondary">{r.saved >= 0 ? `Você economizou em ${name.toLowerCase()}` : `Faltou em ${name.toLowerCase()}`}</Txt>
          <Money value={Math.abs(r.saved)} variant="hero" color={tint('resultado', r.saved)} />
          {r.savingsRate !== null ? <Txt variant="callout" tone="secondary">{formatPct(r.savingsRate, 0)} do que recebeu{month === current ? ', até agora' : ''}</Txt> : null}
        </View>
        <View style={{ flexDirection: 'row', gap: space.lg, flexWrap: 'wrap' }}>
          <View style={{ flexGrow: 1, flexBasis: 130, gap: 2 }}>
            <Txt variant="sub" tone="secondary">Receitas</Txt>
            <Money value={r.income} means="receita" variant="title2" />
            <Delta variant="caption" value={r.vsPrevious.income} text={formatPct(Math.abs(r.vsPrevious.income ?? 0), 0)} suffix="vs. mês anterior" />
          </View>
          <View style={{ flexGrow: 1, flexBasis: 130, gap: 2 }}>
            <Txt variant="sub" tone="secondary">Despesas</Txt>
            <Money value={r.expense} means="despesa" variant="title2" />
            <Delta variant="caption" goodWhenUp={false} value={r.vsPrevious.expense} text={formatPct(Math.abs(r.vsPrevious.expense ?? 0), 0)} suffix="vs. mês anterior" />
          </View>
        </View>
      </Card>
      </Spot>

      <Group>
        <Row first title="Evolução patrimonial" value={r.netWorthChange === null ? 'Sem histórico' : money(r.netWorthChange, { signed: true })} valueColor={tint('resultado', r.netWorthChange ?? 0)} />
        <Row title="Rentabilidade da carteira" value={signedPct(r.portfolioReturn, 2)} valueColor={tint('resultado', r.portfolioReturn)} />
        {subs.length ? <Row title="Assinaturas" sub={subs.slice(0, 4).map((s) => s.merchant).join(', ')} value={`${money(subTotal)}/mês`} valueColor={tint('despesa', subTotal)} /> : null}
      </Group>

      {r.recommendations.length ? (
        <Card style={{ gap: space.lg }}>
          <SectionHeader title="O que fazer agora" />
          {r.recommendations.map((t) => (
            <View key={t} style={{ flexDirection: 'row', gap: space.md }}>
              <View style={{ marginTop: 1 }}><Icon name="faisca" size={19} color={c.accent} /></View>
              <Txt variant="callout" style={{ flex: 1 }}>{mask(t)}</Txt>
            </View>
          ))}
        </Card>
      ) : null}

      {r.topCategories.length ? (
        <Card style={{ gap: space.lg }}>
          <SectionHeader title="Onde você mais gastou" />
          {r.topCategories.map((x) => (
            <View key={x.category.id} accessible accessibilityLabel={`${x.category.name}: ${say(x.total)}, ${formatPct(x.share, 0)}`} style={{ gap: 7 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
                <Txt variant="callout">{x.category.name}</Txt>
                <Txt variant="callout" color={tint('despesa', x.total)} tabular style={{ fontFamily: font.semibold }}>{money(x.total)}</Txt>
              </View>
              <ProgressBar value={x.total / max} color={cat(x.category.colorSlot)} />
            </View>
          ))}
        </Card>
      ) : null}

      {r.risingCategories.length ? (
        <Group title="O que aumentou">
          {r.risingCategories.map((x, i) => (
            <Row key={x.category.id} first={i === 0} leading={<CategoryTile categoryId={x.category.id} size={36} />} title={x.category.name} sub={x.pct === null ? 'Sem gastos no mês anterior' : `${signedPct(x.pct, 0)} vs. mês anterior`} value={money(x.change, { signed: true })} valueColor={tint('resultado', -x.change)} />
          ))}
        </Group>
      ) : null}
      <Txt variant="caption" tone="tertiary" align="center">Gerado no aparelho a partir dos seus dados.</Txt>
    </Screen>
  );
}
