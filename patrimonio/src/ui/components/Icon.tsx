import { View, type ColorValue } from 'react-native';

import { isCustomId, movementKind, type Transaction, useCategory } from '@/core';

import { MovementIcon } from '../domain/movementArt';
import { ICONS, type IconName } from '../icons';
import { radius, useTheme } from '../theme';

export type { IconName };

/** Ícone decorativo: o rótulo acessível fica sempre no controle que o contém. */
export function Icon({ name, size = 22, color, strokeWidth = 1.6 }: { name: IconName; size?: number; color?: ColorValue; strokeWidth?: number }) {
  const { c } = useTheme();
  const Glyph = ICONS[name];
  return (
    <View accessible={false} aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size }}>
      <Glyph size={size} color={(color ?? c.text) as string} strokeWidth={strokeWidth} />
    </View>
  );
}

export const iconOr = (name: string, fallback: IconName = 'circle'): IconName => (name in ICONS ? (name as IconName) : fallback);

/** Azulejo suave com o ícone de traço fino colorido, como nas linhas da referência. */
export function Tile({ icon, color, size = 42, plain }: { icon: IconName; color: string; size?: number; plain?: boolean }) {
  const { isDark } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size >= 42 ? radius.md : radius.sm + 1,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: plain ? 'transparent' : `${color}${isDark ? '2B' : '14'}`,
      }}>
      <Icon name={icon} size={Math.round(size * 0.5)} color={color} />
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
        <Icon name={iconOr(icon, 'tag')} size={Math.round(size * 0.54)} color="#FFFFFF" strokeWidth={2} />
      </View>
    </View>
  );
}
