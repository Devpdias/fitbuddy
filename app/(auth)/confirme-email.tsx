import { useMutation } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';

import { authService } from '@/features/auth/services/authService';
import { toAppError } from '@/lib/errors';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Message } from '@/ui/Message';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function ConfirmEmail() {
  const { email = '' } = useLocalSearchParams<{ email?: string }>();
  const resend = useMutation({ mutationFn: () => authService.resendConfirmation(email) });

  return (
    <Screen
      header={<Header title="Confirme seu e-mail" onBack={() => goBack('/boas-vindas')} />}
      footer={
        <>
          {resend.error ? <InlineError message={toAppError(resend.error).message} /> : null}
          {resend.isSuccess ? <Txt center color={colors.greenText}>Enviamos de novo. Confira sua caixa de entrada.</Txt> : null}
          <Button title="Já confirmei, entrar" onPress={() => router.replace('/entrar')} />
          <Button kind="text" title="Reenviar link" loading={resend.isPending} disabled={!email} onPress={() => resend.mutate()} />
        </>
      }
    >
      <Message state="celebrating" title="Falta só um toque!">
        Abra o link que enviamos para <Txt style={{ fontFamily: fonts.extra }}>{email}</Txt> neste aparelho. Se não chegar em alguns
        minutos, veja o spam.
      </Message>
    </Screen>
  );
}
