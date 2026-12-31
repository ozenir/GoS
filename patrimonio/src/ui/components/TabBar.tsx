import { View } from 'react-native';
import { router, usePathname } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useFinance } from '@/core';

import { haptic } from '../haptics';
import { useMode, useViewOnly } from '../domain/Spaces';
import { TABS } from '../navigation';
import { elevation, font, radius, space, useLayout, useTheme } from '../theme';
import { Spot } from '../tour/Spot';
import { ClassicIcon, Icon } from './Icon';
import { Logo } from './Logo';
import { Press } from './Press';
import { Bar } from './Screen';
import { Txt } from './Txt';

const BAR = 62;

export function AddButton({ size = BAR }: { size?: number }) {
  const { isDark } = useTheme();
  // Quem só pode ver o espaço não tem o que registrar nele.
  if (useViewOnly()) return null;
  return (
    <Press
      accessibilityLabel="Nova movimentação"
      accessibilityHint="Abre o registro de receita, despesa ou transferência"
      feedback="light"
      to={0.92}
      onPress={() => router.push('/nova/transacao')}
      style={{ width: size, height: size, borderRadius: size / 2, boxShadow: isDark ? '0px 8px 24px rgba(20,40,255,0.35)' : '0px 8px 22px rgba(20,40,255,0.32)' }}>
      <LinearGradient colors={['#4AB0FF', '#2A6BFF', '#0B1EFF']} locations={[0, 0.45, 1]} start={{ x: 0.1, y: 0.9 }} end={{ x: 0.9, y: 0.1 }} style={{ flex: 1, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
        <ClassicIcon name="plus" size={size * 0.45} color="#FFFFFF" strokeWidth={2} />
      </LinearGradient>
    </Press>
  );
}

/** Pílula flutuante com as cinco abas e, ao lado, a ação de adicionar. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c, isDark } = useTheme();
  const { wide, compact } = useLayout();
  const insets = useSafeAreaInsets();
  if (wide) return null;
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: compact ? 10 : 14, paddingBottom: Math.max(insets.bottom - 6, 14), flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
      <Spot id="nav.abas" radius={BAR} style={[{ flex: 1, maxWidth: 520, borderRadius: radius.pill }, elevation(c, isDark, 2)]}>
        <Bar style={{ borderRadius: radius.pill, borderWidth: 1, borderColor: c.hairline }}>
          <View accessibilityRole="tablist" style={{ height: BAR, flexDirection: 'row', alignItems: 'center', paddingHorizontal: compact ? 8 : 12 }}>
            {TABS.map((tab) => {
              const index = state.routes.findIndex((r) => r.name === tab.key);
              const focused = state.index === index;
              const color = focused ? c.accent : c.textSecondary;
              return (
                <Press
                  key={tab.key}
                  accessibilityRole="tab"
                  accessibilityLabel={tab.label}
                  accessibilityState={{ selected: focused }}
                  to={0.92}
                  onPress={() => {
                    const route = state.routes[index];
                    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                    if (focused || event.defaultPrevented) return;
                    haptic.select();
                    navigateToTab(route.key);
                  }}
                  style={{ flexGrow: 1, flexShrink: 1, flexBasis: 'auto', minWidth: 44, height: BAR, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  <ClassicIcon name={tab.icon} size={22} color={color} strokeWidth={focused ? 2 : 1.6} />
                  <Txt variant="micro" color={color} numberOfLines={1} maxFontSizeMultiplier={1.05} style={{ fontSize: compact ? 9.2 : 10, lineHeight: 12, letterSpacing: -0.15, fontFamily: focused ? font.bold : font.semibold }}>{tab.label}</Txt>
                </Press>
              );
            })}
          </View>
        </Bar>
      </Spot>
      <Spot id="nav.adicionar" radius={BAR}><AddButton /></Spot>
    </View>
  );
}

/** Trilho flutuante à esquerda em tablets e telas largas. */
export function Rail() {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const path = usePathname();
  const name = useFinance((s) => s.profile.name);
  const mode = useMode();
  return (
    <View style={{ paddingLeft: space.lg, paddingVertical: space.lg, paddingTop: insets.top + space.lg, backgroundColor: c.bg }}>
      <View accessibilityRole="tablist" style={[{ flex: 1, width: 92, borderRadius: 30, borderCurve: 'continuous', backgroundColor: c.surface, alignItems: 'center', paddingVertical: space.xl }, elevation(c, isDark, 1)]}>
        <Logo size={38} />
        <View style={{ flex: 1, justifyContent: 'center', width: '100%' }}>
          <Spot id="nav.abas" style={{ gap: 6 }}>
          {TABS.map((tab) => {
            const on = tab.match.some((m) => (m === '/' ? path === '/' : path.startsWith(m)));
            return (
              <Press key={tab.key} accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: on }} onPress={() => router.navigate(tab.href)} style={{ alignItems: 'center', gap: 5, paddingVertical: 10 }}>
                <View style={{ width: 48, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.accentSoft : 'transparent' }}>
                  <ClassicIcon name={tab.icon} size={23} color={on ? c.accent : c.text} strokeWidth={on ? 1.9 : 1.6} />
                </View>
                <Txt variant="micro" tone={on ? 'accent' : 'secondary'} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontSize: 10.5, letterSpacing: -0.1 }}>{tab.label}</Txt>
              </Press>
            );
          })}
          </Spot>
        </View>
        <Spot id="nav.adicionar" radius={34}><AddButton size={52} /></Spot>
        <Press accessibilityLabel={mode ? `Configurações. Conta no modo ${mode.name}` : 'Configurações'} onPress={() => router.navigate('/configuracoes')} style={{ marginTop: space.xl }}>
          <Avatar name={name} size={44} mode />
        </Press>
      </View>
    </View>
  );
}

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
