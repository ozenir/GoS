import { View } from 'react-native';
import { router, type Href } from 'expo-router';

import { useAlerts, type AlertSeverity } from '@/core';
import { EmptyState, Tag } from '@/ui/components/Bits';
import { Card } from '@/ui/components/Card';
import { Icon, type IconName } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Screen } from '@/ui/components/Screen';
import { Txt, type Tone } from '@/ui/components/Txt';
import { useMoney } from '@/ui/money';
import { radius, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

const LEVEL: Record<AlertSeverity, { label: string; tone: Tone; icon: IconName }> = {
  critico: { label: 'Urgente', tone: 'negative', icon: 'circle-alert' },
  atencao: { label: 'Atenção', tone: 'warning', icon: 'triangle-alert' },
  info: { label: 'Para saber', tone: 'secondary', icon: 'info' },
};

export default function Alertas() {
  const alerts = useAlerts();
  const { mask } = useMoney();
  const { c } = useTheme();
  return (
    <Screen title="Alertas">
      {alerts.length === 0 ? <Spot id="alertas.lista"><EmptyState icon="circle-check" title="Tudo em ordem" body="Avisamos aqui sobre faturas, gastos fora do comum, metas atrasadas e dinheiro parado." /></Spot> : (
        <Spot id="alertas.lista" style={{ gap: space.md }}>
          {alerts.map((a) => {
            const l = LEVEL[a.severity];
            const body = (
              <Card style={{ gap: space.sm, padding: space.lg, borderRadius: radius.xl }}>
                <Tag label={l.label} tone={l.tone} icon={l.icon} />
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="headline">{a.title}</Txt>
                    <Txt variant="callout" tone="secondary">{mask(a.body)}</Txt>
                  </View>
                  {a.href ? <Icon name="chevron-right" size={20} color={c.textTertiary} /> : null}
                </View>
              </Card>
            );
            return a.href ? (
              <Press key={a.id} accessibilityLabel={`${l.label}: ${a.title}. ${mask(a.body)}`} to={0.985} onPress={() => router.push(a.href as Href)}>{body}</Press>
            ) : <View key={a.id} accessible accessibilityLabel={`${l.label}: ${a.title}. ${mask(a.body)}`}>{body}</View>;
          })}
        </Spot>
      )}
    </Screen>
  );
}
