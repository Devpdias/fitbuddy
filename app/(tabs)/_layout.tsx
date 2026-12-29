import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts } from '@/theme/tokens';
import { Icon, type IconName } from '@/ui/Icon';

const tabs: { name: string; title: string; icon: IconName }[] = [
  { name: 'inicio', title: 'Início', icon: 'home' },
  { name: 'alimentacao', title: 'Alimentação', icon: 'food' },
  { name: 'treinos', title: 'Treinos', icon: 'dumbbell' },
  { name: 'conquistas', title: 'Conquistas', icon: 'trophy' },
];

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.greenText,
        tabBarInactiveTintColor: colors.textSoft,
        tabBarLabelStyle: styles.label,
        tabBarLabelPosition: 'below-icon',
        tabBarAllowFontScaling: false,
        tabBarStyle: [styles.bar, { height: 62 + Math.max(insets.bottom, 12), paddingBottom: Math.max(insets.bottom, 12) }],
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused, color }) => (
              <View style={[styles.pill, focused && styles.pillOn]}>
                <Icon name={icon} size={23} color={String(color)} strokeWidth={2.3} />
              </View>
            ),
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.background, borderTopWidth: 1.5, borderTopColor: colors.line, elevation: 0, paddingTop: 4 },
  label: { fontFamily: fonts.extra, fontSize: 12, marginTop: 5 },
  pill: { width: 58, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.greenTab },
});
