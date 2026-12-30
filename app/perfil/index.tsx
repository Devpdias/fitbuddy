import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/features/mascots/components/Mascot';
import { usePrimaryMascot } from '@/features/mascots/hooks/useMascots';
import { Avatar } from '@/features/profile/components/Avatar';
import { useGoals, useProfile } from '@/features/profile/hooks/useProfile';
import { ageOn, toIsoDate } from '@/lib/dates';
import { formatMonthYear, formatNumber } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function ProfileScreen() {
  const profile = useProfile().data;
  const saved = useGoals().data;
  const weight = saved?.kind === 'adult' ? saved.weightKg : null;
  const buddy = usePrimaryMascot();
  if (!profile) return null;

  return (
    <Screen header={<Header title="Perfil" onBack={() => goBack()} />}>
      <View style={styles.person}>
        <Avatar size={128} />
        <Txt variant="title" center>{profile.displayName}</Txt>
        <Txt center style={styles.since}>{`Com o FitBuddy desde ${formatMonthYear(profile.createdAt)}`}</Txt>
      </View>
      {buddy ? (
        <View style={styles.buddy} accessible>
          <Mascot id={buddy.id} width={52} height={61} />
          <View style={styles.flex}>
            <Txt variant="small">Buddy principal</Txt>
            <Txt style={styles.buddyName} color={colors.text}>{`${buddy.name}, ${buddy.role}`}</Txt>
          </View>
        </View>
      ) : null}
      <View>
        {profile.birthDate ? <ListRow first icon="calendar" title="Idade" value={`${ageOn(profile.birthDate, toIsoDate(new Date()))} anos`} /> : null}
        {profile.heightCm ? <ListRow icon="user" title="Altura" value={`${formatNumber(profile.heightCm)} cm`} /> : null}
        {weight ? <ListRow icon="user" title="Peso" value={`${formatNumber(weight, 1)} kg`} /> : null}
        <ListRow icon="target" title="Metas pessoais" onPress={() => router.push('/perfil/metas')} />
        <ListRow icon="lock" title="Conta" onPress={() => router.push('/perfil/conta')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  person: { alignItems: 'center', gap: 5 },
  since: { fontSize: 15 },
  buddy: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.greenMist, borderRadius: radius.item, paddingVertical: 12, paddingHorizontal: 16 },
  buddyName: { fontFamily: fonts.black, fontSize: 17 },
});
