import Svg, { Path } from 'react-native-svg';

import { useTheme } from '../theme';

/** Marca: um "P" feito de uma barra e de um anel aberto, coluna e rosca de um gráfico. */
export function Logo({ size = 34, color }: { size?: number; color?: string }) {
  const { c } = useTheme();
  const ink = color ?? c.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessibilityLabel="Patrimônio">
      <Path d="M28.4 50.3V81" stroke={ink} strokeWidth={13} strokeLinecap="round" fill="none" />
      <Path d="M28.4 31A23.5 23.5 0 1 1 48.4 65" stroke={ink} strokeWidth={13} strokeLinecap="round" fill="none" />
    </Svg>
  );
}
