import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Platform, ScrollView, TextInput, View } from 'react-native';
import { router, Stack, type Href } from 'expo-router';
import Animated, { FadeInDown, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { askPatrick, ASSISTANT_SUGGESTIONS, similarQuestions, useFinance, useToday, wakePatrick, type AssistantAnswer } from '@/core';
import { DemoNotice } from '@/ui/components/Bits';
import { MoreLink } from '@/ui/components/Card';
import { errorMessage } from '@/ui/components/Feedback';
import { Glow } from '@/ui/components/Glow';
import { Icon } from '@/ui/components/Icon';
import { STACK_HEADER } from '@/ui/components/Screen';
import { Press } from '@/ui/components/Press';
import { Rich } from '@/ui/components/Rich';
import { Txt } from '@/ui/components/Txt';
import { useOpenSpace } from '@/ui/domain/Spaces';
import { useKeyboardHeight } from '@/ui/keyboard';
import { useMoney } from '@/ui/money';
import { PatrickMenu } from '@/ui/plan/PlanCard';
import { CONTENT_MAX, font, GUTTER, radius, space, useLayout, useTheme } from '@/ui/theme';
import { ART, Mascot } from '@/ui/tour/Mascot';
import { PatrickSays, Thinking } from '@/ui/tour/Patrick';
import { Spot } from '@/ui/tour/Spot';

interface Turn { id: number; question: string; answer: AssistantAnswer | null; error?: string }

/** Tempo mínimo da resposta: na hora exata do toque, ela parece já estar ali e a pergunta some da vista. */
const PAUSE = 450;

export default function Assistente() {
  const { c, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const wave = useLayout().width < 360 ? 0.25 : 0.32;
  const today = useToday();
  const shared = useOpenSpace();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [text, setText] = useState('');
  /** O servidor da pessoa tem IA: dá para conversar, e não só perguntar. */
  const [ai, setAi] = useState(false);
  useEffect(() => {
    let here = true;
    void wakePatrick().then((on) => { if (here) setAi(on); });
    return () => { here = false; };
  }, []);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const seq = useRef(0);
  const seen = useRef(0);
  const at = useRef(0);
  const keyboard = useKeyboardHeight();
  const rest = Math.max(insets.bottom, space.lg) - space.sm;
  const lift = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, keyboard.get() - rest) }));
  const waiting = turns.some((t) => !t.answer && !t.error);

  const ask = async (q: string, tapped = false) => {
    const question = q.trim();
    if (!question || waiting) return;
    const id = ++seq.current;
    setText('');
    // Libera a tela para a resposta.
    if (Platform.OS !== 'web') Keyboard.dismiss();
    setTurns((t) => [...t, { id, question, answer: null }]);
    let patch: Partial<Turn>;
    try {
      const [answer] = await Promise.all([askPatrick(question, useFinance.getState(), today, turns.map((t) => ({ question: t.question, answer: t.answer?.text, ai: t.answer?.ai })), tapped), new Promise((ok) => setTimeout(ok, reduceMotion ? 0 : PAUSE))]);
      patch = { answer };
    } catch (e) {
      patch = { error: errorMessage(e) };
    }
    setTurns((t) => t.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };

  // Digitando, as sugestões viram as perguntas mais parecidas com o que já foi escrito.
  const typed = text.trim().length > 2 ? similarQuestions(text, 4) : [];
  const chips = typed.length ? typed : turns.length ? ASSISTANT_SUGGESTIONS.filter((s) => !turns.some((t) => t.question === s)).slice(0, 6) : [];

  return (
    <>
      <Stack.Screen options={{ title: 'Patrick', headerTransparent: false, headerStyle: { backgroundColor: c.bg } }} />
      <Animated.View style={[{ flex: 1, backgroundColor: c.bg }, lift]}>
        {Platform.OS === 'ios' ? null : <Glow top={-STACK_HEADER - insets.top} />}
        <ScrollView
          ref={scroll}
          onContentSizeChange={(_, h) => {
            // A última pergunta sobe para o topo: resposta comprida se lê do começo.
            if (turns.length) scroll.current?.scrollTo({ y: Math.max(0, Math.min(at.current - space.md, h - seen.current)), animated: !reduceMotion });
          }}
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
              <View style={{ flexGrow: 1, justifyContent: 'center', paddingVertical: space.lg }}>
                {/* Ele se apoia na borda do primeiro cartão. */}
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, zIndex: 1 }}>
                  <View style={{ flex: 1, gap: space.sm, paddingBottom: space.xl }}>
                    <Txt variant="largeTitle" accessibilityRole="header">Oi, eu sou o Patrick</Txt>
                    <Txt variant="callout" tone="secondary">{ai ? 'Converse comigo sobre seus números, seus planos ou o app. Escreva do seu jeito.' : 'Pergunte sobre seus números, o app ou como economizar e investir.'}</Txt>
                  </View>
                  <View pointerEvents="none" style={{ marginBottom: -ART.aceno.drop * wave }}><Mascot pose="aceno" scale={wave} /></View>
                </View>
                <PatrickMenu />
                <Txt variant="sub" tone="secondary" style={{ paddingLeft: space.lg, marginTop: space.xl, marginBottom: space.sm }}>Ou me pergunte</Txt>
                <Spot id="assistente.sugestoes" style={{ gap: space.sm }}>
                  {ASSISTANT_SUGGESTIONS.slice(0, 6).map((s) => (
                    <Press key={s} accessibilityLabel={s} onPress={() => ask(s, true)} to={0.985} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, backgroundColor: c.surface, borderRadius: radius.lg, paddingHorizontal: space.lg, paddingVertical: 14, minHeight: 50 }}>
                      <Txt variant="callout" style={{ flex: 1 }}>{s}</Txt>
                      <Icon name="arrow-up-right" size={17} color={c.textTertiary} />
                    </Press>
                  ))}
                </Spot>
              </View>
            ) : turns.map((t, i) => (
              <View key={t.id} onLayout={(e) => { if (i === turns.length - 1) at.current = e.nativeEvent.layout.y; }} style={{ gap: space.md }}>
                <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(220)} style={{ alignSelf: 'flex-end', maxWidth: '86%', backgroundColor: c.ink, borderRadius: radius.xl, borderBottomRightRadius: 7, paddingHorizontal: space.lg, paddingVertical: 11 }}>
                  <Txt variant="callout" tone="onInk">{t.question}</Txt>
                </Animated.View>
                <View style={{ gap: space.sm }}>
                  <PatrickSays face={t.error || t.answer?.unsure ? 'surpresa' : 'feliz'} />
                  {t.answer ? (
                    <Animated.View entering={reduceMotion ? undefined : FadeInDown.duration(280)}><Answer a={t.answer} onAsk={(q) => ask(q, true)} /></Animated.View>
                  ) : t.error ? (
                    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'flex-start', backgroundColor: c.surface, borderRadius: radius.xl, borderTopLeftRadius: 7, paddingHorizontal: space.lg, paddingVertical: 11 }}><Txt variant="callout" tone="negative">{t.error}</Txt></View>
                  ) : <Thinking />}
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
        {chips.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{ flexGrow: 0, flexShrink: 0 }} contentContainerStyle={{ paddingHorizontal: GUTTER, gap: space.sm, paddingVertical: space.sm }}>
            {typed.length ? null : ([['Meu plano', '/plano'], ['Tutorial', '/tutorial']] as const).filter(([, to]) => to !== '/plano' || !shared).map(([label, to]) => (
              <Press key={to} accessibilityRole="link" accessibilityLabel={label} onPress={() => router.push(to)} style={{ backgroundColor: c.accentSoft, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' }}><Txt variant="sub" tone="accent" maxFontSizeMultiplier={1.3} style={{ fontFamily: font.semibold }}>{label}</Txt></Press>
            ))}
            {chips.map((s) => (
              <Press key={s} accessibilityLabel={s} onPress={() => ask(s, true)} style={{ backgroundColor: c.surface, borderRadius: radius.pill, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' }}><Txt variant="sub" tone="secondary" maxFontSizeMultiplier={1.3}>{s}</Txt></Press>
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
              placeholder="Pergunte ao Patrick"
              placeholderTextColor={c.textTertiary}
              selectionColor={c.accent}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              returnKeyType="send"
              submitBehavior="submit"
              maxLength={400}
              maxFontSizeMultiplier={1.5}
              style={{ flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: space.lg, paddingVertical: 11, fontFamily: font.medium, fontSize: 16, color: c.text, ...({ outlineStyle: 'none' } as object) }}
            />
            <Press accessibilityLabel="Enviar" disabled={!text.trim() || waiting} feedback="light" onPress={() => ask(text)} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: text.trim() ? c.ink : c.fill }}>
              <Icon name="arrow-up" size={21} color={text.trim() ? c.onInk : c.textTertiary} />
            </Press>
          </View>
        </View>
      </Animated.View>
    </>
  );
}

function Answer({ a, onAsk }: { a: AssistantAnswer; onAsk: (q: string) => void }) {
  const { c } = useTheme();
  const { mask, money, say, tint } = useMoney();
  const max = Math.max(1, ...(a.series ?? []).map((s) => Math.abs(s.value)));
  return (
    <View accessibilityLiveRegion="polite" style={{ alignSelf: 'stretch', backgroundColor: c.surface, borderRadius: radius.xl, borderTopLeftRadius: 7, padding: space.lg, gap: space.lg }}>
      <Txt variant="body"><Rich variant="body" text={a.general ? a.text : mask(a.text)} /></Txt>
      {a.steps?.length ? (
        <View style={{ gap: space.md }}>
          {a.steps.map((s, i) => (
            <View key={s} accessible style={{ flexDirection: 'row', gap: space.md, alignItems: 'flex-start' }}>
              <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}><Txt variant="caption" tone="accent" maxFontSizeMultiplier={1.2} style={{ fontFamily: font.bold }}>{i + 1}</Txt></View>
              <Txt variant="callout" style={{ flex: 1, paddingTop: 1 }}><Rich text={s} /></Txt>
            </View>
          ))}
        </View>
      ) : null}
      {a.own ? (
        <View style={{ backgroundColor: c.accentSoft, borderRadius: radius.md, padding: space.md + 2, gap: 3 }}>
          <Txt variant="caption" tone="accent" style={{ fontFamily: font.semibold }}>No seu caso</Txt>
          <Txt variant="callout"><Rich text={mask(a.own)} /></Txt>
        </View>
      ) : null}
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
                <Txt variant="caption" color={s.value < 0 ? tint('resultado', s.value) : undefined} tabular>{money(s.value)}</Txt>
              </View>
              <View style={{ height: 6, borderRadius: 3, backgroundColor: c.fill }}><View style={{ height: 6, borderRadius: 3, width: `${Math.max(1.5, (Math.abs(s.value) / max) * 100)}%`, backgroundColor: s.value < 0 ? c.negative : c.accent }} /></View>
            </View>
          ))}
        </View>
      ) : null}
      {a.note ? <Txt variant="caption" tone="secondary">{a.note}</Txt> : null}
      {a.href ? <View style={{ alignItems: 'flex-end' }}><MoreLink label="Ver detalhes" onPress={() => router.push(a.href as Href)} /></View> : null}
      {a.suggestions?.length ? (
        <View style={{ gap: space.xs, borderTopWidth: a.unsure ? 0 : 1, borderTopColor: c.hairline, paddingTop: a.unsure ? 0 : space.md }}>
          {a.unsure ? null : <Txt variant="caption" tone="secondary">Pergunte também</Txt>}
          {a.suggestions.map((s) => (
            <Press key={s} accessibilityLabel={s} onPress={() => onAsk(s)} to={0.985} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, ...(a.unsure ? { backgroundColor: c.fill, borderRadius: radius.md, paddingHorizontal: space.md + 2, paddingVertical: space.sm, marginBottom: space.xs } : {}) }}>
              <Txt variant="callout" tone="accent" style={{ flex: 1 }}>{s}</Txt>
              <Icon name="arrow-up-right" size={16} color={c.textTertiary} />
            </Press>
          ))}
        </View>
      ) : null}
    </View>
  );
}
