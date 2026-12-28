import { useLayoutEffect, type ComponentRef, type RefObject } from 'react';
import type { Text } from 'react-native';

/** Na web, adjustsFontSizeToFit não existe: mede o texto e reduz a fonte até caber. */
export function useFit(ref: RefObject<ComponentRef<typeof Text> | null>, base: number | null, content: unknown): void {
  useLayoutEffect(() => {
    const el = ref.current as unknown as HTMLElement | null;
    if (!base || !el) return;
    const fit = () => {
      el.style.textOverflow = 'clip';
      el.style.fontSize = `${base}px`;
      if (el.scrollWidth <= el.clientWidth) return;
      const ratio = Math.max(0.5, (el.clientWidth / el.scrollWidth) * 0.985);
      el.style.fontSize = `${base * ratio}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    if (el.parentElement) observer.observe(el.parentElement);
    document.fonts?.ready.then(fit).catch(() => {});
    return () => observer.disconnect();
  }, [ref, base, content]);
}
