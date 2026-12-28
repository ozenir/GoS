import { Notice } from '@/ui/components/Bits';
import { Group } from '@/ui/components/Card';
import { Row } from '@/ui/components/Rows';
import { Screen } from '@/ui/components/Screen';
import { SIMULATORS } from '@/ui/domain/simulators';
import { useTheme } from '@/ui/theme';

export default function Simuladores() {
  const { cat } = useTheme();
  return (
    <Screen title="Simuladores" demoNotice={false}>
      <Group>
        {SIMULATORS.map((s, i) => <Row key={s.id} first={i === 0} icon={s.icon} iconColor={cat(i)} title={s.title} sub={s.body} href={`/simuladores/${s.id}`} />)}
      </Group>
      <Notice>Simulações ajudam a comparar caminhos. Não são promessa de rentabilidade nem recomendação de investimento.</Notice>
    </Screen>
  );
}
