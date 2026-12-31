import { View } from 'react-native';

import { useFinance } from '@/core';

import { Avatar } from '../components/Avatar';
import { Marked } from '../components/Marked';
import { Txt } from '../components/Txt';
import { useOpenSpace } from './Spaces';

/** Nas telas de dentro e nos formulários: em qual espaço isto vai ficar. */
export function SpaceTag() {
  const open = useOpenSpace();
  const name = useFinance((s) => s.profile.name);
  if (!open) return null;
  return (
    <View accessible accessibilityLabel={`Você está em ${open.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <Avatar name={name} size={24} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, flexShrink: 1 }}>
        <Txt variant="caption" tone="secondary">Você está em</Txt>
        <Marked tone="accent" style={{ alignSelf: 'center', flexShrink: 1 }}>{open.name}</Marked>
      </View>
    </View>
  );
}
