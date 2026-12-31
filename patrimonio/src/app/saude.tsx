import { View } from 'react-native';
import { router } from 'expo-router';

import { formatMonth, formatPct, useFinance, useHealthScore } from '@/core';
import { AreaChart, Gauge } from '@/ui/charts';
import { EmptyState, Notice, ProgressBar } from '@/ui/components/Bits';
import { Card, SectionHeader } from '@/ui/components/Card';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { useMoney } from '@/ui/money';
import { font, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

export default function Saude() {
  const { c } = useTheme();
  const h = useHealthScore();
  const { mask, tint } = useMoney();
  const has = useFinance((s) => s.transactions.length > 0 || s.investments.length > 0);
  if (!has) {
    return <Screen title="Saúde financeira"><EmptyState icon="medidor" title="Ainda sem pontuação" body="Com algumas movimentações, o índice mostra como sua organização financeira evolui." action="Adicionar movimentação" onAction={() => router.push('/nova/transacao')} /></Screen>;
  }
  const history = h.history;
  return (
    <Screen title="Saúde financeira">
      <Spot id="saude.nota" style={{ alignItems: 'center', paddingTop: space.md }}>
        <Gauge value={h.score / 100} size={232} thickness={20} label={`Índice de ${h.score} em 100: ${h.label}`}>
          <Txt variant="hero" color={tint('nota', h.score)} maxFontSizeMultiplier={1.1} style={{ fontSize: 64, lineHeight: 72 }}>{h.score}</Txt>
          <Txt variant="callout" tone="secondary" maxFontSizeMultiplier={1.1}>de 100</Txt>
        </Gauge>
        <Txt variant="title" style={{ marginTop: -space.md }}>{h.label}</Txt>
      </Spot>

      <Spot id="saude.criterios">
      <Card style={{ gap: space.xl }}>
        <SectionHeader title="O que compõe a nota" />
        {h.criteria.map((x) => (
          <View key={x.key} accessible accessibilityLabel={`${x.label}, peso ${formatPct(x.weight, 0)}: ${x.noData ? 'sem dados' : `${x.score} de 100`}. ${mask(x.hint)}`} style={{ gap: 7 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: space.md }}>
              <Txt variant="headline" style={{ flex: 1 }}>{x.label}</Txt>
              <Txt variant="headline" tone={x.noData ? 'tertiary' : 'primary'} color={x.noData ? undefined : tint('nota', x.score)} style={{ fontFamily: font.bold }}>{x.noData ? 'Sem dados' : x.score}</Txt>
            </View>
            <ProgressBar value={x.noData ? 0 : x.score / 100} color={c.accent} />
            <Txt variant="sub" tone="secondary">{mask(x.hint)}</Txt>
            <Txt variant="caption" tone="tertiary">Vale {formatPct(x.weight, 0)} da nota</Txt>
          </View>
        ))}
      </Card>
      </Spot>

      {history.length > 1 ? (
        <Card>
          <SectionHeader title="Sua evolução" />
          <AreaChart
            points={history.map((x) => ({ value: x.score, tick: formatMonth(x.month).slice(0, 3), label: formatMonth(x.month) }))}
            height={210}
            rest="last"
            zero={false}
            format={(v) => `${v} pontos`}
            formatAxis={(v) => String(v)}
            summary={`Índice foi de ${history[0].score} para ${history[history.length - 1].score} em ${history.length} meses.`}
          />
        </Card>
      ) : null}
      <Notice>O índice mede organização, não riqueza. Compare você com você.</Notice>
    </Screen>
  );
}
