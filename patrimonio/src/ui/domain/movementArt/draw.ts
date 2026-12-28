/** Quadro de 64 × 64. Preenchimento `[d, cor]` ou traço `[d, cor, espessura]`. */
export type Shape = readonly [d: string, color: string, stroke?: number];
/** Grupo girado em torno do centro do quadro. */
export interface Turn { turn: number; of: readonly Shape[] }
export interface Art {
  /** Silhueta do azulejo e a sua cor. */
  ground: string;
  bg: string;
  /** Recorta o desenho na silhueta, para o que sangra pelas bordas. */
  bleed?: boolean;
  art: readonly (Shape | Turn)[];
}

/** A luz vem sempre do alto, à esquerda: o lado direito e a base recebem esta sombra. */
export const SHADE = 'rgba(20,8,30,0.17)';

export const oval = (x: number, y: number, rx: number, ry: number) => `M${x - rx} ${y}a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0z`;
export const disc = (x: number, y: number, r: number) => oval(x, y, r, r);
/** Retângulo com raios por canto: topo esquerdo, topo direito, base direita, base esquerda. */
export const box = (x: number, y: number, w: number, h: number, tl = 0, tr = tl, br = tl, bl = br) =>
  `M${x + tl} ${y}h${w - tl - tr}a${tr} ${tr} 0 0 1 ${tr} ${tr}v${h - tr - br}a${br} ${br} 0 0 1 ${-br} ${br}h${bl + br - w}a${bl} ${bl} 0 0 1 ${-bl} ${-bl}v${bl + tl - h}a${tl} ${tl} 0 0 1 ${tl} ${-tl}z`;
/** Desenho em pixels: cada caractere igual a `ch` vira um quadrado. */
export const pixels = (x: number, y: number, size: number, rows: readonly string[], ch: string) =>
  rows.flatMap((row, j) => [...row.matchAll(new RegExp(`${ch}+`, 'g'))].map((m) => box(x + m.index * size, y + j * size, m[0].length * size, size))).join('');

const round = (n: number) => Math.round(n * 100) / 100;
/** Borda ondulada em volta de um círculo: a tampinha de garrafa. */
const crimped = (teeth: number, r: number, depth: number) =>
  Array.from({ length: teeth }, (_, i) => {
    const at = (k: number, rr: number) => `${round(32 + rr * Math.cos((2 * Math.PI * k) / teeth))} ${round(32 + rr * Math.sin((2 * Math.PI * k) / teeth))}`;
    return `${i ? '' : `M${at(0, r)}`}Q${at(i + 0.25, r + depth)} ${at(i + 0.5, r)}Q${at(i + 0.75, r - depth)} ${at(i + 1, r)}`;
  }).join('') + 'z';
/** Selo postal: seis furos por lado. */
const perforated = () => {
  const side = (x: number, y: number) => `l${2 * x} ${2 * y}${Array.from({ length: 6 }, () => `a3 3 0 0 0 ${6 * x} ${6 * y}`).join(`l${4 * x} ${4 * y}`)}l${2 * x} ${2 * y}`;
  return `M2 2${side(1, 0)}${side(0, 1)}${side(-1, 0)}${side(0, -1)}z`;
};

/** Todas ocupam o mesmo quadro de 60 e, onde há canto, ele tem raio 17. Só receita usa a moeda. */
export const GROUND = {
  tile: box(2, 2, 60, 60, 17),
  coin: disc(32, 32, 31),
  arch: box(3, 1, 58, 61, 29, 29, 15),
  /** Um canto vivo: gota ou coisa que passa correndo. */
  drop: box(2, 2, 60, 60, 27, 5, 27),
  dash: box(2, 2, 60, 60, 17, 26, 17, 5),
  notebook: box(2, 2, 60, 60, 8, 17, 17, 8),
  sleeve: box(3, 3, 58, 58, 8),
  ticket: 'M19 2H40a6 6 0 0 0 12 0A10 10 0 0 1 62 12V52A10 10 0 0 1 52 62a6 6 0 0 0-12 0H19A17 17 0 0 1 2 45V19A17 17 0 0 1 19 2z',
  octagon: 'M21.5 2h21a8 8 0 0 1 5.6 2.3l11.6 11.6A8 8 0 0 1 62 21.5v21a8 8 0 0 1-2.3 5.6L48.1 59.7a8 8 0 0 1-5.6 2.3h-21a8 8 0 0 1-5.6-2.3L4.3 48.1A8 8 0 0 1 2 42.5v-21a8 8 0 0 1 2.3-5.6L15.9 4.3A8 8 0 0 1 21.5 2z',
  nut: 'M18 5.5A8 8 0 0 1 25 1.5H39a8 8 0 0 1 7 4L61 28a8 8 0 0 1 0 8L46 58.5a8 8 0 0 1-7 4H25a8 8 0 0 1-7-4L3 36a8 8 0 0 1 0-8z',
  shield: 'M9 5Q32-1 55 5 62 7 62 15V32C62 47 49 58 32 63 15 58 2 47 2 32V15Q2 7 9 5z',
  bubble: 'M19 2H45A17 17 0 0 1 62 19V39A17 17 0 0 1 45 56H22L9.5 62.5C7 63.5 5.5 62 6 59.5L7.5 51.5A17 17 0 0 1 2 39V19A17 17 0 0 1 19 2z',
  cap: crimped(16, 29.5, 3.2),
  stamp: perforated(),
  pixel: 'M14 2H50V8H56V14H62V50H56V56H50V62H14V56H8V50H2V14H8V8H14z',
  stall: `${box(6, 14, 52, 48, 0, 0, 14)}M14 2H50Q54 2 55.5 5.5L62 20H2L8.5 5.5Q10 2 14 2z`,
} as const;
