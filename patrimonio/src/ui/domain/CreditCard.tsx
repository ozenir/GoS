import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { formatDate, institutionById, type CardSummary, type CreditCard as CardModel } from '@/core';

import { letsScroll, useWidth } from '../charts/useScrub';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { useMoney } from '../money';
import { font, motion, space, useTheme } from '../theme';
import { cardTheme } from './cardThemes';

const BRAND_NAME = { visa: 'Visa', mastercard: 'Mastercard', elo: 'Elo', amex: 'American Express' } as const;

/** Bandeira simplificada no canto, nas próprias cores ou na tinta do cartão. */
function Brand({ brand, ink, mono }: { brand: CardModel['brand']; ink: string; mono?: boolean }) {
  if (brand === 'mastercard') {
    return (
      <Svg width={42} height={26} viewBox="0 0 42 26">
        <Circle cx={13} cy={13} r={12.5} fill={mono ? ink : '#EB001B'} fillOpacity={mono ? 0.95 : 1} />
        <Circle cx={29} cy={13} r={12.5} fill={mono ? ink : '#F79E1B'} fillOpacity={mono ? 0.5 : 0.92} />
      </Svg>
    );
  }
  const word = (label: string, size: number, color: string, italic?: boolean) => (
    <Txt color={color} maxFontSizeMultiplier={1} style={{ fontFamily: font.bold, fontSize: size, lineHeight: 26, fontStyle: italic ? 'italic' : 'normal', letterSpacing: italic ? -0.6 : 0 }}>{label}</Txt>
  );
  if (brand === 'visa') return word('VISA', 23, ink, true);
  if (brand === 'amex') return <View style={{ backgroundColor: '#006FCF', borderRadius: 5, paddingHorizontal: 7 }}>{word('AMEX', 14, '#FFFFFF')}</View>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Svg width={22} height={22} viewBox="0 0 22 22">
        {[['M3.6 6.7A8.5 8.5 0 0 1 14.6 3.3', '#FFCB05'], ['M18 6.2A8.5 8.5 0 0 1 18 15.8', '#00A4E0'], ['M14.6 18.7A8.5 8.5 0 0 1 3.6 15.3', '#EF4123']].map(([d, color]) => (
          <Path key={d} d={d} stroke={mono ? ink : color} strokeWidth={4} fill="none" />
        ))}
      </Svg>
      {word('elo', 21, ink)}
    </View>
  );
}

function Chip({ metal }: { metal: 'ouro' | 'prata' }) {
  const [base, line] = metal === 'ouro' ? ['#E9C46F', '#8C6A1F'] : ['#D9DCE3', '#767C8A'];
  return (
    <Svg width={36} height={27} viewBox="0 0 36 27">
      <Rect x={0.5} y={0.5} width={35} height={26} rx={5.5} fill={base} stroke={line} strokeOpacity={0.5} />
      <Path d="M0.5 9H12M0.5 18H12M24 9H35.5M24 18H35.5M12 0.5V26.5M24 0.5V26.5M12 13.5H24" stroke={line} strokeOpacity={0.65} strokeWidth={1} fill="none" />
    </Svg>
  );
}

const BRAND_WORDS = /\b(visa|mastercard|master|elo|amex|american express|cart[aã]o|de|do|da)\b/gi;
/** Apelido só aparece quando diz algo além do banco e da bandeira. */
const nickname = (name: string, bank: string) => {
  const rest = name.toLocaleLowerCase('pt-BR').replace(bank.toLocaleLowerCase('pt-BR'), '').replace(BRAND_WORDS, '').trim();
  return rest ? name : null;
};

/** Face do cartão nas cores da instituição, com chip, final, fatura e bandeira onde ficam no plástico. */
export function CardFace({ summary, tint, width, height, quiet }: { summary: CardSummary; tint: number; width: number; height: number; quiet?: boolean }) {
  const { money } = useMoney();
  const { card, current } = summary;
  const known = card.institutionId !== 'outra';
  const bank = known ? institutionById(card.institutionId).name : card.name;
  const nick = known ? nickname(card.name, bank) : null;
  const t = cardTheme(card.institutionId, tint);
  const small = width < 290;
  return (
    <LinearGradient colors={[...t.colors]} start={{ x: 0.35, y: 0 }} end={{ x: 0.65, y: 1 }} style={{ width, height, borderRadius: 24, borderCurve: 'continuous', padding: small ? 16 : 20, justifyContent: 'space-between', overflow: 'hidden' }}>
      <Svg width={width} height={height} viewBox="0 0 320 190" preserveAspectRatio="xMaxYMid slice" style={{ position: 'absolute', left: 0, top: 0 }}>
        {t.art.map((a, i) => (a.width
          ? <Path key={i} d={a.d} stroke={a.color} strokeOpacity={a.opacity ?? 1} strokeWidth={a.width} fill="none" />
          : <Path key={i} d={a.d} fill={a.color} fillOpacity={a.opacity ?? 1} />))}
      </Svg>
      <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, borderRadius: 24, borderCurve: 'continuous', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, opacity: quiet ? 0 : 1 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="title2" color={t.ink} numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 24, letterSpacing: -0.4 }}>{bank}</Txt>
          {nick ? <Txt variant="caption" color={t.ink} numberOfLines={1} maxFontSizeMultiplier={1.1}>{nick}</Txt> : null}
        </View>
        <Icon name="nfc" size={22} color={t.ink} strokeWidth={2} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: quiet ? 0 : 1 }}>
        <Chip metal={t.chip} />
        <Txt variant="sub" color={t.ink} tabular maxFontSizeMultiplier={1.1} style={{ letterSpacing: 1.6 }}>•••• {card.last4}</Txt>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, opacity: quiet ? 0 : 1 }}>
        <View style={{ flex: 1 }}>
          <Txt variant="caption" color={t.ink} numberOfLines={1} maxFontSizeMultiplier={1.1}>Fatura atual · vence {formatDate(current.dueDate, 'curta').slice(0, 5)}</Txt>
          <Txt variant="title" fit color={t.ink} maxFontSizeMultiplier={1.1} style={{ fontSize: small ? 25 : 28, lineHeight: 34 }}>{money(current.total)}</Txt>
        </View>
        <View style={{ paddingBottom: 4 }}><Brand brand={card.brand} ink={t.ink} mono={t.monoBrand} /></View>
      </View>
    </LinearGradient>
  );
}

export function useCardLabel() {
  const { say } = useMoney();
  return (s: CardSummary) => `Cartão ${s.card.name}, ${BRAND_NAME[s.card.brand]} final ${s.card.last4}. Fatura atual ${say(s.current.total)}, vence ${formatDate(s.current.dueDate, 'longa')}`;
}

const PEEK = 26;

function Layer({ position, count, children }: { position: number; count: number; children: React.ReactNode }) {
  const { reduceMotion } = useTheme();
  const p = useSharedValue(position);
  useEffect(() => {
    p.set(reduceMotion ? position : withSpring(position, motion.gentle));
  }, [position, reduceMotion, p]);
  const style = useAnimatedStyle(() => ({
    opacity: p.get() > 2.6 ? 0 : 1,
    transform: [{ translateX: Math.min(p.get(), 3) * PEEK }, { scaleY: 1 - Math.min(p.get(), 3) * 0.075 }],
  }));
  return <Animated.View style={[{ position: 'absolute', left: 0, top: 0, zIndex: count - position }, style]}>{children}</Animated.View>;
}

/** Pilha de cartões: o da frente abre os detalhes, os de trás vêm para frente ao tocar ou deslizar. */
export function CardStack({ cards }: { cards: CardSummary[] }) {
  const [width, onLayout] = useWidth();
  const label = useCardLabel();
  const { c } = useTheme();
  const [front, setFront] = useState(0);
  const n = cards.length;
  const active = n ? front % n : 0;
  const peeks = Math.min(2, n - 1);
  const w = Math.max(0, width - peeks * PEEK);
  const h = Math.round(Math.min(224, Math.max(176, w * 0.6)));

  const turn = (by: number) => {
    haptic.select();
    setFront((f) => (f + by + n) % n);
  };
  const pan = usePanGesture({
    enabled: n > 1,
    activeOffsetX: [-14, 14],
    failOffsetY: [-12, 12],
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationX) > 40) runOnJS(turn)(e.translationX < 0 ? 1 : -1);
    },
  });

  return (
    <View onLayout={onLayout}>
      {width > 0 ? (
        <GestureDetector gesture={pan}>
          <View {...letsScroll} style={{ height: h, width }}>
            {cards.map((s, i) => {
              const position = (i - active + n) % n;
              const isFront = position === 0;
              return (
                <Layer key={s.card.id} position={position} count={n}>
                  <Press
                    accessibilityLabel={label(s)}
                    accessibilityHint={isFront ? 'Abre o cartão' : 'Traz este cartão para frente'}
                    to={0.985}
                    onPress={() => (isFront ? router.push(`/cartoes/${s.card.id}`) : turn(position))}>
                    <CardFace summary={s} tint={i} width={w} height={h} quiet={!isFront} />
                  </Press>
                </Layer>
              );
            })}
          </View>
        </GestureDetector>
      ) : <View style={{ height: 190 }} />}
      {n > 1 ? (
        <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: space.md }}>
          {cards.map((s, i) => <View key={s.card.id} style={{ width: i === active ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === active ? c.text : c.muted }} />)}
        </View>
      ) : null}
    </View>
  );
}
