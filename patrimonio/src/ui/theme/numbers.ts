import type { Palette } from './tokens';

/**
 * O que um número representa. A cor sai daqui, e não da tela: a mesma coisa tem a mesma cor no app inteiro.
 * `resultado` é o que sobrou, rendeu ou variou; `uso`, quanto de um limite já foi (1 é o limite); `nota` vai de 0 a 100.
 */
export type Means = 'receita' | 'despesa' | 'saldo' | 'investido' | 'divida' | 'resultado' | 'uso' | 'nota';

/** A cor nunca é o único sinal: o rótulo, o + e o - continuam na tela. */
export function numberColor(c: Palette, means: Means, value: number): string {
  if (means === 'uso') return value > 1 ? c.negative : value >= 0.8 ? c.warning : c.positive;
  if (means === 'nota') return value < 40 ? c.negative : value < 70 ? c.warning : c.positive;
  if (value === 0) return c.textSecondary;
  if (means === 'resultado') return value > 0 ? c.positive : c.negative;
  if (means === 'saldo') return value > 0 ? c.cash : c.negative;
  return { receita: c.positive, despesa: c.spend, investido: c.accent, divida: c.negative }[means];
}
