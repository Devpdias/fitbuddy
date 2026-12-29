import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';

import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { useAuthLink } from '@/features/auth/hooks/useAuthLink';
import { newPasswordSchema, type NewPasswordForm } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { useUserId } from '@/features/auth/sessionStore';
import { toAppError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Message } from '@/ui/Message';
import { Header, Screen } from '@/ui/Screen';

export default function NewPassword() {
  const link = useAuthLink();
  const signedIn = useUserId() !== null;
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirmation: '' },
  });
  const password = useWatch({ control, name: 'password' });
  const save = useMutation({
    mutationFn: (form: NewPasswordForm) => authService.updatePassword(form.password),
    onSuccess: () => router.replace('/'),
  });

  if (link.status === 'opening') {
    return <Screen><Message state="motivating" title="Abrindo seu link…">Só um instante.</Message></Screen>;
  }
  if (link.status === 'failed') {
    return (
      <Screen
        footer={
          signedIn
            ? <Button title="Voltar ao início" onPress={() => router.replace('/')} />
            : <Button title="Pedir outro link" onPress={() => router.replace('/recuperar-senha')} />
        }
      >
        <Message state="surprised" title="Esse link não abriu">{link.error.message}</Message>
      </Screen>
    );
  }
  return (
    <Screen
      header={<Header title="Nova senha" />}
      footer={
        <>
          {save.error ? <InlineError message={toAppError(save.error).message} /> : null}
          <Button title="Salvar nova senha" loading={save.isPending} onPress={handleSubmit((form) => save.mutate(form))} />
        </>
      }
    >
      <View style={{ gap: 8 }}>
        <FormField control={control} name="password" label="Nova senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordStrength password={password} />
      </View>
      <FormField control={control} name="confirmation" label="Repita a senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
    </Screen>
  );
}
