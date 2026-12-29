import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';

import { recoverSchema, type RecoverForm } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { toAppError } from '@/lib/errors';
import { fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Message } from '@/ui/Message';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function RecoverPassword() {
  const { control, handleSubmit, getValues } = useForm({ resolver: zodResolver(recoverSchema), defaultValues: { email: '' } });
  const send = useMutation({ mutationFn: (form: RecoverForm) => authService.requestPasswordReset(form.email) });
  const submit = handleSubmit((form) => send.mutate(form));
  const error = send.error ? <InlineError message={toAppError(send.error).message} /> : null;
  const sent = send.isSuccess || (send.submittedAt > 0 && send.data !== undefined);
  const header = <Header title="Nova senha" onBack={() => goBack('/boas-vindas')} />;

  if (sent) {
    return (
      <Screen
        header={header}
        footer={
          <>
            <Button title="Voltar para entrar" onPress={() => router.replace('/entrar')} />
            <Button kind="text" title="Reenviar link" loading={send.isPending} onPress={submit} />
          </>
        }
      >
        <Message state="celebrating" title="Link a caminho!">
          Se houver uma conta com <Txt style={{ fontFamily: fonts.extra }}>{getValues('email').trim()}</Txt>, o link chega em alguns
          minutos. Se não aparecer, veja o spam.
        </Message>
      </Screen>
    );
  }

  return (
    <Screen header={header} gap={28} footer={<>{error}<Button title="Enviar link" loading={send.isPending} onPress={submit} /></>}>
      <Message state="thinking" title="Esqueceu? Sem problema">
        Digite seu e-mail e enviaremos um link para criar outra senha.
      </Message>
      <FormField control={control} name="email" label="E-mail" icon="mail" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" />
    </Screen>
  );
}
