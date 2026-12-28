import { useState } from 'react';
import { Platform, type LayoutChangeEvent } from 'react-native';
import { usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';

import { haptic } from '../haptics';

/** Na web, o gesto horizontal não pode travar a rolagem da página (regra `data-rola` em public/index.html). */
export const letsScroll = (Platform.OS === 'web' ? { dataSet: { rola: '' } } : {}) as object;

export function useWidth(): [number, (e: LayoutChangeEvent) => void] {
  const [w, setW] = useState(0);
  return [w, (e) => setW(Math.round(e.nativeEvent.layout.width))];
}

/**
 * Leitura de um ponto do gráfico. Tocar, arrastar na horizontal ou segurar e arrastar escolhe o ponto,
 * que continua escolhido ao soltar; na vertical a tela rola. `labels` identifica o eixo: se ele muda, a escolha se desfaz.
 */
export function useScrub(labels: readonly string[], indexAt: (x: number) => number) {
  const count = labels.length;
  const axis = labels.join('|');
  const [picked, setPicked] = useState<number | null>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const [seen, setSeen] = useState(axis);
  if (seen !== axis) {
    setSeen(axis);
    setPicked(null);
    setHovered(null);
  }
  const at = (x: number) => Math.max(0, Math.min(count - 1, indexAt(x)));
  const move = (x: number) => {
    if (count === 0) return;
    const i = at(x);
    if (i !== picked) haptic.select();
    setPicked(i);
  };
  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-6, 6],
    failOffsetY: [-14, 14],
    onActivate: (e) => move(e.x),
    onUpdate: (e) => move(e.x),
  });
  // Dedo parado por um instante já escolhe, e daí em diante o movimento não precisa ser reto.
  const hold = usePanGesture({ runOnJS: true, activateAfterLongPress: 180, onActivate: (e) => move(e.x), onUpdate: (e) => move(e.x) });
  const tap = useTapGesture({ runOnJS: true, maxDuration: 600, maxDistance: 14, onActivate: (e) => move(e.x) });
  const gesture = useSimultaneousGestures(pan, hold, tap);
  // Com mouse, passar por cima só espia; o clique é que escolhe.
  const hover = Platform.OS === 'web'
    ? ({
        onPointerMove: (e: { nativeEvent: { offsetX: number; pointerType: string } }) => { if (e.nativeEvent.pointerType === 'mouse' && count) setHovered(at(e.nativeEvent.offsetX)); },
        onPointerLeave: () => setHovered(null),
      } as object)
    : null;
  return { active: hovered ?? picked, gesture, hover };
}
