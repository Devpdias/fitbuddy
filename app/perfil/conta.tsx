import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';

import { authService } from '@/features/auth/services/authService';
import { useUserEmail } from '@/features/auth/sessionStore';
import { Mascot } from '@/features/mascots/components/Mascot';
import { toAppError } from '@/lib/errors';
import { colors, radius } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function Account() {
  const email = useUserEmail();
  const [asking, setAsking] = useState(false);
  const signOut = useMutation({ mutationFn: authService.signOut });

  return (
    <Screen header={<Header title="Conta" onBack={() => goBack()} />}>
      <ListRow first icon="mail" title="E-mail" value={email} />
      <Button kind="secondary" title="Sair da conta" onPress={() => setAsking(true)} />
      <Modal visible={asking} transparent animationType="fade" onRequestClose={() => setAsking(false)}>
        <View style={styles.overlay}>
          <View style={styles.dialog} accessibilityViewIsModal>
            <Mascot id="miau" state="surprised" width={112} height={152} style={styles.mascot} />
            <Txt variant="heading" accessibilityRole="header" center>Já vai?</Txt>
            <Txt center>Seus registros ficam guardados. A gente te espera aqui.</Txt>
            {signOut.error ? <InlineError message={toAppError(signOut.error).message} /> : null}
            <Button title="Ficar mais um pouco" onPress={() => setAsking(false)} />
            <Button kind="secondary" title="Sair" loading={signOut.isPending} onPress={() => signOut.mutate()} />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: colors.overlay },
  dialog: { backgroundColor: colors.background, borderRadius: radius.sheet, paddingVertical: 24, paddingHorizontal: 20, gap: 14 },
  mascot: { alignSelf: 'center', marginTop: -70 },
});
