import { FILLED } from './filled';

/**
 * Os ícones do app: desenhos cheios da família Fluent, mais os poucos que ela não tem, no mesmo estilo.
 * Quadro de 24. `fill` é a forma cheia, `line` um traço arredondado e `turn` gira o desenho em meia-volta.
 * Os que também existem coloridos estão em `color.ts`, com o mesmo nome.
 */
export interface Art { fill?: string; line?: string; turn?: boolean }

const n = (v: number) => Math.round(v * 100) / 100;
const at = (x: number, y: number, r: number, deg: number) => `${n(x + r * Math.cos((deg * Math.PI) / 180))} ${n(y + r * Math.sin((deg * Math.PI) / 180))}`;
/** Arco no sentido do relógio, em graus: 0 é a direita e 90 é embaixo. */
const arc = (x: number, y: number, r: number, from: number, to: number) => `M${at(x, y, r, from)}A${r} ${r} 0 0 1 ${at(x, y, r, to)}`;
const dot = (x: number, y: number, r: number) => `M${n(x - r)} ${y}a${r} ${r} 0 1 1 ${n(2 * r)} 0a${r} ${r} 0 1 1 ${n(-2 * r)} 0z`;

const OWN = {
  circle: { line: dot(12, 12, 9) },
  nfc: { line: arc(5, 12, 5.6, -44, 44) + arc(5, 12, 10, -44, 44) + arc(5, 12, 14.4, -44, 44), fill: dot(5, 12, 1.8) },
  recebi: { fill: FILLED.paguei, turn: true },
  sprout: { fill: 'M4 20.6a4.4 4.4 0 0 1 4.4-3.4h2.85v-3.8C6 13.6 3 11 2.6 6.2A1.1 1.1 0 0 1 3.8 5c4.1.2 6.7 2.2 7.3 5.9l.15 2.5c.1-.8.5-1.5 1.05-2.2C12 5.5 15.2 2.2 20.5 2a1.1 1.1 0 0 1 1.1 1.2c-.3 5.2-3.4 8-8.85 8.2v5.8h2.85a4.4 4.4 0 0 1 4.4 3.4 1.2 1.2 0 0 1-1.2 1.4H5.2A1.2 1.2 0 0 1 4 20.6z' },
} as const satisfies Record<string, Art>;

export type ArtName = keyof typeof FILLED | keyof typeof OWN;
export const ART = {
  ...Object.fromEntries(Object.entries(FILLED).map(([name, fill]) => [name, { fill }])),
  ...OWN,
} as Record<ArtName, Art>;
