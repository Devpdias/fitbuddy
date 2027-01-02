import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { QueryState } from '@/features/profile/components/QueryState';
import { toBrDate } from '@/features/profile/domain/forms';
import { useConsents } from '@/features/profile/hooks/useAccount';
import type { Consent } from '@/features/profile/services/consentService';
import { toIsoDate } from '@/lib/dates';
import { colors, radius } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

const DOCUMENTS: Record<Consent['document'], string> = {
  terms: 'Termos de uso',
  privacy: 'Política de privacidade',
  teen_notice: 'Aviso para menores de 18 anos',
};

export default function Privacy() {
  const { data: consents, error, refetch } = useConsents();

  return (
    <Screen header={<Header title="Privacidade" onBack={() => goBack()} />} gap={24}>
      <View style={styles.intro}>
        <View style={styles.badge}><Icon name="shield" size={26} color={colors.greenText} /></View>
        <View style={styles.flex}>
          <Txt variant="heading" accessibilityRole="header" style={styles.title}>Seus dados são seus</Txt>
          <Txt>Só você vê o que registra aqui.</Txt>
        </View>
      </View>
      <View style={styles.group}>
        <Txt variant="label" color={colors.greenText} accessibilityRole="header">O que você aceitou</Txt>
        {consents ? null : <QueryState error={error} onRetry={() => refetch()} />}
        {consents?.length === 0 ? <Txt>Nenhum aceite registrado.</Txt> : null}
        <View>
          {consents?.map(({ document, version, acceptedAt }, index) => (
            <View key={`${document}-${version}-${acceptedAt}`} accessible style={[styles.consent, index > 0 && styles.line]}>
              <Txt variant="strong">{DOCUMENTS[document]}</Txt>
              <Txt variant="small">{`Versão ${version}, aceita em ${toBrDate(toIsoDate(new Date(acceptedAt)))}`}</Txt>
            </View>
          ))}
        </View>
      </View>
      <View>
        <ListRow first icon="info" title="Termos de uso" onPress={() => router.push('/legal/termos')} />
        <ListRow icon="info" title="Política de privacidade" onPress={() => router.push('/legal/privacidade')} />
        <ListRow icon="user" title="Excluir minha conta" onPress={() => router.push('/perfil/excluir')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 3 },
  intro: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 56, height: 56, borderRadius: radius.field, backgroundColor: colors.greenMist, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, lineHeight: 26 },
  group: { gap: 6 },
  consent: { minHeight: 50, justifyContent: 'center', gap: 2, paddingVertical: 8 },
  line: { borderTopWidth: 1.5, borderColor: colors.line },
});
