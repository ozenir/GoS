import { memo, useId } from 'react';
import { View, type ColorValue } from 'react-native';
import Svg, { Defs, G, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { isCustomId, movementKind, type Transaction, useCategory } from '@/core';

import { MovementIcon } from '../domain/movementArt';
import { ART, type Art, CLASSIC, type ClassicName, COLOR, type Grad, type IconName } from '../icons';
import { radius, useTheme } from '../theme';

export type { ClassicName, IconName };

const HIDDEN = { accessible: false, 'aria-hidden': true, importantForAccessibility: 'no-hide-descendants' } as const;

function Shape({ art, paint }: { art: Art; paint: string }) {
  return (
    <G transform={art.turn ? 'rotate(180 12 12)' : undefined}>
      {art.fill ? <Path d={art.fill} fill={paint} /> : null}
      {art.line ? <Path d={art.line} fill="none" stroke={paint} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" /> : null}
    </G>
  );
}

/** Ícone cheio, de uma cor. É decorativo: o rótulo acessível fica sempre no controle que o contém. */
export const Icon = memo(function Icon({ name, size = 22, color }: { name: IconName; size?: number; color?: ColorValue }) {
  const { c } = useTheme();
  return <Svg width={size} height={size} viewBox="0 0 24 24" {...HIDDEN}><Shape art={ART[name]} paint={(color ?? c.text) as string} /></Svg>;
});

/** Mistura duas cores de seis dígitos; `t` é quanto entra da segunda. */
const mix = (a: string, b: string, t: number) =>
  `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')}`;

const Stops = ({ of }: { of: Grad['stops'] }) => of.map(([offset, color, opacity], i) => <Stop key={i} offset={offset} stopColor={color} stopOpacity={opacity ?? 1} />);

/** Ícone colorido, para quando ele aparece grande. Sem versão colorida, o desenho cheio ganha um degradê da cor pedida. */
export const ColorIcon = memo(function ColorIcon({ name, size = 24, color }: { name: IconName; size?: number; color: string }) {
  const { isDark } = useTheme();
  // Cada desenho tem os próprios degradês: na web, o id vale para a página inteira.
  const id = useId().replace(/[^\w-]/g, '');
  const art = COLOR[name];
  if (!art) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24" {...HIDDEN}>
        <Defs><LinearGradient id={id} x1={5} y1={2} x2={17} y2={22} gradientUnits="userSpaceOnUse"><Stop offset={0} stopColor={mix(color, '#FFFFFF', isDark ? 0.22 : 0.38)} /><Stop offset={1} stopColor={color} /></LinearGradient></Defs>
        <Shape art={ART[name]} paint={`url(#${id})`} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" {...HIDDEN}>
      <Defs>
        {art.grads.map((g, i) => 'line' in g
          ? <LinearGradient key={i} id={`${id}-${i}`} x1={g.line[0]} y1={g.line[1]} x2={g.line[2]} y2={g.line[3]} gradientUnits="userSpaceOnUse">{Stops({ of: g.stops })}</LinearGradient>
          : <RadialGradient key={i} id={`${id}-${i}`} cx={g.ball[0]} cy={g.ball[1]} r={g.ball[2]} fx={g.ball[0]} fy={g.ball[1]} gradientUnits="userSpaceOnUse" gradientTransform={g.move ? `matrix(${g.move.join(' ')})` : undefined}>{Stops({ of: g.stops })}</RadialGradient>)}
      </Defs>
      {art.paths.map((p, i) => <Path key={i} d={p.d} fill={typeof p.fill === 'number' ? `url(#${id}-${p.fill})` : p.fill} fillOpacity={p.o ?? 1} fillRule={p.hollow ? 'evenodd' : 'nonzero'} />)}
    </Svg>
  );
});

/** Os ícones das categorias e dos menus do Início, em traço fino. */
export function ClassicIcon({ name, size = 22, color, strokeWidth = 1.6 }: { name: ClassicName; size?: number; color?: ColorValue; strokeWidth?: number }) {
  const { c } = useTheme();
  const Glyph = CLASSIC[name];
  return (
    <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Glyph size={size} color={(color ?? c.text) as string} strokeWidth={strokeWidth} />
    </View>
  );
}

export const iconOr = (name: string, fallback: IconName = 'circle'): IconName => (name in ART ? (name as IconName) : fallback);

/** Azulejo neutro com o ícone colorido; `color` vale para os que não têm cores próprias. */
export function Tile({ icon, color, size = 42 }: { icon: IconName; color: string; size?: number }) {
  const { c } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size >= 42 ? radius.md : radius.sm + 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: c.fill,
      }}>
      <ColorIcon name={icon} size={Math.round(size * 0.68)} color={color} />
    </View>
  );
}

/**
 * Ilustração da categoria; com a movimentação em mãos, a do tipo exato (padaria, pedágio, consórcio…).
 * A que a pessoa criou tem o desenho e a cor que ela escolheu.
 */
export function CategoryTile({ categoryId, transaction, size = 42 }: { categoryId: string; transaction?: Pick<Transaction, 'type' | 'categoryId' | 'merchant' | 'description'>; size?: number }) {
  const own = useCategory(categoryId);
  if (isCustomId(own.id)) return <OwnTile icon={own.icon} slot={own.colorSlot} size={size} />;
  return <MovementIcon kind={movementKind(transaction ?? { type: 'despesa', categoryId, description: '' })} size={size} />;
}

export function OwnTile({ icon, slot, size = 42 }: { icon: string; slot: number; size?: number }) {
  const { cat } = useTheme();
  return (
    <View style={{ width: size, height: size, padding: size / 32 }}>
      <View style={{ flex: 1, borderRadius: size * 0.27, borderCurve: 'continuous', alignItems: 'center', justifyContent: 'center', backgroundColor: cat(slot) }}>
        <ClassicIcon name={icon in CLASSIC ? (icon as ClassicName) : 'tag'} size={Math.round(size * 0.54)} color="#FFFFFF" strokeWidth={2} />
      </View>
    </View>
  );
}
