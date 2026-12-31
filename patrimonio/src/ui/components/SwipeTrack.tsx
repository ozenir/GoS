import type { ReactNode } from 'react';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';

import { haptic } from '../haptics';

export interface TrackProps { children: ReactNode; actions: (close: () => void) => ReactNode }

/** No aparelho, a biblioteca de gestos já divide o toque com a rolagem. Na web vale o SwipeTrack.web. */
export function SwipeTrack({ children, actions }: TrackProps) {
  return (
    <ReanimatedSwipeable
      friction={1.2}
      rightThreshold={42}
      dragOffsetFromRight={-18}
      dragOffsetFromLeft={18}
      overshootRight={false}
      onSwipeableWillOpen={() => haptic.light()}
      renderRightActions={(_p, shift, m) => <Actions shift={shift}>{actions(m.close)}</Actions>}>
      {children}
    </ReanimatedSwipeable>
  );
}

/** Só aparece durante o gesto: em repouso, a cor não vaza pelas bordas arredondadas. */
function Actions({ shift, children }: { shift: SharedValue<number>; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.abs(shift.get()) > 1 ? 1 : 0 }));
  return <Animated.View style={[{ flexDirection: 'row' }, style]}>{children}</Animated.View>;
}
