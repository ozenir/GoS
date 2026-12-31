import { useColorScheme, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../components/Button';
import { Skeleton } from '../components/Bits';
import { ColorIcon } from '../components/Icon';
import { Txt } from '../components/Txt';
import { GUTTER, dark, light, radius, space } from '../theme';

/** Esqueleto da tela inicial enquanto os dados salvos são lidos. */
export function LoadingScreen() {
  const insets = useSafeAreaInsets();
  return (
    <View accessible accessibilityLabel="Carregando seus dados" accessibilityRole="progressbar" style={{ flex: 1, alignItems: 'center' }}>
      <View style={{ width: '100%', maxWidth: 680, padding: GUTTER, paddingTop: insets.top + space.lg, gap: space.xxl }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Skeleton height={44} width={150} />
          <Skeleton height={44} width={96} />
        </View>
        <View style={{ gap: space.sm }}>
          <Skeleton height={18} width={130} r={9} />
          <Skeleton height={48} width={260} />
        </View>
        <Skeleton height={56} />
        <Skeleton height={200} r={radius.card} />
        <Skeleton height={260} r={radius.card} />
      </View>
    </View>
  );
}

/** Fora dos provedores: usa só o tema do sistema e nada da store, que pode ser a origem do erro. */
export function ErrorScreen({ error, retry }: { error: Error; retry: () => void }) {
  const c = useColorScheme() === 'dark' ? dark : light;
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: space.xxxl, gap: space.md }}>
      <ColorIcon name="circle-alert" size={48} color={c.negative} />
      <Txt variant="title2" color={c.text} align="center" accessibilityRole="header">Algo deu errado nesta tela</Txt>
      <Txt variant="callout" color={c.textSecondary} align="center">Seus dados continuam salvos neste aparelho. Tente abrir de novo.</Txt>
      {__DEV__ ? <Txt variant="caption" color={c.textTertiary} align="center">{error.message}</Txt> : null}
      <Button label="Tentar de novo" onPress={retry} style={{ marginTop: space.md }} />
    </View>
  );
}
