import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { formatDate, type CardSummary, type CreditCard as CardModel } from '@/core';

import { useWidth } from '../charts/useScrub';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { useMoney } from '../money';
import { cardGradients, font, motion, space, useTheme } from '../theme';

const BRAND_NAME = { visa: 'Visa', mastercard: 'Mastercard', elo: 'Elo', amex: 'American Express' } as const;

function Brand({ brand }: { brand: CardModel['brand'] }) {
  if (brand === 'mastercard') {
    return (
      <Svg width={38} height={24} viewBox="0 0 38 24">
        <Circle cx={12} cy={12} r={11} fill="#FFFFFF" fillOpacity={0.9} />
        <Circle cx={26} cy={12} r={11} fill="#FFFFFF" fillOpacity={0.45} />
      </Svg>
    );
  }
  const label = { visa: 'VISA', elo: 'elo', amex: 'AMEX' }[brand];
  return <Txt color="#FFFFFF" maxFontSizeMultiplier={1} style={{ fontFamily: font.bold, fontSize: brand === 'elo' ? 22 : 19, lineHeight: 24, fontStyle: brand === 'visa' ? 'italic' : 'normal', letterSpacing: brand === 'visa' ? -0.6 : 0 }}>{label}</Txt>;
}

/** Face do cartão: brilho azul da referência com a fatura atual no centro. */
export function CardFace({ summary, tint, width, height, quiet }: { summary: CardSummary; tint: number; width: number; height: number; quiet?: boolean }) {
  const { money } = useMoney();
  const { card, current } = summary;
  const g = cardGradients[tint % cardGradients.length];
  const small = width < 290;
  return (
    <LinearGradient colors={[...g]} locations={[0, 0.5, 1]} start={{ x: 0, y: 0.85 }} end={{ x: 1, y: 0.15 }} style={{ width, height, borderRadius: 26, borderCurve: 'continuous', padding: small ? 16 : 20, justifyContent: 'space-between', overflow: 'hidden' }}>
      <LinearGradient colors={['rgba(255,255,255,0.20)', 'rgba(255,255,255,0)']} start={{ x: 0, y: 0 }} end={{ x: 0.5, y: 0.7 }} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', opacity: quiet ? 0 : 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <Icon name="nfc" size={20} color="#FFFFFF" />
          <Txt variant="sub" color="#FFFFFF" numberOfLines={1} maxFontSizeMultiplier={1.1} style={{ flex: 1, fontFamily: font.semibold }}>{card.name}</Txt>
        </View>
        <Brand brand={card.brand} />
      </View>
      <View style={{ alignItems: 'center', opacity: quiet ? 0 : 1 }}>
        <Txt variant="caption" color="rgba(255,255,255,0.88)" maxFontSizeMultiplier={1.1}>Fatura atual</Txt>
        <Txt variant="title" fit color="#FFFFFF" align="center" maxFontSizeMultiplier={1.1} style={{ width: '100%', fontSize: small ? 25 : 29, lineHeight: 36 }}>{money(current.total)}</Txt>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', opacity: quiet ? 0 : 1 }}>
        <Txt variant="sub" color="rgba(255,255,255,0.92)" tabular maxFontSizeMultiplier={1.1} style={{ letterSpacing: 1.6 }}>•••• {card.last4}</Txt>
        <Txt variant="sub" color="rgba(255,255,255,0.92)" maxFontSizeMultiplier={1.1}>vence {formatDate(current.dueDate, 'curta').slice(0, 5)}</Txt>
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
          <View style={{ height: h, width }}>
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
