import { font, type TextVariant } from '../theme';
import { Txt } from './Txt';

/** Trechos entre ** saem em negrito. Fica dentro de um Txt da mesma variante. */
export function Rich({ text, variant = 'callout', color }: { text: string; variant?: TextVariant; color?: string }) {
  return text.split('**').map((part, i) => (i % 2 ? <Txt key={i} variant={variant} color={color} style={{ fontFamily: font.bold }}>{part}</Txt> : part));
}
