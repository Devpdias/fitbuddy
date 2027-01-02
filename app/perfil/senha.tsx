import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { changePasswordSchema } from '@/features/profile/domain/forms';
import { useChangePassword } from '@/features/profile/hooks/useAccount';
import { toAppError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Message } from '@/ui/Message';
import { Header, Screen, goBack } from '@/ui/Screen';

const header = <Header title="Senha" onBack={() => goBack()} />;

export default function ChangePassword() {
  const [done, setDone] = useState(false);
  if (!done) return <Form onDone={() => setDone(true)} />;
  return (
    <Screen header={header} footer={<Button title="Voltar para Conta" onPress={() => goBack()} />}>
      <Message state="celebrating" title="Senha trocada!">
        Você continua neste aparelho. Os outros vão sair da conta em até 1 hora e pedir a senha nova.
      </Message>
    </Screen>
  );
}

function Form({ onDone }: { onDone: () => void }) {
  const change = useChangePassword();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current: '', password: '', confirmation: '' },
  });
  const password = useWatch({ control, name: 'password' });
  const failure = change.error ? toAppError(change.error) : null;

  const submit = handleSubmit((form) =>
    change.mutate({ current: form.current, next: form.password }, {
      onSuccess: () => {
        AccessibilityInfo.announceForAccessibility('Senha trocada. Os outros aparelhos vão sair da conta em até 1 hora.');
        onDone();
      },
      onError: (error) => {
        const { code, message } = toAppError(error);
        if (code === 'wrong_password') setError('current', { message }, { shouldFocus: true });
      },
    }),
  );

  return (
    <Screen
      header={header}
      footer={
        <>
          {failure && failure.code !== 'wrong_password' ? <InlineError message={failure.message} /> : null}
          <Button title="Trocar senha" loading={change.isPending} onPress={submit} />
        </>
      }
    >
      <FormField control={control} name="current" label="Senha atual" icon="lock" password autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      <View style={styles.group}>
        <FormField control={control} name="password" label="Nova senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordStrength password={password} />
      </View>
      <FormField control={control} name="confirmation" label="Repita a nova senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
    </Screen>
  );
}

const styles = StyleSheet.create({ group: { gap: 8 } });
