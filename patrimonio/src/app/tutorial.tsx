import { View } from 'react-native';

import { useFinance } from '@/core';
import { Button } from '@/ui/components/Button';
import { Card, Group } from '@/ui/components/Card';
import { Icon } from '@/ui/components/Icon';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { Txt } from '@/ui/components/Txt';
import { radius, space, useLayout, useTheme } from '@/ui/theme';
import { CHAPTERS, stepsFor } from '@/ui/tour/chapters';
import { ART, Mascot } from '@/ui/tour/Mascot';
import { startTour } from '@/ui/tour/store';

/** Índice do tutorial: continuar de onde parou ou abrir um capítulo. */
export default function Tutorial() {
  const { c, cat } = useTheme();
  const { compact } = useLayout();
  const state = useFinance();
  const done = state.settings.tutorial ?? [];
  const next = CHAPTERS.find((x) => !done.includes(x.id));
  const scale = compact ? 0.4 : 0.48;
  return (
    <Screen title="Tutorial" demoNotice={false}>
      <View>
        <View style={{ alignItems: 'center', zIndex: 1, marginBottom: -ART.aceno.drop * scale }}><Mascot pose="aceno" scale={scale} /></View>
        <Card style={{ gap: space.md, paddingTop: space.xxl }}>
          <Txt variant="title2" align="center" accessibilityRole="header">{!done.length ? 'Vamos conhecer o app juntos?' : next ? 'Continuamos de onde paramos?' : 'Você viu tudo!'}</Txt>
          <Txt variant="callout" tone="secondary" align="center">{next ? 'São capítulos curtos. Eu ilumino cada parte da tela e explico para que ela serve.' : 'Reveja qualquer capítulo quando quiser.'}</Txt>
          <View accessible accessibilityLabel={`${done.length} de ${CHAPTERS.length} capítulos concluídos`} style={{ flexDirection: 'row', gap: 4 }}>
            {CHAPTERS.map((x) => <View key={x.id} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: done.includes(x.id) ? c.accent : c.fill }} />)}
          </View>
          <Button label={!done.length ? 'Começar' : next ? `Continuar: ${next.title}` : 'Rever do começo'} onPress={() => startTour((next ?? CHAPTERS[0]).id)} />
        </Card>
      </View>
      <Group title="Capítulos">
        {CHAPTERS.map((x, i) => {
          const seen = done.includes(x.id);
          const n = stepsFor(x, state).length;
          return (
            <Row
              key={x.id}
              first={i === 0}
              icon={x.icon}
              iconColor={cat(i)}
              title={x.title}
              sub={`${x.sub} · ${n} ${n === 1 ? 'passo' : 'passos'}`}
              a11y={`Capítulo ${i + 1}: ${x.title}. ${x.sub}. ${n} ${n === 1 ? 'passo' : 'passos'}${seen ? ', concluído' : ''}`}
              onPress={() => startTour(x.id)}
              trailing={seen
                ? <Icon name="circle-check" size={22} color={c.positive} strokeWidth={2} />
                : <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: c.accentSoft }}><Txt variant="caption" tone="accent">Ver</Txt></View>}
            />
          );
        })}
      </Group>
    </Screen>
  );
}
