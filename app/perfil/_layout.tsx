import { Stack } from 'expo-router';

import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { colors, motion } from '@/theme/tokens';

export default function Layout() {
  const { reduceMotion } = usePreferences().data;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : 'slide_from_right',
        animationDuration: motion.screen,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
