import { Image, type ImageSource } from 'expo-image';

import type { Pose } from './chapters';

/* eslint-disable @typescript-eslint/no-require-imports */
interface Art { source: ImageSource | number; w: number; h: number; /** Quanto as patas passam da borda de baixo. */ drop: number; /** Quanto a mão passa da parede à direita. */ side: number; /** Apoiado em uma borda, e não atrás de uma parede. */ ledge?: boolean }

/** Medidas em pixels do arquivo. Cada pose foi desenhada para uma borda reta: embaixo e, em quase todas, à direita. */
export const ART: Record<Pose, Art> = {
  aceno: { source: require('../../../assets/images/mascote/aceno.webp'), w: 493, h: 383, drop: 15, side: 0, ledge: true },
  risada: { source: require('../../../assets/images/mascote/risada.webp'), w: 509, h: 355, drop: 15, side: 0, ledge: true },
  feliz: { source: require('../../../assets/images/mascote/feliz.webp'), w: 389, h: 431, drop: 0, side: 24 },
  legal: { source: require('../../../assets/images/mascote/legal.webp'), w: 411, h: 412, drop: 0, side: 27 },
  surpresa: { source: require('../../../assets/images/mascote/surpresa.webp'), w: 344, h: 423, drop: 0, side: 29 },
  moeda: { source: require('../../../assets/images/mascote/moeda.webp'), w: 344, h: 427, drop: 0, side: 0 },
};

export function Mascot({ pose, scale }: { pose: Pose; scale: number }) {
  const art = ART[pose];
  return <Image source={art.source} accessible={false} contentFit="contain" cachePolicy="memory-disk" style={{ width: art.w * scale, height: art.h * scale }} />;
}
