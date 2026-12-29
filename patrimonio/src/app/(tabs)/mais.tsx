import { View } from 'react-native';
import Constants from 'expo-constants';
import { router } from 'expo-router';

import { useAlerts, useCards, useFinance } from '@/core';
import { DemoNotice } from '@/ui/components/Bits';
import { Card, Group } from '@/ui/components/Card';
import { Icon } from '@/ui/components/Icon';
import { Press } from '@/ui/components/Press';
import { Row } from '@/ui/components/Rows';
import { TabScreen } from '@/ui/components/Screen';
import { Avatar } from '@/ui/components/TabBar';
import { Txt } from '@/ui/components/Txt';
import { useMode } from '@/ui/domain/Spaces';
import { space, useTheme } from '@/ui/theme';
import { CHAPTERS } from '@/ui/tour/chapters';
import { Mascot } from '@/ui/tour/Mascot';
import { Spot } from '@/ui/tour/Spot';

export default function Mais() {
  const { c, cat } = useTheme();
  const name = useFinance((s) => s.profile.name);
  const mode = useMode();
  const demo = useFinance((s) => s.demo);
  const alerts = useAlerts().filter((a) => a.severity !== 'info').length;
  const cards = useCards().length;
  const connections = useFinance((s) => s.connections.length);
  const learned = useFinance((s) => s.settings.tutorial?.length ?? 0);
  const tutorial = learned === 0 ? 'O Patrick explica cada parte do app' : learned < CHAPTERS.length ? `${learned} de ${CHAPTERS.length} capítulos concluídos` : 'Reveja quando quiser';
  return (
    <TabScreen title="Mais">
      <Press accessibilityLabel={`${name}, perfil e configurações${mode ? `. Conta no modo ${mode.name}` : ''}`} to={0.985} onPress={() => router.push('/configuracoes')}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar name={name} size={56} mode />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt variant="title2">{name}</Txt>
            {demo ? <DemoNotice /> : <Txt variant="sub" tone="secondary">Perfil e configurações</Txt>}
          </View>
          <Icon name="chevron-right" size={20} color={c.textTertiary} />
        </Card>
      </Press>
      <Spot id="mais.tutorial">
        <Press accessibilityLabel={`Tutorial. ${tutorial}`} to={0.985} onPress={() => router.push('/tutorial')}>
          <Card padded={false} style={{ flexDirection: 'row', alignItems: 'flex-end', backgroundColor: c.accentSoft }}>
            <View style={{ flex: 1, gap: 4, padding: space.xl, alignSelf: 'center' }}>
              <Txt variant="headline">Tutorial</Txt>
              <Txt variant="sub" tone="secondary">{tutorial}</Txt>
            </View>
            {/* A pose foi desenhada saindo da parede: aqui, a parede é a borda do cartão. */}
            <Mascot pose="moeda" scale={0.27} />
          </Card>
        </Press>
      </Spot>
      <Group>
        <Row first icon="sparkles" iconColor={cat(0)} title="Assistente" sub="O Patrick responde suas dúvidas" href="/assistente" />
        <Row icon="bell" iconColor={cat(5)} title="Alertas" value={alerts ? String(alerts) : undefined} href="/alertas" />
      </Group>
      <Group title="Dinheiro">
        <Row first icon="wallet" iconColor={cat(2)} title="Contas e conexões" value={connections ? String(connections) : undefined} a11y={`Contas e conexões${connections ? `, ${connections} ${connections === 1 ? 'instituição conectada' : 'instituições conectadas'}` : ''}`} href="/contas" />
        <Row icon="credit-card" iconColor={cat(2)} title="Cartões" value={cards ? String(cards) : undefined} href="/cartoes" />
        <Row icon="chart-line" iconColor={cat(0)} title="Investimentos" href="/investimentos" />
        <Row icon="calendar-days" iconColor={cat(4)} title="Calendário financeiro" href="/calendario" />
      </Group>
      <Group title="Análise">
        <Row first icon="file-chart-column" iconColor={cat(6)} title="Relatório mensal" href="/relatorio-mensal" />
        <Row icon="download" iconColor={cat(6)} title="Relatórios e exportações" href="/relatorios" />
        <Row icon="activity" iconColor={cat(7)} title="Saúde financeira" href="/saude" />
        <Row icon="calculator" iconColor={cat(1)} title="Simuladores" href="/simuladores" />
      </Group>
      <Group>
        <Row first icon="upload" title="Importar extrato" href="/importar" />
        <Row icon="settings" title="Configurações" href="/configuracoes" />
      </Group>
      <Txt variant="caption" tone="tertiary" align="center">Patrimônio {Constants.expoConfig?.version ?? '1.0.0'}</Txt>
    </TabScreen>
  );
}
