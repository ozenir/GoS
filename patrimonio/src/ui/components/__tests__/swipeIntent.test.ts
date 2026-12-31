import { describe, expect, it } from 'vitest';

import { staysOpen, swipeIntent, turnsAway } from '../swipeIntent';

const at = (deg: number, d = 20) => [-Math.cos((deg * Math.PI) / 180) * d, -Math.sin((deg * Math.PI) / 180) * d] as const;

describe('arrasto na linha', () => {
  it('fica com a página quando o dedo sobe, desce ou vai na diagonal', () => {
    for (const deg of [90, 75, 60, 50, 45, 40, 35, -35, -45, -90]) expect(swipeIntent(...at(deg), false)).toBe('pagina');
  });
  it('abre com um movimento para a esquerda que não precisa ser reto', () => {
    for (const deg of [0, 10, 20, 30, -10, -30]) expect(swipeIntent(...at(deg), false)).toBe('linha');
  });
  it('para a direita só vale com a linha aberta', () => {
    expect(swipeIntent(20, 0, false)).toBe('pagina');
    expect(swipeIntent(20, 0, true)).toBe('linha');
  });
  it('espera um pouco antes de decidir, mas menos que o iPhone', () => {
    expect(swipeIntent(-3, 2, false)).toBeNull();
    expect(swipeIntent(-8, 1, false)).toBe('linha');
  });
  it('devolve à página o arco do polegar, e não um tremor no caminho', () => {
    expect(turnsAway(-20, -40)).toBe(true);
    expect(turnsAway(-90, -40)).toBe(false);
    expect(turnsAway(-4, -12)).toBe(false);
  });
  it('ao soltar, o embalo conta', () => {
    expect(staysOpen(-30, 0, 168, false)).toBe(false);
    expect(staysOpen(-30, -0.6, 168, false)).toBe(true);
    expect(staysOpen(-80, 0, 168, false)).toBe(true);
    expect(staysOpen(-100, 0, 168, true)).toBe(false);
  });
});
