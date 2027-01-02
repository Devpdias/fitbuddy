import { Fredoka_600SemiBold } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ReduceMotion, ReducedMotionConfig } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useSessionListener } from '@/features/auth/hooks/useSessionListener';
import { useSessionStore } from '@/features/auth/sessionStore';
import { ProfileError } from '@/features/profile/components/ProfileError';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { queryClient } from '@/lib/queryClient';
import { colors, motion } from '@/theme/tokens';

SplashScreen.preventAutoHideAsync().catch(() => undefined);

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style="dark" />
        <Navigation />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

export const unstable_settings = { initialRouteName: 'index' };

type Phase = 'signedOut' | 'onboarding' | 'home';

function Navigation() {
  useSessionListener();
  // Uma falha ao carregar a fonte não pode impedir o uso do app.
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold, Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black,
  });
  const { ready, session } = useSessionStore();
  const profile = useProfile();
  const { reduceMotion } = usePreferences().data;

  const signedIn = session !== null;
  let target: Phase | null = null; // null = ainda descobrindo
  if (ready && !signedIn) target = 'signedOut';
  else if (signedIn && profile.data) target = profile.data.onboarded ? 'home' : 'onboarding';

  // Enquanto o perfil carrega, a tela atual continua montada. Desmontar aqui
  // faria /confirmar e /nova-senha perderem o código do link.
  const [phase, setPhase] = useState<Phase | null>(null);
  if (target && target !== phase) setPhase(target);

  const failed = signedIn && !profile.data && profile.isError;
  const settled = (fontsLoaded || fontError !== null) && (phase !== null || failed);

  useEffect(() => {
    if (settled) SplashScreen.hideAsync().catch(() => undefined);
  }, [settled]);

  if (!settled) return null;
  if (failed) return <ProfileError error={profile.error} onRetry={() => profile.refetch()} />;

  return (
    <>
      <ReducedMotionConfig mode={reduceMotion ? ReduceMotion.Always : ReduceMotion.System} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: reduceMotion ? 'none' : 'slide_from_right',
          animationDuration: motion.screen,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Protected guard={phase === 'home'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="perfil" />
        </Stack.Protected>
        <Stack.Protected guard={phase === 'onboarding'}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
        <Stack.Protected guard={phase === 'signedOut'}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Screen name="confirmar" />
        <Stack.Screen name="nova-senha" />
        <Stack.Screen name="legal/[doc]" />
      </Stack>
    </>
  );
}
