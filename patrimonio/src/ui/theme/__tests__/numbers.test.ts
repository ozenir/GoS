import { describe, expect, it } from 'vitest';

import { type Means, numberColor } from '../numbers';
import { dark, light, type Palette } from '../tokens';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

describe('cor dos números', () => {
  it('muda com o que o número representa e com o valor dele', () => {
    expect(numberColor(light, 'receita', 100)).toBe(light.positive);
    expect(numberColor(light, 'despesa', 100)).toBe(light.spend);
    expect(numberColor(light, 'investido', 100)).toBe(light.accent);
    expect(numberColor(light, 'divida', 100)).toBe(light.negative);
    expect([1, -1].map((v) => numberColor(light, 'saldo', v))).toEqual([light.cash, light.negative]);
    expect([1, -1].map((v) => numberColor(light, 'resultado', v))).toEqual([light.positive, light.negative]);
  });
  it('avisa perto do limite e passa a vermelho só acima dele', () => {
    expect([0, 0.79, 0.8, 1, 1.01].map((v) => numberColor(light, 'uso', v))).toEqual([light.positive, light.positive, light.warning, light.warning, light.negative]);
    expect([39, 40, 70].map((v) => numberColor(light, 'nota', v))).toEqual([light.negative, light.warning, light.positive]);
  });
  it('deixa o zero neutro', () => {
    for (const m of ['receita', 'despesa', 'saldo', 'investido', 'divida', 'resultado'] as Means[]) expect(numberColor(dark, m, 0)).toBe(dark.textSecondary);
  });
  it('tem contraste para texto pequeno nos dois temas', () => {
    for (const c of [light, dark] as Palette[]) {
      for (const ink of [c.positive, c.negative, c.warning, c.spend, c.cash, c.accent]) for (const bg of [c.bg, c.surface, c.fill]) expect(contrast(ink, bg)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
