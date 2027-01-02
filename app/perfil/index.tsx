import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/features/mascots/components/Mascot';
import { usePrimaryMascot } from '@/features/mascots/hooks/useMascots';
import { EditAvatar } from '@/features/profile/components/EditAvatar';
import { QueryState } from '@/features/profile/components/QueryState';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { formatMonthYear } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function ProfileScreen() {
  const { data: profile, error, refetch } = useProfile();
  const buddy = usePrimaryMascot();
  const header = <Header title="Perfil" onBack={() => goBack()} />;
  if (!profile) return <Screen header={header}><QueryState error={error} onRetry={() => refetch()} /></Screen>;

  return (
    <Screen header={header}>
      <View style={styles.person}>
        <EditAvatar onPress={() => router.push('/perfil/dados')} />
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
        <ListRow first icon="target" title="Metas pessoais" onPress={() => router.push('/perfil/metas')} />
        <ListRow icon="ruler" title="Dados físicos" onPress={() => router.push('/perfil/dados')} />
        <ListRow icon="sliders" title="Preferências" onPress={() => router.push('/perfil/preferencias')} />
        <ListRow icon="lock" title="Conta" onPress={() => router.push('/perfil/conta')} />
        <ListRow icon="shield" title="Privacidade" onPress={() => router.push('/perfil/privacidade')} />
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
