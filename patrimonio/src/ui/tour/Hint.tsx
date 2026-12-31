import { View } from 'react-native';

import { Icon } from '../components/Icon';
import { Rich } from '../components/Rich';
import { Txt } from '../components/Txt';
import { font, radius, space, useTheme } from '../theme';

/** Recado curto do Patrick: a dica e o convite para experimentar. */
export function Hint({ icon, label, text, strong, solid }: { icon: 'lightbulb' | 'pointer'; label: string; text: string; strong?: boolean; /** Sobre um cartão opaco, onde o vidro não aparece. */ solid?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: space.md, borderRadius: radius.md, backgroundColor: strong ? c.glassBand[0] : solid ? c.fill : c.glassFill }}>
      <View style={{ marginTop: 1 }}><Icon name={icon} size={18} color={strong ? c.accent : c.warning} strokeWidth={2} /></View>
      <Txt variant="sub" style={{ flex: 1 }}><Txt variant="sub" tone={strong ? 'accent' : 'primary'} style={{ fontFamily: font.bold }}>{label}: </Txt><Rich text={text} variant="sub" /></Txt>
    </View>
  );
}
