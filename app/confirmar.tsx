import { router } from 'expo-router';
import { useEffect } from 'react';

import { useAuthLink } from '@/features/auth/hooks/useAuthLink';
import { useUserId } from '@/features/auth/sessionStore';
import { Button } from '@/ui/Button';
import { Message } from '@/ui/Message';
import { Screen } from '@/ui/Screen';

export default function ConfirmLink() {
  const link = useAuthLink();
  const signedIn = useUserId() !== null;
  const done = signedIn && link.status !== 'opening';

  useEffect(() => {
    if (done) router.replace('/');
  }, [done]);

  if (link.status === 'failed' && !signedIn) {
    return (
      <Screen footer={<Button title="Ir para entrar" onPress={() => router.replace('/entrar')} />}>
        {/* O e-mail pode já estar confirmado mesmo quando o link abre em outro aparelho. */}
        <Message state="surprised" title="Vamos entrar pelo caminho normal">
          Seu e-mail pode já estar confirmado. Entre com sua senha para continuar.
        </Message>
      </Screen>
    );
  }
  return <Screen><Message state="motivating" title="Confirmando…">Só um instante.</Message></Screen>;
}
