import { Platform, View } from 'react-native';

import { deliverAgain, type Exported } from '@/core';
import { MoreLink } from '../components/Card';
import { Icon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { radius, space, useTheme } from '../theme';

const TITLE: Record<Exported['how'], string> = { baixado: 'Arquivo baixado', compartilhado: 'Arquivo salvo ou enviado', cancelado: 'Arquivo pronto, mas não salvo' };
const size = (bytes: number) => (bytes < 1_000_000 ? `${Math.max(1, Math.round(bytes / 1000))} KB` : `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`);

/** Diz onde o arquivo foi parar e oferece o outro caminho. No aplicativo instalado pela loja, a folha do sistema já faz isso. */
export function ExportResult({ value, onChange, onError }: { value: Exported | null; onChange: (e: Exported) => void; onError: (e: unknown) => void }) {
  const { c } = useTheme();
  if (!value || Platform.OS !== 'web') return null;
  const again = (how: 'compartilhar' | 'baixar') => { deliverAgain(how).then(onChange, onError); };
  const ok = value.how !== 'cancelado';
  return (
    <View accessibilityLiveRegion="polite" style={{ backgroundColor: c.surface, borderRadius: radius.lg, padding: space.md + 2, gap: space.sm }}>
      <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
        <Icon name={ok ? 'circle-check' : 'info'} size={20} color={ok ? c.positive : c.warning} />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="callout">{TITLE[value.how]}</Txt>
          <Txt variant="caption" tone="secondary">{`${value.name} · ${size(value.bytes)}${value.how === 'baixado' ? '. Procure em Downloads.' : ''}`}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', columnGap: space.xl }}>
        {value.canShare ? <MoreLink label="Salvar ou enviar" onPress={() => again('compartilhar')} /> : null}
        <MoreLink label={value.how === 'baixado' ? 'Baixar de novo' : 'Baixar'} onPress={() => again('baixar')} />
      </View>
    </View>
  );
}
