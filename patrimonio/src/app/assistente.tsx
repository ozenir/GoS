import { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Platform, ScrollView, TextInput, View } from 'react-native';
import { router, Stack, type Href } from 'expo-router';
import Animated, { FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { askAssistant, ASSISTANT_SUGGESTIONS, useFinance, useToday, type AssistantAnswer } from '@/core';
import { DemoNotice } from '@/ui/components/Bits';
import { MoreLink } from '@/ui/components/Card';
import { errorMessage } from '@/ui/components/Feedback';
import { Glow } from '@/ui/components/Glow';
import { Icon } from '@/ui/components/Icon';
import { STACK_HEADER } from '@/ui/components/Screen';
import { Press } from '@/ui/components/Press';
import { Txt } from '@/ui/components/Txt';
import { useKeyboardHeight } from '@/ui/keyboard';
import { useMoney } from '@/ui/money';
import { CONTENT_MAX, font, GUTTER, radius, space, useTheme } from '@/ui/theme';
import { Spot } from '@/ui/tour/Spot';

interface Turn { id: number; question: string; answer: AssistantAnswer | null; error?: string }

export default function Assistente() {
  const { c, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const seq = useRef(0);
  const seen = useRef(0);
  const keyboard = useKeyboardHeight();
  const rest = Math.max(insets.bottom, space.lg) - space.sm;
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, keyboard.get() - rest) }));
  const waiting = turns.some((t) => !t.answer && !t.error);

  const ask = async (q: string) => {
    const question = q.trim();
    if (!question || waiting) return;
    const id = ++seq.current;
    setText('');
    // Libera a tela para a resposta.
    if (Platform.OS !== 'web') Keyboard.dismiss();
    setTurns((t) => [...t, { id, question, answer: null }]);
    let patch: Partial<Turn>;
    try {
      patch = { answer: await askAssistant(question, useFinance.getState(), today) };
    } catch (e) {
      patch = { error: errorMessage(e) };
    }
    setTurns((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Assistente', headerTransparent: false, headerStyle: { backgroundColor: c.bg } }} />
      <Animated.View style={[{ flex: 1, backgroundColor: c.bg }, lift]}>
        {Platform.OS === 'ios' ? null : <Glow top={-STACK_HEADER - insets.top} />}
        <ScrollView
          ref={scroll}
          onContentSizeChange={() => { if (turns.length) scroll.current?.scrollToEnd({ animated: !reduceMotion }); }}
          onLayout={(e) => {
            // Teclado subindo encolhe a conversa: a última resposta sobe junto. Descendo, não briga com o dedo.
            const h = e.nativeEvent.layout.height;
            if (h < seen.current && turns.length) scroll.current?.scrollToEnd({ animated: false });
            seen.current = h;
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ flexGrow: 1, alignItems: 'center', paddingBottom: space.xl }}>
          {Platform.OS === 'ios' ? <Glow /> : null}
          <View style={{ width: '100%', maxWidth: CONTENT_MAX, paddingHorizontal: GUTTER, paddingTop: space.md, gap: space.xl, flexGrow: 1 }}>
            <DemoNotice />
            {turns.length === 0 ? (
              <View style={{ flexGrow: 1, justifyContent: 'center', gap: space.xxl, paddingVertical: space.xl }}>
                <View style={{ gap: space.sm }}>
                  <View style={{ width: 60, height: 60, borderRadius: 20, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm }}><Icon name="sparkles" size={29} color={c.accent} /></View>
                  <Txt variant="largeTitle" accessibilityRole="header">O que você quer saber?</Txt>
                  <Txt variant="body" tone="secondary">As respostas são calculadas no aparelho, com os seus dados.</Txt>
                </View>
                <Spot id="assistente.sugestoes" style={{ gap: space.sm }}>
                  {ASSISTANT_SUGGESTIONS.slice(0, 6).map((s) => (
                    <Press key={s} accessibilityLabel={s} onPress={() => ask(s)} to={0.985} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: c.surface, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: 14, minHeight: 50 }}>
                      <Txt variant="callout" style={{ flex: 1 }}>{s}</Txt>
                      <Icon name="arrow-up-right" size={17} color={c.textTertiary} />
                    </Press>
                  ))}
                </Spot>
              </View>
            ) : turns.map((t) => (
              <View key={t.id} style={{ gap: space.md }}>
                <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(220)} style={{ alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: c.ink, borderRadius: radius.xl, borderBottomRightRadius: 7, paddingHorizontal: space.lg, paddingVertical: 11 }}>
                  <Txt variant="callout" tone="onInk">{t.question}</Txt>
                </Animated.View>
                {t.answer ? (
                  <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(280)}><Answer a={t.answer} /></Animated.View>
                ) : (
                  <View accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', backgroundColor: c.surface, borderRadius: radius.xl, borderBottomLeftRadius: 7, paddingHorizontal: space.lg, paddingVertical: 11 }}>
                    <Txt variant="callout" tone={t.error ? 'negative' : 'secondary'}>{t.error ?? 'Calculando…'}</Txt>
                  </View>
                )}
              </View>
            ))}
          </View>
        </ScrollView>
        {turns.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm, paddingVertical: space.sm }}>
            {ASSISTANT_SUGGESTIONS.filter((s) => !turns.some((t) => t.question === s)).slice(0, 6).map((s) => (
              <Press key={s} accessibilityLabel={s} onPress={() => ask(s)} style={{ backgroundColor: c.surface, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' }}><Txt variant="sub" tone="secondary" maxFontSizeMultiplier={1.3}>{s}</Txt></Press>
            ))}
          </ScrollView>
        ) : null}
        <View style={{ alignItems: 'center', paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: rest + space.sm }}>
          <View style={{ width: '100%', maxWidth: CONTENT_MAX - GUTTER * 2, flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, backgroundColor: c.surface, borderRadius: 27, borderWidth: 1, borderColor: c.hairline, padding: 5 }}>
            <TextInput
              accessibilityLabel="Sua pergunta"
              value={text}
              onChangeText={setText}
              onSubmitEditing={() => ask(text)}
              placeholder="Pergunte sobre seu dinheiro"
              placeholderTextColor={c.textTertiary}
              selectionColor={c.accent}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              returnKeyType="send"
              submitBehavior="submit"
              maxLength={240}
              maxFontSizeMultiplier={1.5}
              style={{ flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: space.lg, paddingVertical: 11, fontFamily: font.medium, fontSize: 16, color: c.text, ...({ outlineStyle: 'none' } as object) }}
            />
            <Press accessibilityLabel="Enviar" disabled={!text.trim() || waiting} feedback="light" onPress={() => ask(text)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: text.trim() ? c.ink : c.fill }}>
              <Icon name="arrow-up" size={21} color={text.trim() ? c.onInk : c.textTertiary} strokeWidth={2.2} />
            </Press>
          </View>
        </View>
      </Animated.View>
    </>
  );
}

function Answer({ a }: { a: AssistantAnswer }) {
  const { c } = useTheme();
  const { mask, money, say } = useMoney();
  const max = Math.max(1, ...(a.series ?? []).map((s) => Math.abs(s.value)));
  return (
    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch', backgroundColor: c.surface, borderRadius: radius.xl, borderBottomLeftRadius: 7, padding: space.lg, gap: space.lg }}>
      <Txt variant="body">{mask(a.text)}</Txt>
      {a.facts?.length ? (
        <View style={{ backgroundColor: c.fill, borderRadius: radius.md, paddingHorizontal: space.lg, paddingVertical: space.sm }}>
          {a.facts.map((f) => (
            <View key={f.label} accessible accessibilityLabel={`${f.label}: ${mask(f.value)}`} style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', columnGap: space.md, paddingVertical: 7 }}>
              <Txt variant="sub" tone="secondary" style={{ flexShrink: 1 }}>{f.label}</Txt>
              <Txt variant="sub" tabular style={{ fontFamily: font.semibold }}>{mask(f.value)}</Txt>
            </View>
          ))}
        </View>
      ) : null}
      {a.series?.length ? (
        <View style={{ gap: 9 }}>
          {a.series.map((s, i) => (
            <View key={`${s.label}${i}`} accessible accessibilityLabel={`${s.label}: ${say(s.value)}`} style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: space.md }}>
                <Txt variant="caption" tone="secondary" style={{ flexShrink: 1 }}>{s.label}</Txt>
                <Txt variant="caption" tabular>{money(s.value)}</Txt>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: c.fill }}><View style={{ height: 6, borderRadius: 3, width: `${Math.max(1.5, (Math.abs(s.value) / max) * 100)}%`, backgroundColor: s.value < 0 ? c.negative : c.accent }} /></View>
            </View>
          ))}
        </View>
      ) : null}
      {a.href ? <View style={{ alignItems: 'flex-end' }}><MoreLink label="Ver detalhes" onPress={() => router.push(a.href as Href)} /></View> : null}
    </View>
  );
}
