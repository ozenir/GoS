/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest';

import { demoData } from '@/core/domain/demo';
import { emptyData } from '@/core/domain/empty';

import { CHAPTERS, pathOf, stepsFor } from './chapters';
import { place, type Rect } from './place';

const T = '2026-03-15';
const source = Object.values(import.meta.glob<string>('../../**/*.tsx', { query: '?raw', import: 'default', eager: true })).join('\n');

describe('roteiro do tutorial', () => {
  const steps = CHAPTERS.flatMap((x) => x.steps);

  it('todo alvo existe em alguma tela', () => {
    for (const s of steps) if (s.target) expect(source, s.target).toContain(`id="${s.target}"`);
  });
  it('todo capítulo tem o que mostrar com dados e sem nenhum dado', () => {
    for (const data of [demoData(T), emptyData(T)]) for (const x of CHAPTERS) expect(stepsFor(x, data).length, x.id).toBeGreaterThan(0);
  });
  it('com dados mostra os gráficos; sem dados, por onde começar', () => {
    const targets = (d: ReturnType<typeof emptyData>) => stepsFor(CHAPTERS[0], d).map((s) => s.target);
    expect(targets(demoData(T))).toContain('inicio.grafico');
    expect(targets(demoData(T))).not.toContain('inicio.primeiros');
    expect(targets(emptyData(T))).toContain('inicio.primeiros');
    expect(targets(emptyData(T))).not.toContain('inicio.grafico');
  });
  it('caminhos são sempre rotas do app', () => {
    for (const data of [demoData(T), emptyData(T)]) for (const s of steps) expect(pathOf(s, data)).toMatch(/^\/[\w/-]*$/);
  });
  it('textos curtos e com negrito fechado', () => {
    for (const s of steps) {
      expect(s.title.length, s.title).toBeLessThanOrEqual(34);
      expect(s.body.length, s.title).toBeLessThanOrEqual(230);
      expect(s.body.split('**').length % 2, s.title).toBe(1);
      expect(`${s.title}${s.body}${s.tip ?? ''}${s.play ?? ''}`).not.toMatch(/[—–]/);
    }
  });
});

describe('posição do balão', () => {
  const area = { w: 390, h: 844, top: 59, bottom: 810 };
  const box = { w: 366, h: 330 };
  const inside = (p: { x: number; y: number }) => p.x >= 0 && p.x + box.w <= area.w && p.y >= area.top && p.y + box.h <= area.bottom;
  const overlap = (p: { x: number; y: number }, h: Rect) => p.x < h.x + h.w && p.x + box.w > h.x && p.y < h.y + h.h && p.y + box.h > h.y;

  it('nunca sai da tela nem cobre o que está iluminado', () => {
    for (const w of [44, 200, 350]) for (const h of [44, 160, 320, 700, 1500]) for (let y = -400; y < 1000; y += 37) for (const x of [10, 180, 330]) {
      const p = place({ x: Math.min(x, 380 - w), y, w, h }, box, area, 34, 130);
      expect(inside(p), `${w}x${h} em ${y}`).toBe(true);
      if (p.hole) expect(overlap(p, p.hole), `${w}x${h} em ${y}`).toBe(false);
    }
  });
  it('fica embaixo do que está no alto e em cima do que está no pé', () => {
    expect(place({ x: 20, y: 100, w: 350, h: 90 }, box, area, 34, 130)).toMatchObject({ fits: true, tail: { side: 'top' } });
    expect(place({ x: 14, y: 760, w: 290, h: 62 }, box, area, 34, 130)).toMatchObject({ fits: true, tail: { side: 'bottom' } });
  });
  it('sem alvo, centraliza sem luz', () => {
    const p = place(null, box, area, 150, 0);
    expect(p.hole).toBeNull();
    expect(inside(p)).toBe(true);
  });
  it('em tela larga, encosta ao lado de um cartão alto', () => {
    const p = place({ x: 130, y: 100, w: 540, h: 650 }, { w: 400, h: 330 }, { w: 1180, h: 820, top: 12, bottom: 808 }, 34, 130);
    expect(p).toMatchObject({ fits: true, tail: { side: 'left' } });
  });
});
