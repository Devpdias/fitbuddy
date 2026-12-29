import { useMutation } from '@tanstack/react-query';

import { authService } from '@/features/auth/services/authService';
import { toAppError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { Message } from '@/ui/Message';
import { Screen } from '@/ui/Screen';

export function ProfileError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const signOut = useMutation({ mutationFn: authService.signOut });
  return (
    <Screen
      footer={
        <>
          <Button title="Tentar de novo" onPress={onRetry} />
          <Button kind="text" title="Sair da conta" onPress={() => signOut.mutate()} loading={signOut.isPending} />
        </>
      }
    >
      <Message state="surprised" title="Não consegui abrir seu perfil">{toAppError(error).message}</Message>
    </Screen>
  );
}
