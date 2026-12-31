import { View } from 'react-native';
import { router, type Href } from 'expo-router';

import { useAlerts, type AlertSeverity } from '@/core';
import { EmptyState } from '@/ui/components/Bits';
import { Card } from '@/ui/components/Card';
import { Icon } from '@/ui/components/Icon';
import { Marked } from '@/ui/components/Marked';
import { Press } from '@/ui/components/Press';
import { Screen } from '@/ui/components/Screen';
import { Txt, type Tone } from '@/ui/components/Txt';
import { AlertArt } from '@/ui/domain/AlertArt';
import { useMoney } from '@/ui/money';
import { radius, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const LEVELS: { key: AlertSeverity; title: string; tone: Tone }[] = [
  { key: 'critico', title: 'Para resolver já', tone: 'negative' },
  { key: 'atencao', title: 'Vale a sua atenção', tone: 'warning' },
  { key: 'info', title: 'Bom saber', tone: 'accent' },
];

export default function Alertas() {
  const alerts = useAlerts();
  const { mask } = useMoney();
  const { c } = useTheme();
  const groups = LEVELS.map((l) => ({ ...l, list: alerts.filter((a) => a.severity === l.key) })).filter((l) => l.list.length);
  return (
    <Screen title="Alertas">
      {alerts.length === 0 ? <Spot id="alertas.lista"><EmptyState icon="circle-check" title="Tudo em ordem" body="Avisamos aqui sobre faturas, gastos fora do comum, metas atrasadas e dinheiro parado." /></Spot> : (
        <Spot id="alertas.lista" style={{ gap: space.xxl }}>
          {groups.map((l) => (
            <View key={l.key} style={{ gap: space.md }}>
              <Marked variant="headline" tone={l.tone} accessibilityRole="header">{l.title}</Marked>
              {l.list.map((a) => {
                const body = (
                  <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl }}>
                    <AlertArt alert={a} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <Txt variant="headline">{a.title}</Txt>
                      <Txt variant="callout" tone="secondary">{mask(a.body)}</Txt>
                    </View>
                    {a.href ? <Icon name="chevron-right" size={20} color={c.textTertiary} /> : null}
                  </Card>
                );
                const spoken = `${a.title}. ${mask(a.body)}`;
                return a.href
                  ? <Press key={a.id} accessibilityLabel={spoken} to={0.985} onPress={() => router.push(a.href as Href)}>{body}</Press>
                  : <View key={a.id} accessible accessibilityLabel={spoken}>{body}</View>;
              })}
            </View>
          ))}
        </Spot>
      )}
    </Screen>
  );
}
