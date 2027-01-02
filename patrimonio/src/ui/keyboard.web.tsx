import { useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { ScrollView } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';

import type { FieldNav, KeyboardFormProps } from './keyboard';

export const KeyboardProvider = ({ children }: { children: ReactNode }) => children;

/** No navegador do celular o teclado encolhe a área visível, não a página. */
const covered = () => {
  const v = window.visualViewport;
  if (!v || v.scale > 1.01) return 0;
  const gap = window.innerHeight - v.height - v.offsetTop;
  return gap > 80 ? gap : 0;
};

function useViewport(run: () => void) {
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  useEffect(() => {
    const v = window.visualViewport;
    const on = () => latest.current();
    on();
    v?.addEventListener('resize', on);
    v?.addEventListener('scroll', on);
    return () => {
      v?.removeEventListener('resize', on);
      v?.removeEventListener('scroll', on);
    };
  }, []);
}

export function useKeyboardHeight() {
  const height = useSharedValue(0);
  useViewport(() => height.set(covered()));
  return height;
}

export function KeyboardForm({ bottomOffset = 0, children, ...props }: KeyboardFormProps) {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null);
  const height = useKeyboardHeight();
  const spacer = useAnimatedStyle(() => ({ height: height.get() }));
  const reveal = () => requestAnimationFrame(() => {
    const node = ref.current as unknown as HTMLElement | null;
    const field = document.activeElement;
    const gap = covered();
    if (!node || !gap || !field || !node.contains(field)) return;
    const box = field.getBoundingClientRect();
    const over = box.bottom - (window.innerHeight - gap - bottomOffset);
    const under = box.top - node.getBoundingClientRect().top;
    if (over > 0) node.scrollTop += over;
    else if (under < 0) node.scrollTop += under;
  });
  useViewport(reveal);
  return (
    <ScrollView ref={ref} onFocus={reveal} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...props}>
      {children}
      <Animated.View style={spacer} />
    </ScrollView>
  );
}

/** Navegadores já mostram setas e "OK" acima do teclado. */
export const useFieldNav = (): FieldNav | null => null;
export const focusField = (_to: 'prev' | 'next') => {};
