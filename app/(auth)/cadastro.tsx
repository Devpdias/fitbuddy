import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';

import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { TeenNotice } from '@/features/auth/components/TeenNotice';
import { signUpSchema, type SignUpForm } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { isTeen, isTeenText } from '@/features/health/domain/birthDate';
import { Mascot } from '@/features/mascots/components/Mascot';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { maskBrDate } from '@/lib/dates';
import { toAppError } from '@/lib/errors';
import { fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Checkbox } from '@/ui/Checkbox';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function SignUp() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', confirmation: '', birthDate: '', accepted: false, teenAccepted: false },
  });
  const password = useWatch({ control, name: 'password' });

  const teen = isTeenText(useWatch({ control, name: 'birthDate' }));

  const signUp = useMutation({
    mutationFn: ({ name, email, password: secret, birthDate, teenAccepted }: SignUpForm) => {
      const teenNotice = isTeen(birthDate) && teenAccepted;
      // Fica só no aparelho, para o onboarding já abrir preenchido. Vem antes do
      // envio porque, com sessão imediata, o onboarding abre antes do onSuccess.
      useOnboardingStore.getState().set({ email, birthDate, teenNotice });
      return authService.signUp({ name, email, password: secret, teenNotice });
    },
    // Com sessão imediata, os guardas de rota já levam ao onboarding.
    onSuccess: (needsConfirmation, form) => {
      if (needsConfirmation) router.replace({ pathname: '/confirme-email', params: { email: form.email } });
    },
  });

  return (
    <Screen
      header={<Header title="Criar conta" onBack={() => goBack('/boas-vindas')} />}
      footer={
        <>
          {signUp.error ? <InlineError message={toAppError(signUp.error).message} /> : null}
          <Button title="Criar conta" loading={signUp.isPending} onPress={handleSubmit((form) => signUp.mutate(form))} />
          <Button kind="text" title="Já tenho conta" onPress={() => router.replace('/entrar')} />
        </>
      }
    >
      <View style={styles.hero}>
        <View style={styles.heroText}>
          <Txt variant="heading">Vamos começar sua jornada</Txt>
          <Txt>Leva menos de dois minutos.</Txt>
        </View>
        <Mascot id="miau" state="celebrating" width={104} height={134} />
      </View>
      <FormField control={control} name="name" label="Como podemos te chamar?" icon="user" autoComplete="given-name" textContentType="givenName" autoCapitalize="words" maxLength={60} />
      <FormField control={control} name="birthDate" label="Data de nascimento" icon="calendar" placeholder="dd/mm/aaaa" keyboardType="number-pad" maxLength={10} mask={maskBrDate} />
      {teen ? (
        <Controller
          control={control}
          name="teenAccepted"
          render={({ field, fieldState }) => <TeenNotice accepted={field.value} onChange={field.onChange} error={fieldState.error?.message} />}
        />
      ) : null}
      <FormField control={control} name="email" label="E-mail" icon="mail" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <View style={styles.password}>
        <FormField control={control} name="password" label="Senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordStrength password={password} />
      </View>
      <FormField control={control} name="confirmation" label="Repita a senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
      <Controller
        control={control}
        name="accepted"
        render={({ field, fieldState }) => (
          <Checkbox
            label="Li e aceito os Termos de uso e a Política de privacidade"
            checked={field.value} onChange={field.onChange} error={fieldState.error?.message}
          >
            Li e aceito os <Link href="/legal/termos" style={styles.link}>Termos de uso</Link> e a{' '}
            <Link href="/legal/privacidade" style={styles.link}>Política de privacidade</Link>
          </Checkbox>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroText: { flex: 1, gap: 6 },
  password: { gap: 8 },
  link: { fontFamily: fonts.extra },
});
