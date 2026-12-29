import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { AccessibilityInfo, BackHandler, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { router, usePathname, type Href } from 'expo-router';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useFinance } from '@/core';

import { Button } from '../components/Button';
import { Glass } from '../components/Glass';
import { toast } from '../components/Feedback';
import { Icon } from '../components/Icon';
import { Press } from '../components/Press';
import { Rich } from '../components/Rich';
import { Txt } from '../components/Txt';
import { haptic } from '../haptics';
import { TABS } from '../navigation';
import { font, motion, radius, space, useLayout, useTheme } from '../theme';
import { pathOf, type Pose, type Step } from './chapters';
import { ART, Mascot } from './Mascot';
import { gapFor, MARGIN, PAD, place, type Placement, type Rect } from './place';
import { findSpot, measure, type Node } from './Spot';
import { atStart, moveTour, nextChapter, startTour, stopTour, useTour, type Run } from './store';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const web = Platform.OS === 'web';
const wait = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });
const plain = (s: string) => s.replaceAll('**', '');
const isTab = (path: string) => TABS.some((t) => t.href === path);
/** Celular pequeno ou navegador com a barra aberta: o balão encolhe para sobrar tela. */
const short = (h: number) => h < 740;
const band = (h: number) => (short(h) ? 92 : 112);

function go(to: string, now: string) {
  if (to === now) return false;
  if (isTab(to)) {
    if (isTab(now)) router.navigate(to as Href);
    else router.dismissTo(to as Href);
  } else if (isTab(now)) router.push(to as Href);
  else router.replace(to as Href);
  return true;
}

/** Oferece o tutorial na primeira vez e o mantém por cima do app enquanto ele anda pelas telas. */
export function TourHost() {
  const run = useTour((s) => s.run);
  const fresh = useFinance((s) => s.settings.tutorial === undefined);
  const path = usePathname();
  useEffect(() => {
    if (!fresh || run || path !== '/') return;
    const t = setTimeout(() => startTour('inicio'), 700);
    return () => clearTimeout(t);
  }, [fresh, run, path]);
  // Apagar os dados tira esta tela do ar no meio do passeio.
  useEffect(() => () => useTour.setState({ run: null }), []);
  return run ? <Overlay run={run} path={path} /> : null;
}

/** Enquanto o castor fala, o app por trás fica fora do alcance do leitor de tela e do teclado. */
export function TourShield({ children }: { children: ReactNode }) {
  const ref = useRef<Node>(null);
  const on = useTour((s) => !!s.run);
  const play = useTour((s) => !!s.run?.steps[s.run.index]?.play);
  useEffect(() => {
    if (web && ref.current) (ref.current as unknown as HTMLElement).inert = on && !play;
  }, [on, play]);
  return <View ref={ref} style={{ flex: 1 }} aria-hidden={on && !play} importantForAccessibility={on && !play ? 'no-hide-descendants' : 'auto'} accessibilityElementsHidden={on && !play}>{children}</View>;
}

interface Shown { run: Run; step: Step | null; pose: Pose }
const viewOf = (run: Run): Shown => {
  const step = run.steps[run.index] ?? null;
  return { run, step, pose: step?.pose ?? 'risada' };
};

function Overlay({ run, path }: { run: Run; path: string }) {
  const { c, isDark, reduceMotion } = useTheme();
  const window = useLayout();
  const insets = useSafeAreaInsets();
  const [size, setSize] = useState({ w: window.width, h: window.height });
  /** O balão só troca de assunto depois de sumir; por isso fica um instante atrás de `run`. */
  const [view, setView] = useState<Shown>(() => viewOf(run));
  const [at, setAt] = useState<Placement | null>(null);
  const [ready, setReady] = useState(false);
  const root = useRef<Node>(null);
  const bubble = useRef<Node>(null);
  const now = useRef(path);
  const settled = useRef<string | null>(null);

  const hx = useSharedValue(size.w / 2);
  const hy = useSharedValue(size.h / 2);
  const hw = useSharedValue(0);
  const hh = useSharedValue(0);
  const hr = useSharedValue(28);
  const dim = useSharedValue(0);
  const show = useSharedValue(0);
  const peek = useSharedValue(0);
  const pulse = useSharedValue(1);

  const width = Math.min(size.w - MARGIN * 2, window.wide ? 400 : 440);

  useEffect(() => {
    dim.set(withTiming(1, { duration: 260 }));
  }, [dim]);

  useEffect(() => {
    now.current = path;
    // A pessoa saiu da tela por conta própria (voltar do navegador): o passeio acaba ali.
    if (settled.current && settled.current !== path) stopTour();
  }, [path]);

  useEffect(() => {
    let on = true;
    let follow: ReturnType<typeof setInterval> | undefined;
    const next = viewOf(run);
    const { step } = next;
    const art = ART[next.pose];
    const scale = scaleOf(next, size.w, size.h);
    const pop = art.ledge ? (art.h - art.drop) * scale : Math.max(0, art.h * scale - band(size.h)) + 2;
    const area = { w: size.w, h: size.h, top: insets.top + MARGIN, bottom: size.h - Math.max(insets.bottom, MARGIN), head: 4 };

    const apply = (p: Placement, r: number, glide: boolean) => {
      const to = p.hole ?? { x: hx.get() + hw.get() / 2, y: hy.get() + hh.get() / 2, w: 0, h: 0 };
      const move = (v: number) => (glide && !reduceMotion ? withTiming(v, { duration: 320 }) : v);
      hx.set(move(to.x)); hy.set(move(to.y)); hw.set(move(to.w)); hh.set(move(to.h)); hr.set(move(r));
      setAt(p);
    };
    const until = async (test: () => boolean, ms: number) => {
      for (let t = 0; on && t < ms && !test(); t += 40) await wait(40);
      return on && test();
    };
    /** Posição dentro do tutorial, já parada. */
    const locate = async (node: RefObject<Node | null>) => {
      let last: Rect | null = null;
      for (let i = 0; on && i < 24; i++) {
        const [r, o] = await Promise.all([measure(node), measure(root)]);
        const rect = r && { ...r, x: r.x - (o?.x ?? 0), y: r.y - (o?.y ?? 0) };
        if (rect && last && Math.abs(rect.y - last.y) < 1 && Math.abs(rect.h - last.h) < 1 && Math.abs(rect.x - last.x) < 1) return rect;
        last = rect;
        await wait(70);
      }
      return last;
    };

    (async () => {
      settled.current = null;
      setReady(false);
      show.set(withTiming(0, { duration: 110 }));
      await wait(120);
      if (!on) return;
      setView(next);
      const to = step ? pathOf(step, useFinance.getState()) : now.current;
      const moved = go(to, now.current);
      if (moved) {
        await until(() => now.current === to, 2500);
        // A transição nativa termina antes de o balão falar da tela nova.
        await wait(web ? 60 : 380);
      }
      const id = step?.target;
      if (id) await until(() => !!findSpot(id), moved ? 1200 : 400);
      const spot = id ? findSpot(id) : null;
      if (!on) return;
      const height = (await measure(bubble))?.h ?? 320;
      const box = { w: width, h: height };
      const mascot = (art.w - art.side) * scale;
      const lay = (r: Rect | null) => place(r, box, area, pop, mascot);

      area.h = Math.min(size.h, spot?.scroller?.height() || size.h);
      let rect = spot && (await locate(spot.node));
      if (!on) return;
      let p = lay(rect);
      if (rect && spot?.scroller && !p.fits) {
        // Fora das abas, o alto da tela tem o botão de voltar.
        const first = area.top + (isTab(to) ? 0 : 52);
        area.head = isTab(to) ? insets.top + 4 : first - PAD;
        const last = area.bottom - height - gapFor(pop) - PAD;
        spot.scroller.by(step?.end && rect.h > last - first ? rect.y + rect.h - last : rect.y - first, !reduceMotion);
        await wait(reduceMotion ? 60 : 160);
        rect = await locate(spot.node);
        if (!on) return;
        p = lay(rect);
      }
      apply(p, spot?.radius ?? 28, true);
      settled.current = now.current;
      setReady(true);
      show.set(reduceMotion ? withTiming(1, { duration: 140 }) : withDelay(90, withSpring(1, motion.gentle)));
      peek.set(0);
      peek.set(reduceMotion ? 1 : withDelay(180, withSpring(1, { damping: 13, stiffness: 170, mass: 0.8 })));
      pulse.set(step?.play && !reduceMotion ? withRepeat(withSequence(withTiming(0.25, { duration: 700 }), withTiming(1, { duration: 700 })), -1) : 1);
      const text = step ? [step.title, step.body, step.play, step.tip] : [run.chapter.done.title, run.chapter.done.body];
      if (!web) AccessibilityInfo.announceForAccessibility(named(plain(text.filter(Boolean).join(' ')), useFinance.getState().profile.name));

      // Gráfico que carrega, texto que muda de tamanho, dedo que rola: a luz acompanha.
      if (spot) {
        follow = setInterval(async () => {
          const [r, o] = await Promise.all([measure(spot.node), measure(root)]);
          if (!on || !r || !rect) return;
          const seen = { ...r, x: r.x - (o?.x ?? 0), y: r.y - (o?.y ?? 0) };
          if (Math.abs(seen.y - rect.y) + Math.abs(seen.h - rect.h) + Math.abs(seen.x - rect.x) + Math.abs(seen.w - rect.w) < 2) return;
          rect = seen;
          apply(lay(seen), spot.radius, false);
        }, 250);
      }
    })();
    return () => {
      on = false;
      clearInterval(follow);
    };
  }, [run, size, width, insets.top, insets.bottom, reduceMotion, hx, hy, hw, hh, hr, show, peek, pulse]);

  const close = () => {
    stopTour();
    toast('O tutorial continua em Mais');
  };

  useEffect(() => {
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      const { run: open } = useTour.getState();
      if (open && !atStart(open)) moveTour(-1);
      else close();
      return true;
    });
    if (!web) return () => back.remove();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') moveTour(1);
      else if (e.key === 'ArrowLeft') moveTour(-1);
    };
    document.addEventListener('keydown', key);
    return () => { back.remove(); document.removeEventListener('keydown', key); };
  }, [path]);

  const { w: W, h: H } = size;
  const shade = useAnimatedProps(() => {
    const x = hx.get(), y = hy.get(), w = hw.get(), h = hh.get();
    const r = Math.min(hr.get(), w / 2, h / 2);
    const hole = w < 1 || h < 1 ? '' : `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
    return { d: `M0 0H${W}V${H}H0Z${hole}` };
  });
  const shadeIn = useAnimatedStyle(() => ({ opacity: dim.get() }));
  const ring = useAnimatedStyle(() => ({
    left: hx.get(), top: hy.get(), width: hw.get(), height: hh.get(), borderRadius: Math.min(hr.get(), hw.get() / 2, hh.get() / 2),
    opacity: hw.get() < 1 ? 0 : pulse.get(),
  }));
  const enter = useAnimatedStyle(() => ({ transform: [{ translateY: reduceMotion ? 0 : (1 - show.get()) * 14 }] }));
  const fade = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get()) }));

  const hole = at?.hole ?? null;
  const open = !!view.step?.play && ready && !!hole;
  return (
    <View
      ref={root}
      pointerEvents="box-none"
      accessibilityViewIsModal={!open}
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (Math.abs(w - size.w) > 1 || Math.abs(h - size.h) > 1) setSize({ w, h });
      }}
      style={[StyleSheet.absoluteFill, { zIndex: 10 }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, shadeIn]}>
        <Svg width="100%" height="100%">
          <AnimatedPath animatedProps={shade} fill={isDark ? 'rgba(4,3,12,0.62)' : 'rgba(18,12,44,0.50)'} fillRule="evenodd" />
        </Svg>
        <Animated.View style={[{ position: 'absolute', borderWidth: view.step?.play ? 3 : 2, borderColor: view.step?.play ? '#D2ABFF' : 'rgba(255,255,255,0.95)', boxShadow: '0px 0px 18px 1px rgba(214,178,255,0.85), 0px 0px 64px 6px rgba(140,104,255,0.60)' }, ring]} />
      </Animated.View>
      {open && hole ? (
        <>
          <Guard style={{ left: 0, right: 0, top: 0, height: Math.max(0, hole.y) }} />
          <Guard style={{ left: 0, right: 0, top: hole.y + hole.h, bottom: 0 }} />
          <Guard style={{ left: 0, width: hole.x, top: hole.y, height: hole.h }} />
          <Guard style={{ left: hole.x + hole.w, right: 0, top: hole.y, height: hole.h }} />
        </>
      ) : <Guard style={StyleSheet.absoluteFill} />}
      <Animated.View pointerEvents={ready ? 'auto' : 'none'} style={[{ position: 'absolute', width, left: at?.x ?? MARGIN, top: at?.y ?? 0 }, enter]}>
        <Glass shape={shapeOf(view.pose)} show={show} />
        <Animated.View style={fade}>
          {at?.tail ? <Tail tail={at.tail} color={at.tail.side === 'top' ? c.glassTail : c.glass} /> : null}
          <View ref={bubble} collapsable={false}>
            <Bubble view={view} scale={scaleOf(view, W, H)} peek={peek} maxHeight={H - insets.top - insets.bottom - MARGIN * 2 - 40} onClose={close} />
          </View>
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const named = (text: string, name: string) => text.replaceAll('{nome}', name.trim().split(/\s+/)[0] || 'tudo bem');

/** Grande na abertura e no fim do capítulo; menor quando divide a tela com o que está explicando. */
function scaleOf({ step, pose }: Shown, width: number, height: number) {
  const small = short(height) ? 0.82 : width < 375 ? 0.88 : 1;
  if (!ART[pose].ledge) return 0.305 * small;
  return (step?.target ? 0.3 : 0.46) * small;
}

/** Fundo quase invisível de propósito: no Android, uma área sem cor deixaria o gesto passar para a tela de trás. */
const Guard = ({ style }: { style: object }) => <View onStartShouldSetResponder={() => true} style={[{ position: 'absolute', backgroundColor: 'rgba(0,0,0,0.004)' }, style]} />;

/** Fica toda do lado de fora: sobre o vidro, a metade escondida apareceria. */
function Tail({ tail, color }: { tail: NonNullable<Placement['tail']>; color: string }) {
  const w = 28, h = 12;
  const pos = {
    top: { top: -h, left: tail.at - w / 2, turn: '0deg' },
    bottom: { bottom: -h, left: tail.at - w / 2, turn: '180deg' },
    left: { left: -(w + h) / 2, top: tail.at - h / 2, turn: '-90deg' },
    right: { right: -(w + h) / 2, top: tail.at - h / 2, turn: '90deg' },
  }[tail.side];
  const { turn, ...at } = pos;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: w, height: h, transform: [{ rotate: turn }], ...at }}>
      <Svg width={w} height={h}><Path d="M0 12C8 12 10 1 14 1S20 12 28 12Z" fill={color} /></Svg>
    </View>
  );
}

/** O corte reto do desenho continua no lado do balão; um canto muito redondo o deixaria solto. */
const shapeOf = (pose: Pose) => ({ borderRadius: radius.card, borderTopRightRadius: ART[pose].ledge ? radius.card : 12, borderCurve: 'continuous' as const });

function Bubble({ view, scale, peek, maxHeight, onClose }: { view: Shown; scale: number; peek: { get: () => number }; maxHeight: number; onClose: () => void }) {
  const { c } = useTheme();
  const { height } = useLayout();
  const tight = short(height);
  const tap = tight ? 44 : 48;
  const { run, step, pose } = view;
  const name = useFinance((s) => s.profile.name);
  const art = ART[pose];
  const total = run.steps.length;
  const after = step ? undefined : nextChapter(run.chapter.id);
  const text = step ?? run.chapter.done;
  const mascotW = (art.w - art.side) * scale;
  const shape = shapeOf(pose);
  const rise = useAnimatedStyle(() => {
    const p = peek.get();
    return art.ledge
      ? { opacity: Math.min(1, p * 2), transform: [{ translateY: (1 - p) * 46 }] }
      : { opacity: Math.min(1, p * 2), transform: [{ translateX: (1 - p) * 40 }, { rotate: `${(1 - p) * 5}deg` }] };
  });
  const parts = useMemo(() => Array.from({ length: total }, (_, i) => i), [total]);
  return (
    <View accessibilityLiveRegion="polite" style={{ maxHeight }}>
      {/* Em pé na borda do balão, o castor surge por trás dela. */}
      {art.ledge ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', zIndex: 2, bottom: '100%', marginBottom: -art.drop * scale, ...(step?.target ? { right: 18 } : { left: 0, right: 0, alignItems: 'center' }) }, rise]}>
          <Mascot pose={pose} scale={scale} />
        </Animated.View>
      ) : null}
      <View style={{ minHeight: art.ledge ? 0 : band(height), paddingLeft: space.lg, paddingRight: art.ledge ? space.lg : mascotW + 4, paddingTop: art.ledge ? art.drop * scale + space.md : space.md, paddingBottom: space.md, gap: 6 }}>
        <LinearGradient pointerEvents="none" colors={c.glassBand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[StyleSheet.absoluteFill, shape, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0 }]} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Press accessibilityLabel="Fechar tutorial" hitSlop={8} to={0.9} onPress={onClose} style={{ width: 32, height: 32, borderRadius: 16, marginLeft: -4, alignItems: 'center', justifyContent: 'center', backgroundColor: c.glassFill }}>
            <Icon name="x" size={18} color={c.text} strokeWidth={2.2} />
          </Press>
          <Txt variant="caption" tone="accent" numberOfLines={1} maxFontSizeMultiplier={1.2} accessibilityLabel={step ? `Explicação ${run.index + 1} de ${total}` : 'Capítulo concluído'} style={{ flex: 1, fontFamily: font.bold }}>
            {step ? `${run.index + 1} de ${total}` : 'Capítulo concluído'}
          </Txt>
        </View>
        <Txt variant="title2" accessibilityRole="header" maxFontSizeMultiplier={1.3}>{named(text.title, name)}</Txt>
        {art.ledge ? null : (
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -art.side * scale, bottom: 0, transformOrigin: 'bottom right' }, rise]}>
            <Mascot pose={pose} scale={scale} />
          </Animated.View>
        )}
      </View>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={{ paddingHorizontal: space.lg, paddingVertical: space.md, gap: tight ? 10 : space.md }}>
        <Txt variant="callout"><Rich text={named(text.body, name)} /></Txt>
        {step?.play ? <Hint icon="pointer" label="Experimente" text={step.play} strong /> : null}
        {step?.tip ? <Hint icon="lightbulb" label="Dica" text={step.tip} /> : null}
      </ScrollView>
      <View style={{ paddingHorizontal: space.lg, paddingBottom: tight ? space.md : space.lg, gap: tight ? 10 : space.md }}>
        {step ? (
          <View aria-hidden importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 4 }}>
            {parts.map((i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= run.index ? c.accent : c.glassTrack }} />)}
          </View>
        ) : null}
        {after ? <Button label={`Próximo: ${after.title}`} style={{ minHeight: tap, paddingHorizontal: space.lg }} onPress={() => { haptic.light(); startTour(after.id); }} /> : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button label="Voltar" kind="secondary" disabled={atStart(run)} style={{ backgroundColor: c.glassFill, flex: 1, minHeight: tap, paddingHorizontal: space.md }} onPress={() => { haptic.select(); moveTour(-1); }} />
          {step ? (
            <Button label={atStart(run) ? 'Vamos lá' : 'Avançar'} style={{ flex: 1.5, minHeight: tap, paddingHorizontal: space.md }} onPress={() => { haptic.select(); if (run.index === total - 1) haptic.success(); moveTour(1); }} />
          ) : (
            <Button label={after ? 'Parar por aqui' : 'Concluir'} kind={after ? 'secondary' : 'primary'} style={{ ...(after ? { backgroundColor: c.glassFill } : null), flex: 1.5, minHeight: tap, paddingHorizontal: space.md }} onPress={() => { stopTour(); if (!after) go('/', '/tutorial'); }} />
          )}
        </View>
      </View>
    </View>
  );
}

function Hint({ icon, label, text, strong }: { icon: 'lightbulb' | 'pointer'; label: string; text: string; strong?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10, padding: space.md, borderRadius: radius.md, backgroundColor: strong ? c.glassBand[0] : c.glassFill }}>
      <View style={{ marginTop: 1 }}><Icon name={icon} size={18} color={strong ? c.accent : c.warning} strokeWidth={2} /></View>
      <Txt variant="sub" style={{ flex: 1 }}><Txt variant="sub" tone={strong ? 'accent' : 'primary'} style={{ fontFamily: font.bold }}>{label}: </Txt><Rich text={text} variant="sub" /></Txt>
    </View>
  );
}
