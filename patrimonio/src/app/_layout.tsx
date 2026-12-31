import { useEffect } from 'react';
import { Appearance, Platform, View } from 'react-native';
import { RedHatDisplay_400Regular } from '@expo-google-fonts/red-hat-display/400Regular';
import { RedHatDisplay_500Medium } from '@expo-google-fonts/red-hat-display/500Medium';
import { RedHatDisplay_600SemiBold } from '@expo-google-fonts/red-hat-display/600SemiBold';
import { RedHatDisplay_700Bold } from '@expo-google-fonts/red-hat-display/700Bold';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationTheme, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { emailLink, host, useAccount, useFinance, useHydrated, useSync, watchRates, watchSync } from '@/core';
import { watchReceipts } from '@/ui/attachments';
import { FeedbackHost } from '@/ui/components/Feedback';
import { IdentityHost } from '@/ui/components/Identity';
import { LockGate } from '@/ui/components/LockGate';
import { StackHeader } from '@/ui/components/Screen';
import { StatusFade } from '@/ui/components/StatusFade';
import { Rail } from '@/ui/components/TabBar';
import { SpaceWatch } from '@/ui/domain/Spaces';
import { nameDevice } from '@/ui/domain/device';
import { AuthScreen } from '@/ui/screens/Auth';
import { Onboarding } from '@/ui/screens/Onboarding';
import { ErrorScreen, LoadingScreen } from '@/ui/screens/Status';
import { KeyboardProvider } from '@/ui/keyboard';
import { ThemeProvider, font, useLayout, useTheme } from '@/ui/theme';
import '@/ui/install';
import { TourHost, TourShield } from '@/ui/tour/TourHost';
import { paintBrowser, startWebApp } from '@/ui/webApp';

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 250 });

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorScreen error={error} retry={retry} />;
}

export default function RootLayout() {
  const [loaded, fontError] = useFonts({ RedHatDisplay_400Regular, RedHatDisplay_500Medium, RedHatDisplay_600SemiBold, RedHatDisplay_700Bold });
  const pref = useFinance((s) => s.settings.theme);
  const fonts = loaded || !!fontError;

  useEffect(() => {
    if (fonts) SplashScreen.hideAsync().catch(() => {});
  }, [fonts]);

  // Alertas, teclado e barras do sistema seguem o tema escolhido no app.
  useEffect(() => {
    if (Platform.OS !== 'web') Appearance.setColorScheme(pref === 'system' ? 'auto' : pref);
  }, [pref]);

  // Antes de watchSync, que já fala com o servidor.
  useEffect(nameDevice, []);
  useEffect(watchReceipts, []);
  useEffect(startWebApp, []);
  useEffect(watchRates, []);
  useEffect(watchSync, []);

  if (!fonts) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <ThemeProvider>
            <Shell />
          </ThemeProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const MODALS = ['transacao', 'conta', 'cartao', 'meta', 'investimento', 'bem', 'divida', 'compromisso'];

function Shell() {
  const { c, isDark } = useTheme();
  const { wide } = useLayout();
  const hydrated = useHydrated();
  const onboarded = useFinance((s) => s.profile.onboarded);

  const linked = useFinance((s) => !!s.link);
  const signedOut = useSync((s) => s.status === 'entrar');
  const checking = useAccount((s) => s.phase === 'verificando');
  const gate = host.hosted && (!linked || signedOut || !!emailLink());

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(c.bg).catch(() => {});
    paintBrowser(c.bg);
  }, [c.bg]);

  const base = isDark ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, background: c.bg, card: c.bg, text: c.text, primary: c.accent, border: c.hairline } };

  return (
    <NavigationTheme value={navTheme}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {!hydrated || (checking && !emailLink()) ? (
        <LoadingScreen />
      ) : gate ? (
        <><AuthScreen /><StatusFade /></>
      ) : !onboarded ? (
        <><Onboarding /><StatusFade /></>
      ) : (
        <LockGate>
          <TourShield>
          <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
            {wide ? <Rail /> : null}
            <View style={{ flex: 1 }}>
              <Stack
                screenOptions={{
                  contentStyle: { backgroundColor: c.bg },
                  headerShadowVisible: false,
                  headerTintColor: c.text,
                  headerBackButtonDisplayMode: 'minimal',
                  ...(Platform.OS === 'ios'
                    ? {
                        headerTransparent: true,
                        headerLargeTitleEnabled: true,
                        headerLargeTitleShadowVisible: false,
                        // O título grande rola com a página; o pequeno, que tomaria o lugar dele no topo, não aparece.
                        headerTitleStyle: { fontFamily: font.semibold, fontSize: 17, color: 'transparent' },
                        headerLargeTitleStyle: { fontFamily: font.bold, fontSize: 32, color: c.text },
                      }
                    : { headerShown: false, header: ({ options, back }) => <StackHeader title={options.title ?? ''} right={options.headerRight?.({ canGoBack: !!back })} /> }),
                }}>
                <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Início' }} />
                {MODALS.map((m) => (
                  <Stack.Screen key={m} name={`nova/${m}`} options={{ headerShown: false, presentation: Platform.OS === 'web' ? 'transparentModal' : 'modal', animation: Platform.OS === 'android' ? 'slide_from_bottom' : 'default', contentStyle: { backgroundColor: Platform.OS === 'web' ? 'transparent' : c.bg } }} />
                ))}
                <Stack.Screen name="plano" options={{ headerShown: false, title: 'Meu plano', gestureEnabled: false }} />
                <Stack.Screen name="assistente" options={{ headerShown: true, headerLargeTitleEnabled: false, headerTitleStyle: { fontFamily: font.semibold, fontSize: 17, color: c.text } }} />
              </Stack>
            </View>
          </View>
          </TourShield>
          <StatusFade />
          <TourHost />
        </LockGate>
      )}
      <IdentityHost />
      <SpaceWatch />
      <FeedbackHost />
    </NavigationTheme>
  );
}
