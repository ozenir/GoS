import { Platform, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { space, useTheme } from '../theme';

/** O app nativo no iOS 26 já recebe do sistema a mesma transição. */
const SYSTEM_EDGE = Platform.OS === 'ios' && Number.parseInt(String(Platform.Version), 10) >= 26;
/**
 * No app da Tela de Início, o iOS 26 desfoca o topo mesmo com a página parada, e o cabeçalho ia junto.
 * Ele troca o desfoque pela cor de um elemento fixo, opaco e com mais de 10 pontos encostado na borda.
 */
const EDGE = 12;

/** O conteúdo some aos poucos até a borda da tela, sem corte sob o relógio. Acaba antes do cabeçalho em repouso. */
export function StatusFade() {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  if (!insets.top || SYSTEM_EDGE) return null;
  const web = Platform.OS === 'web';
  const place = { position: (web ? 'fixed' : 'absolute') as 'absolute', top: 0, left: 0, right: 0 };
  return (
    <>
      <LinearGradient
        pointerEvents="none"
        colors={[c.bg, `${c.bg}D9`, `${c.bg}8C`, `${c.bg}33`, `${c.bg}00`]}
        locations={[0.12, 0.45, 0.7, 0.88, 1]}
        style={[place, { height: insets.top + space.sm }]}
      />
      {web ? <View aria-hidden style={[place, { height: EDGE, backgroundColor: c.bg }]} /> : null}
    </>
  );
}
