import { Platform, View } from 'react-native';
import ReanimatedSwipeable, { type SwipeableMethods } from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { haptic } from '../haptics';
import { useTheme } from '../theme';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

/** Na web, soltar o mouse depois de arrastar também gera um clique, que abriria a linha: ele é descartado. */
function dropDragClick(view: unknown) {
  if (!view) return undefined;
  const el = view as HTMLElement;
  let from = 0;
  const down = (e: MouseEvent) => { from = e.clientX; };
  const click = (e: MouseEvent) => { if (e.detail > 0 && Math.abs(e.clientX - from) > 8) { e.stopPropagation(); e.preventDefault(); } };
  el.addEventListener('mousedown', down, true);
  el.addEventListener('click', click, true);
  return () => { el.removeEventListener('mousedown', down, true); el.removeEventListener('click', click, true); };
}

/** Deslizar a linha para a esquerda mostra Categoria e Excluir. */
export function SwipeRow({ children, onCategory, onDelete }: { children: React.ReactNode; onCategory?: () => void; onDelete?: () => void }) {
  const { c, isDark } = useTheme();
  const action = (label: string, icon: IconName, bg: string, fg: string, run: () => void, m: SwipeableMethods) => (
    <Press accessibilityLabel={label} to={1} dim={0.7} onPress={() => { m.close(); run(); }} style={{ width: 84, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: bg }}>
      <Icon name={icon} size={20} color={fg} />
      <Txt variant="micro" color={fg} maxFontSizeMultiplier={1.1}>{label}</Txt>
    </Press>
  );
  if (!onCategory && !onDelete) return children;
  return (
    <ReanimatedSwipeable
      friction={1.6}
      rightThreshold={42}
      overshootRight={false}
      onSwipeableWillOpen={() => haptic.light()}
      renderRightActions={(_p, shift, m) => (
        <Actions shift={shift}>
          {onCategory ? action('Categoria', 'tag', c.accentSoft, c.accent, onCategory, m) : null}
          {onDelete ? action('Excluir', 'trash-2', isDark ? '#7A1230' : c.negative, '#FFFFFF', onDelete, m) : null}
        </Actions>
      )}>
      {Platform.OS === 'web' ? <View ref={dropDragClick}>{children}</View> : children}
    </ReanimatedSwipeable>
  );
}

/** Só aparece durante o gesto: em repouso, a cor não vaza pelas bordas arredondadas. */
function Actions({ shift, children }: { shift: SharedValue<number>; children: React.ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.abs(shift.get()) > 1 ? 1 : 0 }));
  return <Animated.View style={[{ flexDirection: 'row' }, style]}>{children}</Animated.View>;
}
