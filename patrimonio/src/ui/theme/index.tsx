import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme, useWindowDimensions } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useFinance } from '@/core';

import { WIDE, categorical, dark, light, type Palette } from './tokens';

export * from './numbers';
export * from './tokens';

export interface Theme {
  c: Palette;
  isDark: boolean;
  cat: (slot: number) => string;
  reduceMotion: boolean;
}

const ThemeContext = createContext<Theme>({ c: light, isDark: false, cat: (s) => categorical(s, false), reduceMotion: false });

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const pref = useFinance((s) => s.settings.theme);
  const reduceMotion = useReducedMotion();
  const isDark = pref === 'system' ? system === 'dark' : pref === 'dark';
  const value = useMemo<Theme>(
    () => ({ c: isDark ? dark : light, isDark, cat: (slot) => categorical(slot, isDark), reduceMotion }),
    [isDark, reduceMotion],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

/** Largura, tablet/desktop e texto ampliado, para adaptar a composição. */
export function useLayout() {
  const { width, height, fontScale } = useWindowDimensions();
  return { width, height, wide: width >= WIDE, bigText: fontScale >= 1.3, compact: width < 375 };
}
