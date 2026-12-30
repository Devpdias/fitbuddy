import { useMutation } from '@tanstack/react-query';
import { Modal, StyleSheet, View } from 'react-native';

import { Mascot } from '@/features/mascots/components/Mascot';
import { toAppError } from '@/lib/errors';
import { colors, radius } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Txt } from '@/ui/Txt';

import { authService } from '../services/authService';

type Props = { visible: boolean; onClose: () => void; message: string };

/** Confirma a saída. Depois dela, os guardas de rota levam às boas-vindas. */
export function SignOutDialog({ visible, onClose, message }: Props) {
  const signOut = useMutation({ mutationFn: authService.signOut });
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Mascot id="miau" state="surprised" width={112} height={152} style={styles.mascot} />
          <Txt variant="heading" accessibilityRole="header" center>Já vai?</Txt>
          <Txt center>{message}</Txt>
          {signOut.error ? <InlineError message={toAppError(signOut.error).message} /> : null}
          <Button title="Ficar mais um pouco" onPress={onClose} />
          <Button kind="secondary" title="Sair" loading={signOut.isPending} onPress={() => signOut.mutate()} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: colors.overlay },
  dialog: { backgroundColor: colors.background, borderRadius: radius.sheet, paddingVertical: 24, paddingHorizontal: 20, gap: 14 },
  mascot: { alignSelf: 'center', marginTop: -70 },
});
