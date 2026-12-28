import { View } from 'react-native';

import { institutionById } from '@/core';

import { Txt } from '../components/Txt';
import { font } from '../theme';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Selo da instituição: cor e iniciais próprias, sem reproduzir marcas registradas. */
export function BankBadge({ institutionId, size = 40 }: { institutionId: string; size?: number }) {
  const bank = institutionById(institutionId);
  const fg = luminance(bank.color) > 0.3 ? '#0B0B10' : '#FFFFFF';
  return (
    <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ width: size, height: size, borderRadius: size * 0.32, borderCurve: 'continuous', backgroundColor: bank.color, alignItems: 'center', justifyContent: 'center' }}>
      <Txt color={fg} maxFontSizeMultiplier={1} style={{ fontFamily: font.bold, fontSize: size * (bank.short.length > 3 ? 0.27 : bank.short.length > 2 ? 0.31 : 0.36), lineHeight: size * 0.46, letterSpacing: -0.2 }}>{bank.short}</Txt>
    </View>
  );
}
