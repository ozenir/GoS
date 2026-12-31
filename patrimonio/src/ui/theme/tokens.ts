import type { TextStyle, ViewStyle } from 'react-native';

/**
 * Tokens do design system. Toda cor, medida e tempo da interface sai daqui.
 * A paleta categórica foi validada (contraste, daltonismo e separação) em cada modo:
 * o escuro usa degraus próprios, não uma inversão do claro.
 */

const categoricalLight = ['#7B00C8', '#C28E00', '#0B1EF2', '#B00035', '#0E9C94', '#E8630A', '#D9489F', '#2E8B2E'] as const;
const categoricalDark = ['#A45CF0', '#B58A12', '#4C73FF', '#DE3B63', '#12A39A', '#DB6A1E', '#C95A9E', '#3F9B45'] as const;

export interface Palette {
  bg: string;
  /** Cartões e listas. */
  surface: string;
  /** Folhas e elementos acima de um cartão. */
  raised: string;
  /** Preenchimento discreto: trilhos, campos, chips. */
  fill: string;
  fillPressed: string;
  hairline: string;
  outline: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  /** Texto sobre `ink`. */
  onInk: string;
  /** Botão principal e pílula do gráfico. */
  ink: string;
  accent: string;
  accentSoft: string;
  link: string;
  positive: string;
  positiveSoft: string;
  negative: string;
  negativeSoft: string;
  warning: string;
  /** Números: o que saiu e o que está em conta. */
  spend: string;
  cash: string;
  /** Entradas e saídas nos gráficos, distinguíveis também por quem não vê bem vermelho ou verde. */
  flow: readonly [string, string];
  warningSoft: string;
  /** Tinta do marca-texto, sob texto em `text`. */
  pen: Record<'positive' | 'negative' | 'warning' | 'accent' | 'neutral', string>;
  chartLine: string;
  chartFill: string;
  grid: string;
  guide: string;
  muted: string;
  glowA: string;
  glowB: string;
  scrim: string;
  shadow: string;
  bar: string;
  /** Vidro: fundo, contorno iluminado, faixa colorida e superfícies sobre ele. */
  glass: string;
  glassEdge: string;
  glassBand: readonly [string, string];
  glassTail: string;
  glassFill: string;
  glassTrack: string;
}

export const light: Palette = {
  bg: '#F5F5F7',
  surface: '#FFFFFF',
  raised: '#FFFFFF',
  fill: '#EFEFF3',
  fillPressed: '#E4E4EA',
  hairline: 'rgba(12,12,20,0.08)',
  outline: 'rgba(12,12,20,0.55)',
  text: '#0B0B10',
  textSecondary: '#5B5B66',
  textTertiary: '#696974',
  onInk: '#FFFFFF',
  ink: '#0F0F14',
  accent: '#7B00C8',
  accentSoft: '#F3E8FB',
  link: '#1226E0',
  positive: '#0B7A3B',
  positiveSoft: '#E3F4EA',
  negative: '#B00035',
  negativeSoft: '#FBE7EC',
  warning: '#8A5A00',
  spend: '#B8410A',
  cash: '#1A4FD6',
  flow: ['#0E9C94', '#D9480F'],
  warningSoft: '#FBF1DA',
  pen: { positive: '#B5EFCB', negative: '#FFC2CF', warning: '#FFDF7E', accent: '#E0C4FA', neutral: '#DDDDE7' },
  chartLine: '#6A00AD',
  chartFill: '#C94DE8',
  grid: 'rgba(12,12,20,0.07)',
  guide: 'rgba(90,40,90,0.30)',
  muted: '#B4B4BE',
  glowA: '#C5C6F2',
  glowB: '#EBC4E8',
  scrim: 'rgba(8,8,16,0.42)',
  shadow: '#1B1B3A',
  bar: 'rgba(250,250,252,0.78)',
  glass: 'rgba(250,249,255,0.68)',
  glassEdge: 'rgba(255,255,255,0.80)',
  glassBand: ['rgba(170,104,255,0.26)', 'rgba(112,126,255,0.20)'],
  glassTail: 'rgba(232,222,255,0.86)',
  glassFill: 'rgba(255,255,255,0.58)',
  glassTrack: 'rgba(40,20,80,0.14)',
};

export const dark: Palette = {
  bg: '#0B0B0F',
  surface: '#18181D',
  raised: '#212127',
  fill: '#26262D',
  fillPressed: '#32323B',
  hairline: 'rgba(255,255,255,0.09)',
  outline: 'rgba(255,255,255,0.50)',
  text: '#F6F6F9',
  textSecondary: '#ABABB7',
  textTertiary: '#92929E',
  onInk: '#0F0F14',
  ink: '#F6F6F9',
  accent: '#C08BFF',
  accentSoft: '#2C1F40',
  link: '#8FA6FF',
  positive: '#4FD08A',
  positiveSoft: '#14301F',
  negative: '#FF7D98',
  negativeSoft: '#3A1822',
  warning: '#F0BE57',
  spend: '#FFA36B',
  cash: '#8DB2FF',
  flow: ['#12A39A', '#DB6A1E'],
  warningSoft: '#352A12',
  pen: { positive: '#1C6B42', negative: '#8E2440', warning: '#8A6410', accent: '#5B2C9B', neutral: '#44444F' },
  chartLine: '#B77BFF',
  chartFill: '#9A4DE8',
  grid: 'rgba(255,255,255,0.08)',
  guide: 'rgba(220,190,255,0.24)',
  muted: '#5C5C68',
  glowA: '#2A2C78',
  glowB: '#52206B',
  scrim: 'rgba(0,0,0,0.62)',
  shadow: '#000000',
  bar: 'rgba(24,24,30,0.78)',
  glass: 'rgba(30,28,40,0.58)',
  glassEdge: 'rgba(255,255,255,0.20)',
  glassBand: ['rgba(164,92,255,0.34)', 'rgba(92,104,255,0.22)'],
  glassTail: 'rgba(62,46,98,0.84)',
  glassFill: 'rgba(255,255,255,0.12)',
  glassTrack: 'rgba(255,255,255,0.18)',
};

/** Cor por posição fixa da categoria; a posição nunca muda com filtros. */
export function categorical(slot: number, isDark: boolean): string {
  const set = isDark ? categoricalDark : categoricalLight;
  // Além da paleta (ex. "Outros") o tom é neutro: nenhuma cor se repete.
  return set[slot] ?? (isDark ? '#82828F' : '#868692');
}

export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

export const radius = { sm: 10, md: 14, lg: 18, xl: 22, card: 28, pill: 999 } as const;

export const HIT = 44;
export const WIDE = 900;
export const CONTENT_MAX = 680;
export const GUTTER = 20;

export const font = {
  regular: 'RedHatDisplay_400Regular',
  medium: 'RedHatDisplay_500Medium',
  semibold: 'RedHatDisplay_600SemiBold',
  bold: 'RedHatDisplay_700Bold',
} as const;

export type TextVariant =
  | 'hero' | 'largeTitle' | 'title' | 'title2' | 'headline' | 'body' | 'callout' | 'sub' | 'caption' | 'micro';

/** `cap` limita a ampliação do Dynamic Type por papel: corpo cresce muito, títulos menos. */
export const type: Record<TextVariant, TextStyle & { cap: number }> = {
  hero: { fontFamily: font.bold, fontSize: 44, lineHeight: 52, letterSpacing: -1.2, cap: 1.2 },
  largeTitle: { fontFamily: font.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.7, cap: 1.25 },
  title: { fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4, cap: 1.3 },
  title2: { fontFamily: font.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3, cap: 1.35 },
  headline: { fontFamily: font.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2, cap: 1.5 },
  body: { fontFamily: font.medium, fontSize: 16, lineHeight: 22, letterSpacing: -0.1, cap: 1.7 },
  callout: { fontFamily: font.medium, fontSize: 15, lineHeight: 21, letterSpacing: -0.1, cap: 1.7 },
  sub: { fontFamily: font.medium, fontSize: 14, lineHeight: 19, letterSpacing: 0, cap: 1.6 },
  caption: { fontFamily: font.medium, fontSize: 12.5, lineHeight: 17, letterSpacing: 0.05, cap: 1.6 },
  micro: { fontFamily: font.semibold, fontSize: 11, lineHeight: 14, letterSpacing: 0.1, cap: 1.3 },
};

export function elevation(p: Palette, isDark: boolean, level: 0 | 1 | 2 | 3): ViewStyle {
  if (level === 0) return {};
  if (isDark) {
    return level === 1 ? {} : { boxShadow: `0px ${level * 6}px ${level * 14}px rgba(0,0,0,0.45)` };
  }
  const spec = {
    1: '0px 1px 2px rgba(27,27,58,0.03), 0px 6px 20px rgba(27,27,58,0.035)',
    2: '0px 2px 6px rgba(27,27,58,0.05), 0px 14px 34px rgba(27,27,58,0.09)',
    3: '0px 6px 16px rgba(27,27,58,0.08), 0px 26px 60px rgba(27,27,58,0.18)',
  }[level];
  return { boxShadow: spec };
}

export const motion = {
  press: { damping: 22, stiffness: 420, mass: 0.6 },
  gentle: { damping: 26, stiffness: 220, mass: 0.9 },
  duration: { fast: 160, base: 260, reveal: 700 },
} as const;
