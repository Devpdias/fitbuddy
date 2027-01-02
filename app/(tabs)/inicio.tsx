import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { isTeen } from '@/features/health/domain/birthDate';
import { energyInUse } from '@/features/health/domain/formulas';
import { Mascot } from '@/features/mascots/components/Mascot';
import { usePrimaryMascot } from '@/features/mascots/hooks/useMascots';
import { Avatar } from '@/features/profile/components/Avatar';
import { GoalsCard } from '@/features/profile/components/GoalsCard';
import { useGoals, useProfile } from '@/features/profile/hooks/useProfile';
import { toAppError } from '@/lib/errors';
import { greeting } from '@/lib/format';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Home() {
  const profile = useProfile().data;
  const name = profile?.displayName.split(' ')[0] ?? '';
  const buddy = usePrimaryMascot();
  const goals = useGoals();

  return (
    <Screen
      gap={22}
      header={
        <View style={styles.header}>
          <Pressable accessibilityRole="button" accessibilityLabel="Abrir perfil" onPress={() => router.push('/perfil')}>
            <Avatar size={46} bordered />
          </Pressable>
        </View>
      }
    >
      <View style={styles.hello}>
        <View style={styles.flex}>
          <Txt variant="title" accessibilityRole="header">{`${greeting(new Date().getHours())}, ${name}!`}</Txt>
          <Txt>Suas metas estão prontas. Seu dia começa quando você quiser.</Txt>
        </View>
        <Mascot id={buddy?.id ?? 'miau'} state="motivating" width={128} height={140} animated label={buddy?.name} />
      </View>
      {goals.isPending ? <ActivityIndicator accessibilityLabel="Carregando" color={colors.greenAction} size="large" /> : null}
      {goals.error ? (
        <>
          <InlineError message={toAppError(goals.error).message} />
          <Button kind="secondary" title="Tentar de novo" onPress={() => goals.refetch()} />
        </>
      ) : null}
      {goals.data && profile ? <GoalsCard habits={goals.data.habits} energy={energyInUse(goals.data, isTeen(profile.birthDate))} estimated={goals.data.source !== 'plan'} /> : null}
      <Button kind="secondary" title="Ajustar metas" onPress={() => router.push('/perfil/metas')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 4 },
  header: { flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 4 },
  hello: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
