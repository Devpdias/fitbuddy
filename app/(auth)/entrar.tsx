import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { signInSchema, type SignInForm } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { Mascot } from '@/features/mascots/components/Mascot';
import { toAppError } from '@/lib/errors';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function SignIn() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const signIn = useMutation({
    mutationFn: (form: SignInForm) => authService.signIn(form),
    onError: (error, form) => {
      if (toAppError(error).code === 'email_not_confirmed') {
        router.push({ pathname: '/confirme-email', params: { email: form.email } });
      }
    },
  });
  const submit = handleSubmit((form) => signIn.mutate(form));
  const error = signIn.error ? toAppError(signIn.error) : null;
  const wrong = error?.code === 'invalid_credentials';

  return (
    <Screen
      header={<Header title="Entrar" onBack={() => goBack('/boas-vindas')} />}
      footer={
        <Pressable accessibilityRole="link" style={styles.create} onPress={() => router.replace('/cadastro')}>
          <Txt style={styles.createText} color={colors.text}>
            Primeira vez aqui? <Txt style={styles.createLink} color={colors.greenText}>Criar conta</Txt>
          </Txt>
        </Pressable>
      }
    >
      <View style={styles.hero}>
        <Mascot id="miau" state={wrong ? 'thinking' : 'happy'} width={118} height={139} />
        <View style={styles.heroText}>
          <Txt variant="heading">{wrong ? 'Quase lá!' : 'Que bom te ver de novo!'}</Txt>
          <Txt>{wrong ? 'Acontece com todo mundo. Vamos tentar outra vez?' : 'Seus buddies estavam com saudade.'}</Txt>
        </View>
      </View>
      <FormField control={control} name="email" label="E-mail" icon="mail" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
      <FormField control={control} name="password" label="Senha" icon="lock" password placeholder="Sua senha" autoCapitalize="none" autoComplete="current-password" textContentType="password" onSubmitEditing={() => submit()} />
      {error ? <InlineError message={error.message} /> : null}
      <Pressable accessibilityRole="link" style={styles.forgot} onPress={() => router.push('/recuperar-senha')}>
        <Txt variant="label" color={colors.greenText}>Esqueci minha senha</Txt>
      </Pressable>
      <Button title={wrong ? 'Tentar de novo' : 'Entrar'} loading={signIn.isPending || signIn.isSuccess} onPress={() => submit()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  heroText: { flex: 1, gap: 6 },
  forgot: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', marginTop: -14, marginBottom: -8 },
  create: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  createText: { fontFamily: fonts.bold },
  createLink: { fontFamily: fonts.black },
});
