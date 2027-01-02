import { memo, useState, type ComponentProps } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { font, useTheme, type TextVariant } from '../theme';
import { Txt, type Tone } from './Txt';

const n = (v: number) => Math.round(v * 100) / 100;

/** O mesmo texto recebe sempre o mesmo risco; textos diferentes, riscos diferentes. */
function dice(seed: string) {
  let a = 7;
  for (const ch of seed) a = (a * 31 + ch.charCodeAt(0)) | 0;
  return () => {
    a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff;
    return a / 0x7fffffff;
  };
}

/** Uma passada de marca-texto: sobe um pouco para a direita e termina irregular, como feita à mão. */
export function stroke(w: number, h: number, seed: string): string {
  const roll = dice(seed);
  const j = (k: number) => (roll() - 0.5) * k;
  const up = h * (0.1 + roll() * 0.12);
  const p = (x: number, y: number) => `${n(x)} ${n(y)}`;
  return `M${p(1 + j(1), h * 0.2 + up)}`
    + `C${p(w * 0.22, h * 0.12 + up + j(1))} ${p(w * 0.58, h * 0.02 + j(1))} ${p(w - 2, j(1))}`
    + `C${p(w + 0.6, h * 0.04)} ${p(w + 1.4, h * 0.24)} ${p(w - 0.6, h * 0.34)}`
    + `C${p(w + 1.2, h * 0.4)} ${p(w + 0.8, h * 0.78)} ${p(w - 3, h * 0.82 + j(1))}`
    + `C${p(w * 0.66, h * 0.84 + j(1.2))} ${p(w * 0.3, h * 0.96 + j(1))} ${p(3, h + up * 0.4)}`
    + `C${p(-0.6, h)} ${p(-1, h * 0.7)} ${p(1.2, h * 0.6)}`
    + `C${p(-0.8, h * 0.52)} ${p(-1, h * 0.34)} ${p(1, h * 0.2 + up)}Z`;
}

/** Palavra marcada à mão. A cor reforça o sentido; quem informa é o texto. */
export const Marked = memo(function Marked({ children, tone = 'secondary', variant = 'caption', style, ...rest }: { children: string; tone?: Tone; variant?: TextVariant; style?: StyleProp<ViewStyle> } & Pick<ComponentProps<typeof Txt>, 'accessibilityRole' | 'accessibilityLabel'>) {
  const { c } = useTheme();
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const ink = c.pen[tone as keyof typeof c.pen] ?? c.pen.neutral;
  const w = box ? box.w + 7 : 0;
  const h = box ? box.h * 0.54 : 0;
  return (
    <View style={[{ alignSelf: 'flex-start', maxWidth: '100%', marginHorizontal: 3 }, style]} onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setBox((b) => (b && Math.abs(b.w - width) < 0.5 && Math.abs(b.h - height) < 0.5 ? b : { w: width, h: height })); }}>
      {box ? (
        <Svg aria-hidden pointerEvents="none" width={w + 4} height={h + 4} viewBox={`-2 -2 ${n(w + 4)} ${n(h + 4)}`} style={{ position: 'absolute', left: -5, top: box.h * 0.47 - 2 }}>
          <Path d={stroke(w, h, children)} fill={ink} />
        </Svg>
      ) : null}
      <Txt variant={variant} fit {...rest} style={{ fontFamily: font.semibold }}>{children}</Txt>
    </View>
  );
});
