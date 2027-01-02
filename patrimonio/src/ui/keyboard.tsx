import { useEffect, useState } from 'react';
import type { ScrollViewProps } from 'react-native';
import { FocusedInputEvents, KeyboardAwareScrollView, KeyboardController, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useDerivedValue } from 'react-native-reanimated';

export { KeyboardProvider } from 'react-native-keyboard-controller';

/** Altura do teclado quadro a quadro, inclusive quando a pessoa o arrasta para fechar. */
export function useKeyboardHeight() {
  const { height } = useReanimatedKeyboardAnimation();
  return useDerivedValue(() => Math.max(0, -height.get()));
}

export interface KeyboardFormProps extends ScrollViewProps {
  /** Folga entre o teclado e o campo em foco (rodapé preso ao teclado + respiro). */
  bottomOffset?: number;
}

/** Rolagem de formulário: o campo em foco sobe junto com o teclado e nunca fica atrás dele. */
export function KeyboardForm(props: KeyboardFormProps) {
  return <KeyboardAwareScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false} {...props} />;
}

export interface FieldNav { current: number; count: number }

/** Posição do campo em foco entre os campos da tela; null onde o sistema já oferece essa navegação. */
export function useFieldNav(): FieldNav | null {
  const [nav, setNav] = useState<FieldNav>({ current: 0, count: 0 });
  useEffect(() => {
    const sub = FocusedInputEvents.addListener('focusDidSet', setNav);
    return () => sub.remove();
  }, []);
  return nav;
}

export const focusField = (to: 'prev' | 'next') => KeyboardController.setFocusTo(to);
