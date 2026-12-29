import { useState } from 'react';
import { View } from 'react-native';

import { Button } from '../components/Button';
import { Card, Group } from '../components/Card';
import { errorMessage, toast } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { Row } from '../components/Rows';
import { Sheet } from '../components/Sheet';
import { Txt } from '../components/Txt';
import { installApp, useInstall } from '../install';
import { space, useTheme } from '../theme';
import { Spot } from '../tour/Spot';

const STEPS = {
  iphone: ['Toque em Compartilhar, o quadrado com uma seta para cima. Se ele não aparecer, toque antes nos três pontos.', 'Escolha Adicionar à Tela de Início.', 'Toque em Adicionar e abra o app pelo ícone novo.'],
  menu: ['Toque nos três pontos no canto do navegador.', 'Escolha Instalar aplicativo ou Adicionar à tela inicial.', 'Confirme e abra o app pelo ícone novo.'],
};

/** Oferta de instalar. `card` na entrada; linha de lista em Configurações. */
export function Install({ card }: { card?: boolean }) {
  const { c } = useTheme();
  const way = useInstall();
  const [open, setOpen] = useState(false);
  if (!way) return null;
  const steps = STEPS[way === 'iphone' ? 'iphone' : 'menu'];
  const go = () => {
    if (way !== 'botao') return setOpen(true);
    installApp().then((ok) => { if (ok) toast('Instalando. O ícone aparece no aparelho'); }, (e: unknown) => toast(errorMessage(e)));
  };
  const done = way === 'feito';
  const sub = done ? 'Abra pelo ícone na tela inicial.' : 'Abre pelo ícone, em tela cheia, e se atualiza sozinho.';
  return (
    <>
      {card ? (
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg }}>
          <Icon name={done ? 'circle-check' : 'smartphone'} size={24} color={done ? c.positive : c.text} />
          <View style={{ flex: 1, gap: 2 }}>
            <Txt variant="callout">{done ? 'App instalado' : 'Instale o app'}</Txt>
            <Txt variant="caption" tone="secondary">{sub}</Txt>
          </View>
          {done ? null : <Button small label="Instalar" hint="Instalar o app neste aparelho" onPress={go} />}
        </Card>
      ) : (
        <Spot id="config.instalar"><Group title="Aplicativo">
          <Row first icon={done ? 'circle-check' : 'download'} title={done ? 'App instalado' : 'Instalar neste aparelho'} sub={sub} chevron={!done} onPress={done ? undefined : go} />
        </Group></Spot>
      )}
      <Sheet visible={open} onClose={() => setOpen(false)} title="Instalar o app">
        <Group>
          {steps.map((s, i) => (
            <Row key={s} first={i === 0} leading={<Txt variant="headline" tone="secondary" style={{ width: 24, textAlign: 'center' }}>{String(i + 1)}</Txt>} title={s} />
          ))}
        </Group>
      </Sheet>
    </>
  );
}
