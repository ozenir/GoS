import { useEffect, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';

import { haptic } from '../haptics';
import { useTheme } from '../theme';
import { staysOpen, swipeIntent, turnsAway } from './swipeIntent';
import type { TrackProps } from './SwipeTrack';

function scroller(el: Element): Element | null {
  for (let up = el.parentElement; up; up = up.parentElement) if (up.scrollHeight > up.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(up).overflowY)) return up;
  return null;
}

/**
 * A biblioteca de gestos desliga a rolagem em cima da linha inteira. Aqui o navegador continua dono do toque,
 * e a linha só o assume quando o movimento começa claramente para o lado.
 */
export function SwipeTrack({ children, actions }: TrackProps) {
  const { reduceMotion } = useTheme();
  const box = useRef<ComponentRef<typeof View>>(null);
  const front = useRef<ComponentRef<typeof View>>(null);
  const back = useRef<ComponentRef<typeof View>>(null);
  const close = useRef(() => {});

  useEffect(() => {
    const el = box.current as unknown as HTMLElement;
    const row = front.current as unknown as HTMLElement;
    const side = back.current as unknown as HTMLElement;
    let open = false;
    let shift = 0;
    let from: { x: number; y: number; base: number } | null = null;
    let mine = false;
    let last = { x: 0, at: 0 };
    let speed = 0;
    let dragged = false;
    /** Lista que a linha rola à mão quando o dedo, já dela, vira para cima ou para baixo. */
    let page: { box: Element; y: number; top: number } | null = null;

    const place = (x: number, animate: boolean) => {
      shift = x;
      row.style.transition = animate && !reduceMotion ? 'transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none';
      row.style.transform = x ? `translateX(${x}px)` : '';
      if (x) side.style.visibility = 'visible';
      else if (!animate || reduceMotion) side.style.visibility = 'hidden';
    };
    const settle = (next: boolean) => {
      if (next && !open) haptic.light();
      if (next) document.addEventListener('pointerdown', outside, true);
      else document.removeEventListener('pointerdown', outside, true);
      open = next;
      place(next ? -side.offsetWidth : 0, shift !== (next ? -side.offsetWidth : 0));
    };
    const outside = (e: Event) => { if (!el.contains(e.target as Node)) settle(false); };
    const rest = () => { if (!open && !from) side.style.visibility = 'hidden'; };

    const begin = (x: number, y: number) => { from = { x, y, base: shift }; mine = false; dragged = false; speed = 0; page = null; };
    /** Devolve se o movimento é da linha. */
    const drag = (x: number, y: number, at: number, free: boolean) => {
      if (!from) return false;
      if (page) { page.box.scrollTop = page.top - (y - page.y); return true; }
      if (mine && turnsAway(x - from.x, y - from.y)) {
        const list = scroller(el);
        mine = false;
        settle(open);
        if (list) page = { box: list, y, top: list.scrollTop };
        return !!list;
      }
      if (!mine) {
        const to = swipeIntent(x - from.x, y - from.y, open);
        if (!to) return false;
        if (to === 'pagina' || !free) { from = null; return false; }
        mine = dragged = true;
        from = { ...from, x, y };
        last = { x, at };
      }
      if (at > last.at) speed = (x - last.x) / (at - last.at);
      last = { x, at };
      place(Math.max(-side.offsetWidth, Math.min(0, from.base + x - from.x)), false);
      return true;
    };
    const end = (at: number) => {
      if (mine) settle(staysOpen(shift, at - last.at > 80 ? 0 : speed, side.offsetWidth, open));
      from = page = null;
      mine = false;
    };

    const touchStart = (e: TouchEvent) => { if (e.touches.length === 1) begin(e.touches[0]!.clientX, e.touches[0]!.clientY); else end(e.timeStamp); };
    const touchMove = (e: TouchEvent) => { const t = e.touches[0]!; if (drag(t.clientX, t.clientY, e.timeStamp, e.cancelable) && e.cancelable) e.preventDefault(); };
    const touchEnd = (e: TouchEvent) => end(e.timeStamp);
    const mouseMove = (e: MouseEvent) => { if (drag(e.clientX, e.clientY, e.timeStamp, true)) e.preventDefault(); };
    const mouseUp = (e: MouseEvent) => { end(e.timeStamp); window.removeEventListener('mousemove', mouseMove); window.removeEventListener('mouseup', mouseUp); };
    const mouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      begin(e.clientX, e.clientY);
      window.addEventListener('mousemove', mouseMove);
      window.addEventListener('mouseup', mouseUp);
    };
    // Soltar depois de arrastar também gera um clique, que abriria a linha. Com ela aberta, o toque só fecha.
    const click = (e: MouseEvent) => {
      if (!dragged && !open) return;
      e.stopPropagation();
      e.preventDefault();
      if (!dragged) settle(false);
      dragged = false;
    };

    close.current = () => settle(false);
    side.style.visibility = 'hidden';
    el.addEventListener('touchstart', touchStart, { passive: true });
    el.addEventListener('touchmove', touchMove, { passive: false });
    el.addEventListener('touchend', touchEnd);
    el.addEventListener('touchcancel', touchEnd);
    row.addEventListener('mousedown', mouseDown);
    row.addEventListener('click', click, true);
    row.addEventListener('transitionend', rest);
    return () => {
      document.removeEventListener('pointerdown', outside, true);
      window.removeEventListener('mousemove', mouseMove);
      window.removeEventListener('mouseup', mouseUp);
      el.removeEventListener('touchstart', touchStart);
      el.removeEventListener('touchmove', touchMove);
      el.removeEventListener('touchend', touchEnd);
      el.removeEventListener('touchcancel', touchEnd);
      row.removeEventListener('mousedown', mouseDown);
      row.removeEventListener('click', click, true);
      row.removeEventListener('transitionend', rest);
      row.style.transform = '';
    };
  }, [reduceMotion]);

  return (
    <View ref={box} style={{ overflow: 'hidden' }}>
      <View ref={back} style={{ position: 'absolute', top: 0, bottom: 0, right: 0, flexDirection: 'row' }}>{actions(() => close.current())}</View>
      <View ref={front}>{children}</View>
    </View>
  );
}
