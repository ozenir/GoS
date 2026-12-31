import { View } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';

import { useFinance } from '@/core';

import { useMode } from '../domain/Spaces';
import { font, useTheme } from '../theme';
import { Icon } from './Icon';
import { Txt } from './Txt';

/** Foto da pessoa ou, sem ela, as iniciais. Com `mode`, um pequeno ícone no canto diz se a conta está no Pessoal ou em um espaço. */
export function Avatar({ name, size = 44, mode }: { name: string; size?: number; mode?: boolean }) {
  const initials = name.trim().split(/\s+/).filter(Boolean).map((w) => w[0]).filter((_, i, a) => i === 0 || i === a.length - 1).join('').toUpperCase() || 'P';
  const photo = useFinance((s) => s.profile.photo);
  const face = photo
    ? <Image source={{ uri: photo }} accessible={false} contentFit="cover" transition={160} style={{ width: size, height: size, borderRadius: size / 2 }} />
    : (
      <LinearGradient colors={['#3B7BFF', '#5B45F0', '#8A1FD1']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="headline" color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontSize: size * 0.36, lineHeight: size * 0.46, fontFamily: font.bold }}>{initials}</Txt>
      </LinearGradient>
    );
  return mode ? <View style={{ width: size, height: size }}>{face}<ModeBadge size={size * 0.42} /></View> : face;
}

function ModeBadge({ size }: { size: number }) {
  const { c } = useTheme();
  const mode = useMode();
  if (!mode) return null;
  const shared = mode.icon === 'casa-nossa';
  return (
    <View style={{ position: 'absolute', right: -size * 0.24, bottom: -size * 0.18, width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: c.surface, backgroundColor: shared ? c.accent : c.textSecondary, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={shared ? 'house' : 'lock'} size={size * 0.54} color={shared ? '#FFFFFF' : c.surface} strokeWidth={2.6} />
    </View>
  );
}
