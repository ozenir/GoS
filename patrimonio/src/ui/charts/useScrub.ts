import { useState } from 'react';
import { Platform, type LayoutChangeEvent } from 'react-native';
import { usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';

import { haptic } from '../haptics';

export function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

/** Arrastar na horizontal percorre os pontos (com toque háptico); na vertical a tela continua rolando. */
export function useScrub(count: number, indexAt: (x: number) => number, sticky = false) {
  const [active, setActive] = useState<number | null>(null);
  const move = (x: number) => {
    if (count === 0) return;
    const i = Math.max(0, Math.min(count - 1, indexAt(x)));
    setActive((prev) => {
      if (prev !== i) haptic.select();
      return i;
    });
  };
  const end = () => { if (!sticky) setActive(null); };
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: (e) => move(e.x),
    onUpdate: (e) => move(e.x),
    onFinalize: end,
  });
  const tap = useTapGesture({ runOnJS: true, maxDuration: 400, onActivate: (e) => move(e.x) });
  const gesture = useSimultaneousGestures(pan, tap);
  const hover = Platform.OS === 'web'
    ? ({
        onPointerMove: (e: { nativeEvent: { offsetX: number; pointerType: string } }) => { if (e.nativeEvent.pointerType === 'mouse') move(e.nativeEvent.offsetX); },
        onPointerLeave: () => end(),
      } as object)
    : null;
  return { active: active !== null && active < count ? active : null, setActive, gesture, hover };
}
