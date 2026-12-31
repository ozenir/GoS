import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { SwipeTrack } from './SwipeTrack';
import { Txt } from './Txt';

/** Deslizar a linha para a esquerda mostra Categoria e Excluir. */
export function SwipeRow({ children, onCategory, onDelete }: { children: React.ReactNode; onCategory?: () => void; onDelete?: () => void }) {
  const { c, isDark } = useTheme();
  const action = (label: string, icon: IconName, bg: string, fg: string, run: () => void, close: () => void) => (
    <Press accessibilityLabel={label} to={1} dim={0.7} onPress={() => { close(); run(); }} style={{ width: 84, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: bg }}>
      <Icon name={icon} size={20} color={fg} />
      <Txt variant="micro" color={fg} maxFontSizeMultiplier={1.1}>{label}</Txt>
    </Press>
  );
  if (!onCategory && !onDelete) return children;
  return (
    <SwipeTrack
      actions={(close) => (
        <>
          {onCategory ? action('Categoria', 'tag', c.accentSoft, c.accent, onCategory, close) : null}
          {onDelete ? action('Excluir', 'trash-2', isDark ? '#7A1230' : c.negative, '#FFFFFF', onDelete, close) : null}
        </>
      )}>
      {children}
    </SwipeTrack>
  );
}
