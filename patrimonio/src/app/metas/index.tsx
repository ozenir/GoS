import { View } from 'react-native';
import { router } from 'expo-router';

import { formatPct, useGoals } from '@/core';
import { EmptyState } from '@/ui/components/Bits';
import { Card, MoreLink, SectionHeader } from '@/ui/components/Card';
import { Press } from '@/ui/components/Press';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { GoalBody } from '@/ui/domain/Goal';
import { Money } from '@/ui/money';
import { space } from '@/ui/theme';

export default function Metas() {
  const goals = useGoals();
  if (!goals.length) {
    return <Screen title="Metas"><EmptyState icon="flag" title="Dê um destino ao seu dinheiro" body="Defina quanto e até quando. O app calcula o aporte e avisa se a meta sair do prazo." action="Criar meta" onAction={() => router.push('/nova/meta')} /></Screen>;
  }
  const saved = goals.reduce((s, g) => s + g.goal.saved, 0);
  return (
    <Screen title="Metas">
      <View>
        <Txt variant="callout" tone="secondary">Guardado para metas</Txt>
        <Money value={saved} means="investido" variant="hero" />
      </View>
      <View style={{ gap: space.md }}>
        <SectionHeader title={goals.length === 1 ? '1 meta' : `${goals.length} metas`} right={<MoreLink label="Nova" icon="plus" href="/nova/meta" a11y="Nova meta" />} />
        {goals.map((g) => (
          <Press key={g.goal.id} accessibilityLabel={`${g.goal.name}: ${formatPct(g.pct, 0)} concluída, ${g.onTrack ? 'no prazo' : 'fora do prazo'}`} to={0.985} onPress={() => router.push(`/metas/${g.goal.id}`)}>
            <Card><GoalBody g={g} /></Card>
          </Press>
        ))}
      </View>
    </Screen>
  );
}
