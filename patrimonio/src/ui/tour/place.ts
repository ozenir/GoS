export interface Rect { x: number; y: number; w: number; h: number }

export interface Placement {
  x: number;
  y: number;
  /** Área iluminada; `null` quando o balão fala do app como um todo. */
  hole: Rect | null;
  /** De que lado do balão sai a ponta, e onde, ao longo desse lado. */
  tail: { side: 'top' | 'bottom' | 'left' | 'right'; at: number } | null;
  /** O elemento inteiro aparece e o balão não cobre nada dele. */
  fits: boolean;
}

interface Area { w: number; h: number; /** Limites livres de barra de status e gestos. */ top: number; bottom: number; /** Onde a luz pode começar quando o elemento sai pelo alto. */ head?: number }

export const MARGIN = 12;
export const TAIL = 14;
export const PAD = 8;
/** Distância mínima da ponta até o canto arredondado. */
const CORNER = 34;

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(Math.max(min, max), v));

/** Espaço entre o elemento e o balão embaixo dele, já com a cabeça do mascote. */
export const gapFor = (pop: number) => Math.max(TAIL, pop) + 2;

/**
 * Escolhe onde o balão fica: embaixo do elemento, em cima, ao lado ou, se nada couber,
 * encostado em uma borda com a luz só na parte visível.
 * `pop` é o quanto o mascote passa do alto do balão; `mascot`, a largura que ele ocupa à direita.
 */
export function place(target: Rect | null, box: { w: number; h: number }, area: Area, pop: number, mascot: number): Placement {
  const lowest = area.bottom - box.h;
  if (!target) return { x: (area.w - box.w) / 2, y: clamp((area.top + pop + lowest) / 2, area.top + pop, lowest), hole: null, tail: null, fits: true };

  const head = area.head ?? 4;
  const left = Math.max(4, target.x - PAD);
  const right = Math.min(area.w - 4, target.x + target.w + PAD);
  const top = target.y - PAD;
  const bottom = target.y + target.h + PAD;
  const hole = { x: left, y: top, w: right - left, h: bottom - top };
  const center = left + hole.w / 2;
  const x = clamp(center - box.w / 2, MARGIN, area.w - box.w - MARGIN);
  const along = (side: 'top' | 'bottom'): Placement['tail'] => {
    const max = box.w - (side === 'top' ? mascot + TAIL : CORNER);
    const at = clamp(center - x, CORNER, max);
    // Longe demais do elemento, a ponta indicaria o lugar errado.
    return x + at < left - TAIL || x + at > right + TAIL ? null : { side, at };
  };
  const visible = top >= area.top - PAD * 2;
  const gap = gapFor(pop);

  if (visible && bottom + gap <= lowest) return { x, y: bottom + gap, hole, tail: along('top'), fits: true };
  if (bottom <= area.h && top - TAIL - box.h - pop >= area.top) return { x, y: top - TAIL - 2 - box.h, hole, tail: along('bottom'), fits: true };

  const beside = right + TAIL + box.w + MARGIN <= area.w ? 'left' : left - TAIL - box.w >= MARGIN ? 'right' : null;
  if (beside) {
    const seen = { ...hole, y: Math.max(4, top), h: Math.min(area.h - 4, bottom) - Math.max(4, top) };
    const y = clamp(seen.y + Math.min(seen.h, area.h) / 2 - box.h / 2, area.top + pop, lowest);
    return {
      x: beside === 'left' ? right + TAIL : left - TAIL - box.w,
      y,
      hole: seen.h > 0 ? seen : null,
      tail: seen.h > 0 ? { side: beside, at: clamp(seen.y + seen.h / 2 - y, CORNER, box.h - CORNER) } : null,
      fits: visible && bottom <= area.h,
    };
  }

  const below = Math.min(bottom, lowest - gap) - Math.max(head, top);
  const ceiling = area.top + pop + box.h + TAIL;
  const above = Math.min(area.h - 4, bottom) - Math.max(ceiling, top);
  // Em uma lista comprida, o começo explica mais do que o fim.
  const docked = below >= 120 || below >= above;
  const h = docked ? below : above;
  if (h < 40) return { x, y: docked ? lowest : area.top + pop, hole: null, tail: null, fits: false };
  return {
    x,
    y: docked ? lowest : area.top + pop,
    hole: { ...hole, y: docked ? Math.max(head, top) : Math.max(ceiling, top), h },
    tail: along(docked ? 'top' : 'bottom'),
    fits: false,
  };
}
