import { useState, type ReactNode } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, RefreshControl, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { router, Stack, useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import Animated, { interpolate, runOnJS, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CONTENT_MAX, GUTTER, elevation, radius, space, useLayout, useTheme } from '../theme';
import { restOf, ScrollHost, useScroller } from '../tour/Spot';
import { focusField, KeyboardForm, useFieldNav, useKeyboardHeight } from '../keyboard';
import { SpaceSwitch, SpaceTag, useViewOnly } from '../domain/Spaces';
import { DemoNotice, EmptyState, InlineError } from './Bits';
import { Button, IconButton } from './Button';
import { errorMessage } from './Feedback';
import { Glow } from './Glow';
import { Icon, type IconName } from './Icon';
import { Press } from './Press';
import { Txt } from './Txt';

const isIOS = Platform.OS === 'ios';
/** A partir do iOS 26 o próprio sistema suaviza o conteúdo sob a barra de status. */
const EDGE_EFFECT = isIOS && Number.parseInt(String(Platform.Version), 10) >= 26;

export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Altura do cabeçalho; fora do iOS o brilho é fixo e atravessa cabeçalho e conteúdo sem emenda. */
export const STACK_HEADER = 60;

/** Cabeçalho fixo, só para a conversa do assistente no Android e na web. */
export function StackHeader({ title, right, canGoBack = true }: { title: string; right?: ReactNode; canGoBack?: boolean }) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: c.bg, paddingTop: insets.top + space.sm, paddingBottom: space.sm, alignItems: 'center', zIndex: 2, overflow: 'hidden' }}>
      <Glow top={0} />
      <View style={{ width: '100%', maxWidth: CONTENT_MAX, paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44 }}>
        {canGoBack ? <IconButton icon="chevron-left" label="Voltar" onPress={goBack} /> : null}
        <Txt variant="title2" accessibilityRole="header" numberOfLines={2} style={{ flex: 1 }}>{title}</Txt>
        {right}
      </View>
    </View>
  );
}

interface ScreenProps {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  glow?: boolean;
  maxWidth?: number;
  onRefresh?: () => Promise<void>;
  /** Falso quando a tela não mostra dados da pessoa ou já traz o próprio aviso. */
  demoNotice?: boolean;
}

/** Fora do iOS o título rola junto com o conteúdo; só o botão de voltar continua à mão. */
function BackButton({ maxWidth }: { maxWidth: number }) {
  const { c, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + space.sm, left: 0, right: 0, zIndex: 2, alignItems: 'center' }}>
      <View pointerEvents="box-none" style={{ width: '100%', maxWidth, paddingHorizontal: GUTTER, alignItems: 'flex-start' }}>
        <View style={[{ borderRadius: radius.md + 1, borderWidth: isDark ? 1 : 0, borderColor: c.hairline }, elevation(c, isDark, 2)]}><IconButton icon="chevron-left" label="Voltar" onPress={goBack} /></View>
      </View>
    </View>
  );
}

/** Tela empilhada: título grande nativo no iOS, conteúdo centrado em telas largas. */
export function Screen({ title, right, children, footer, glow = true, maxWidth = CONTENT_MAX, onRefresh, demoNotice = true }: ScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const y = useSharedValue(0);
  const { bind, scroller } = useScroller(y, restOf(insets.top));
  const onScroll = useAnimatedScrollHandler((e) => { y.set(e.contentOffset.y); });
  return (
    <>
      <Stack.Screen options={{ title, headerRight: right ? () => right : undefined }} />
      <KeyboardAvoidingView behavior="padding" enabled={!isIOS} style={{ flex: 1, backgroundColor: c.bg }}>
        {glow && !isIOS ? <Glow top={0} /> : null}
        {isIOS ? null : <BackButton maxWidth={maxWidth} />}
        <Animated.ScrollView
          {...bind}
          onScroll={onScroll}
          scrollEventThrottle={16}
          scrollToOverflowEnabled
          contentInsetAdjustmentBehavior="automatic"
          automaticallyAdjustKeyboardInsets
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} tintColor={c.textSecondary} onRefresh={() => { setRefreshing(true); onRefresh().finally(() => setRefreshing(false)); }} /> : undefined}
          contentContainerStyle={{ paddingBottom: footer ? space.xxl : insets.bottom + space.xxxl, alignItems: 'center' }}>
          {glow && isIOS ? <Glow /> : null}
          <View style={{ width: '100%', maxWidth, paddingHorizontal: GUTTER, paddingTop: isIOS ? space.sm : insets.top + space.sm, gap: space.xxl }}>
            {isIOS ? null : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, minHeight: 44, paddingLeft: 44 + space.md, marginBottom: space.lg - space.xxl }}>
                <Txt variant="title2" accessibilityRole="header" numberOfLines={2} style={{ flex: 1 }}>{title}</Txt>
                {right}
              </View>
            )}
            {demoNotice ? <><DemoNotice /><SpaceTag /></> : null}
            <ScrollHost value={scroller}>{children}</ScrollHost>
          </View>
        </Animated.ScrollView>
        {EDGE_EFFECT ? null : <StatusStrip y={y} from={isIOS ? -insets.top - 24 : 0} />}
        {footer ? (
          <View style={{ alignItems: 'center', paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.lg), backgroundColor: c.bg }}>
            <View style={{ width: '100%', maxWidth, paddingHorizontal: GUTTER }}>{footer}</View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </>
  );
}

/** Barra translúcida: blur no iOS/web, superfície opaca o bastante no Android. */
export function Bar({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const { c, isDark } = useTheme();
  return (
    <View style={[{ overflow: 'hidden' }, style]}>
      {Platform.OS === 'android' ? (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: c.surface, opacity: 0.97 }]} />
      ) : (
        <>
          <BlurView intensity={isDark ? 50 : 60} tint={isDark ? 'dark' : 'light'} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.bar }]} />
        </>
      )}
      {children}
    </View>
  );
}

export const TAB_BAR_SPACE = 104;

interface TabScreenProps {
  title: string;
  right?: ReactNode;
  children: ReactNode;
  /** Substitui o título grande (Início usa saudação). */
  header?: ReactNode;
  maxWidth?: number;
}

/** Tela de aba: o título grande rola com o conteúdo e deixa a tela inteira livre. */
export function TabScreen({ title, right, children, header, maxWidth = CONTENT_MAX }: TabScreenProps) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const { wide } = useLayout();
  const y = useSharedValue(0);
  const { bind, scroller } = useScroller(y);
  const onScroll = useAnimatedScrollHandler((e) => { y.set(e.contentOffset.y); });
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <Animated.ScrollView
        {...bind}
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top + space.md + (wide ? space.lg : 0), paddingBottom: wide ? space.xxxl : insets.bottom + TAB_BAR_SPACE, alignItems: 'center' }}>
        <Glow top={-60} />
        <View style={{ width: '100%', maxWidth, paddingHorizontal: GUTTER, gap: space.xxl }}>
          <ScrollHost value={scroller}>
            <View style={{ gap: space.md }}>
              {header ?? <LargeHeader title={title} right={right} />}
              <SpaceSwitch />
            </View>
            {children}
          </ScrollHost>
        </View>
      </Animated.ScrollView>
      <StatusStrip y={y} />
    </View>
  );
}

export function LargeHeader({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 48 }}>
      <Txt variant="largeTitle" accessibilityRole="header" fit style={{ flex: 1 }}>{title}</Txt>
      {right}
    </View>
  );
}

/** Só a altura da barra de status, para o relógio não se misturar ao conteúdo que passa por baixo. */
export function StatusStrip({ y, from = 0 }: { y: { get: () => number }; from?: number }) {
  const insets = useSafeAreaInsets();
  const strip = useAnimatedStyle(() => ({ opacity: interpolate(y.get(), [from + 4, from + 24], [0, 1], 'clamp') }));
  if (!insets.top) return null;
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left: 0, right: 0 }, strip]}>
      <Bar style={{ height: insets.top }} />
    </Animated.View>
  );
}

function BarKey({ icon, label, disabled, onPress }: { icon: IconName; label: string; disabled?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Press accessibilityLabel={label} disabled={disabled} feedback="select" onPress={onPress} style={{ width: 44, height: 52, alignItems: 'center', justifyContent: 'center', opacity: disabled ? 0.3 : 1 }}>
      <Icon name={icon} size={23} color={c.text} strokeWidth={2} />
    </Press>
  );
}

/** Teclas que surgem ao lado de Salvar à medida que o teclado sobe. */
function KeyboardKeys({ width, side, children }: { width: number; side: 'left' | 'right'; children: ReactNode }) {
  const keyboard = useKeyboardHeight();
  const [open, setOpen] = useState(false);
  useAnimatedReaction(() => keyboard.get() > 1, (now, before) => { if (now !== before) runOnJS(setOpen)(now); });
  const grow = useAnimatedStyle(() => {
    const p = Math.min(1, keyboard.get() / 200);
    return { width: p * width, opacity: p };
  });
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'} style={[{ overflow: 'hidden', flexDirection: 'row', justifyContent: side === 'left' ? 'flex-start' : 'flex-end' }, grow]}>
      {children}
    </Animated.View>
  );
}

function FieldArrows() {
  const nav = useFieldNav();
  if (!nav || nav.count < 2) return null;
  return (
    <KeyboardKeys side="left" width={96}>
      <BarKey icon="chevron-up" label="Campo anterior" disabled={nav.current <= 0} onPress={() => focusField('prev')} />
      <BarKey icon="chevron-down" label="Próximo campo" disabled={nav.current >= nav.count - 1} onPress={() => focusField('next')} />
    </KeyboardKeys>
  );
}

function KeyboardClose() {
  if (!useFieldNav()) return null;
  return (
    <KeyboardKeys side="right" width={56}>
      <Press accessibilityLabel="Fechar teclado" onPress={Keyboard.dismiss} style={{ width: 48, height: 52, alignItems: 'center', justifyContent: 'center' }}>
        <Txt variant="headline" tone="link" maxFontSizeMultiplier={1.2}>OK</Txt>
      </Press>
    </KeyboardKeys>
  );
}

interface ModalScreenProps {
  title: string;
  children: ReactNode;
  saveLabel?: string;
  /** Lança Error com mensagem em português; ela aparece no próprio formulário. */
  onSave?: () => void | Promise<void>;
  canSave?: boolean;
  /** Ação secundária no rodapé (ex. excluir). */
  extra?: ReactNode;
}

/** Folha de criação/edição (`/nova/*`): fechar à esquerda, salvar sempre ao alcance do polegar. */
export function ModalScreen({ title, children, saveLabel = 'Salvar', onSave, canSave = true, extra }: ModalScreenProps) {
  const { c, isDark } = useTheme();
  const { wide, height } = useLayout();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const viewOnly = useViewOnly();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const dialog = Platform.OS === 'web' && wide;
  // Com o teclado aberto o rodapé anda preso a ele, sem a folga da barra inferior do aparelho.
  const keyboard = useKeyboardHeight();
  const rest = Math.max(insets.bottom, space.lg) - space.sm;
  const [footer, setFooter] = useState(0);
  const stick = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.get() - rest) }] }));

  const save = async () => {
    setError(null);
    setBusy(true);
    try {
      await onSave?.();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const panel = (
    <View style={[{ backgroundColor: c.bg }, dialog ? { width: 520, height: Math.min(760, height * 0.9), borderRadius: 32, overflow: 'hidden' } : { flex: 1 }]}>
      {isIOS && focused ? <StatusBar style="light" /> : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: isIOS ? space.lg : insets.top + space.md, paddingHorizontal: GUTTER, paddingBottom: space.sm }}>
        <IconButton icon="x" label="Fechar" onPress={goBack} />
        <Txt variant="headline" align="center" accessibilityRole="header" style={{ flex: 1, paddingHorizontal: space.sm }}>{title}</Txt>
        <View style={{ width: 44 }} />
      </View>
      <KeyboardForm bottomOffset={footer + space.xl} contentContainerStyle={{ alignItems: 'center', paddingBottom: space.xxl }}>
        <View style={{ width: '100%', maxWidth: 560, paddingHorizontal: GUTTER, gap: space.xl }}>
          {viewOnly ? <EmptyState icon="eye" title="Você só vê este espaço" body="Para registrar ou mudar algo aqui, peça a quem é responsável por ele. No seu Pessoal, você pode tudo." action="Entendi" onAction={goBack} /> : <><SpaceTag />{children}{extra}</>}
        </View>
      </KeyboardForm>
      {onSave && !viewOnly ? (
        <Animated.View onLayout={(e) => setFooter(Math.round(e.nativeEvent.layout.height - rest))} style={[{ alignItems: 'center', backgroundColor: c.bg, paddingHorizontal: GUTTER, paddingTop: space.sm, paddingBottom: rest + space.sm }, stick]}>
          <View style={{ width: '100%', maxWidth: 560, gap: space.md }}>
            <InlineError message={error} />
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <FieldArrows />
              <Button label={saveLabel} onPress={save} disabled={!canSave} busy={busy} style={{ flex: 1, paddingHorizontal: space.md }} />
              <KeyboardClose />
            </View>
          </View>
        </Animated.View>
      ) : null}
    </View>
  );

  if (!dialog) return panel;
  return (
    <View accessibilityViewIsModal style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: c.scrim }}>
      <View style={[{ borderRadius: 32 }, elevation(c, isDark, 3)]}>{panel}</View>
    </View>
  );
}
