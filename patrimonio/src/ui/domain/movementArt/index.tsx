import { memo, useId } from 'react';
import Svg, { ClipPath, Defs, G, Path } from 'react-native-svg';

import type { MovementKind } from '@/core';

import type { Shape } from './draw';
import { EXPENSE_ART } from './expense';
import { INCOME_ART } from './income';

/** Exaustivo de propósito: tipo de movimentação sem desenho não compila. */
const ART: Record<MovementKind, (typeof EXPENSE_ART)['outros']> = { ...EXPENSE_ART, ...INCOME_ART };

const draw = ([d, color, stroke]: Shape, key: number) =>
  stroke ? <Path key={key} d={d} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" /> : <Path key={key} d={d} fill={color} />;

/** Ilustração do tipo de movimentação. Decorativa: quem a contém dá o rótulo acessível. */
export const MovementIcon = memo(function MovementIcon({ kind, size = 42 }: { kind: MovementKind; size?: number }) {
  const id = `m${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const { ground, bg, bleed, art } = ART[kind];
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessible={false} aria-hidden importantForAccessibility="no-hide-descendants">
      {bleed ? <Defs><ClipPath id={id}><Path d={ground} /></ClipPath></Defs> : null}
      <Path d={ground} fill={bg} />
      <G clipPath={bleed ? `url(#${id})` : undefined}>
        {art.map((x, i) => ('turn' in x ? <G key={i} transform={`rotate(${x.turn} 32 32)`}>{x.of.map(draw)}</G> : draw(x, i)))}
      </G>
    </Svg>
  );
});
