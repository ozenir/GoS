import { createContext, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { Platform, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import type { Rect } from './place';

/** O nó nativo de uma View. */
export type Node = ComponentRef<typeof View>;
interface Scrollable { scrollTo?: (o: { y: number; animated: boolean }) => void; getScrollResponder?: () => Scrollable | null }

export interface Scroller {
  /** Rola a página `dy` pontos, sem passar do começo nem do fim. */
  by: (dy: number, animated: boolean) => void;
  /** Altura visível, sem a barra fixa de botões do rodapé. Zero enquanto não se sabe. */
  height: () => number;
}

/** Página que contém o ponto, para o tutorial trazê-lo à vista. */
export const ScrollHost = createContext<Scroller | null>(null);

/** Liga uma lista rolável ao tutorial. `rest` é a posição de repouso (negativa sob o título grande do iOS). */
export function useScroller(y: { get: () => number }, rest = 0) {
  const ref = useRef<Scrollable>(null);
  const [size] = useState(() => ({ content: 0, view: 0 }));
  const scroller = useMemo<Scroller>(() => ({
    height: () => size.view,
    by(dy, animated) {
      const list = ref.current?.getScrollResponder?.() ?? ref.current;
      const last = size.content && size.view ? Math.max(rest, size.content - size.view) : Infinity;
      list?.scrollTo?.({ y: Math.max(rest, Math.min(last, y.get() + dy)), animated });
    },
  }), [y, rest, size]);
  const bind = {
    ref: ref as RefObject<never>,
    onContentSizeChange: (_w: number, h: number) => { size.content = h; },
    onLayout: (e: LayoutChangeEvent) => { size.view = e.nativeEvent.layout.height; },
  };
  return { bind, scroller };
}

interface Entry { node: RefObject<Node | null>; scroller: Scroller | null; radius: number }
const spots = new Map<string, Entry[]>();

/** O mais recente vale: a mesma tela pode estar aberta mais de uma vez. */
export const findSpot = (id: string) => spots.get(id)?.at(-1) ?? null;

export const measure = (node: RefObject<Node | null>) => new Promise<Rect | null>((resolve) => {
  const late = setTimeout(() => resolve(null), 250);
  if (!node.current) return;
  node.current.measureInWindow((x, y, w, h) => { clearTimeout(late); resolve(w > 0 && h > 0 ? { x, y, w, h } : null); });
});

/** Marca um trecho da tela que o tutorial pode iluminar. */
export function Spot({ id, children, style, radius = 28 }: { id: string; children: ReactNode; style?: StyleProp<ViewStyle>; radius?: number }) {
  const node = useRef<Node>(null);
  const scroller = useContext(ScrollHost);
  useEffect(() => {
    const entry = { node, scroller, radius };
    spots.set(id, [...(spots.get(id) ?? []), entry]);
    return () => { spots.set(id, (spots.get(id) ?? []).filter((x) => x !== entry)); };
  }, [id, scroller, radius]);
  return <View ref={node} collapsable={false} style={style}>{children}</View>;
}

/** Fora do iOS a página começa em zero; nele, sob a barra e o título grande. */
export const restOf = (insetTop: number) => (Platform.OS === 'ios' ? -(insetTop + 96) : 0);
