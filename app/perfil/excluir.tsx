import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { deleteAccountSchema } from '@/features/profile/domain/forms';
import { useDeleteAccount } from '@/features/profile/hooks/useAccount';
import { toAppError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

const ERASED = [
  'Seu perfil, seus dados físicos e seu peso registrado',
  'Suas metas e preferências',
  'Seus buddies e tudo o que você conquistou',
  'Os alimentos que você criou e os aceites dos documentos',
];

export default function DeleteAccount() {
  const remove = useDeleteAccount();
  const { control, handleSubmit, setError } = useForm({
    resolver: zodResolver(deleteAccountSchema),
    defaultValues: { password: '', understood: false },
  });
  const failure = remove.error ? toAppError(remove.error) : null;

  const submit = handleSubmit(({ password }) =>
    remove.mutate(password, {
      onError: (error) => {
        const { code, message } = toAppError(error);
        if (code === 'wrong_password') setError('password', { message }, { shouldFocus: true });
      },
    }),
  );

  return (
    <Screen
      header={<Header title="Excluir conta" onBack={() => goBack()} />}
      footer={
        <>
          {failure && failure.code !== 'wrong_password' ? <InlineError message={failure.message} /> : null}
          <Button kind="danger" title="Excluir minha conta" loading={remove.isPending} onPress={submit} />
          <Button kind="text" title="Cancelar" disabled={remove.isPending} onPress={() => goBack()} />
        </>
      }
    >
      <View style={styles.group}>
        <Txt variant="heading" accessibilityRole="header">Isso não tem volta</Txt>
        <Txt>Ao excluir a conta, apagamos de forma definitiva:</Txt>
        {ERASED.map((item) => <Txt key={item}>{`• ${item}`}</Txt>)}
      </View>
      <FormField control={control} name="password" label="Sua senha" icon="lock" password autoCapitalize="none" autoComplete="current-password" textContentType="password" />
      <Controller
        control={control}
        name="understood"
        render={({ field, fieldState }) => (
          <Checkbox label="Entendi que meus dados serão apagados e não podem ser recuperados." checked={field.value} onChange={field.onChange} error={fieldState.error?.message} />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({ group: { gap: 8 } });
