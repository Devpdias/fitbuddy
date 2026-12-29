import { Stack } from 'expo-router';

import { colors, motion } from '@/theme/tokens';

export const unstable_settings = { initialRouteName: 'boas-vindas' };

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        animationDuration: motion.screen,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      {/* A primeira tela declarada é o destino de quem não tem sessão. */}
      <Stack.Screen name="boas-vindas" />
    </Stack>
  );
}
