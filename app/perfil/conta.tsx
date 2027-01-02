import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { SignOutDialog } from '@/features/auth/components/SignOutDialog';
import { useUserEmail } from '@/features/auth/sessionStore';
import { colors, hitSize } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Account() {
  const email = useUserEmail();
  const [asking, setAsking] = useState(false);

  return (
    <Screen header={<Header title="Conta" onBack={() => goBack()} />} gap={24}>
      <View>
        <ListRow first icon="mail" title="E-mail" value={email} />
        <ListRow icon="lock" title="Senha" value="Mudar" onPress={() => router.push('/perfil/senha')} />
      </View>
      <Button kind="secondary" title="Sair da conta" onPress={() => setAsking(true)} />
      <View style={styles.group}>
        <Txt variant="strong" accessibilityRole="header">Excluir conta</Txt>
        <Txt>Apaga seu perfil, metas e registros de forma definitiva. Você confirma com sua senha antes.</Txt>
        <Pressable accessibilityRole="button" accessibilityLabel="Quero excluir minha conta" style={styles.delete} onPress={() => router.push('/perfil/excluir')}>
          <Txt variant="strong" color={colors.error}>Quero excluir minha conta</Txt>
        </Pressable>
      </View>
      <SignOutDialog visible={asking} onClose={() => setAsking(false)} message="Seus registros ficam guardados. A gente te espera aqui." />
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 4 },
  delete: { minHeight: hitSize, justifyContent: 'center', alignSelf: 'flex-start' },
});
