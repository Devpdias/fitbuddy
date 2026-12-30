import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, StyleSheet, View } from 'react-native';

import { PasswordStrength } from '@/features/auth/components/PasswordStrength';
import { signUpSchema, type SignUpForm } from '@/features/auth/schemas';
import { authService } from '@/features/auth/services/authService';
import { Mascot } from '@/features/mascots/components/Mascot';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { maskBrDate } from '@/lib/dates';
import { toAppError } from '@/lib/errors';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { Icon } from '@/ui/Icon';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function SignUp() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(signUpSchema),
    defaultValues: { name: '', email: '', password: '', birthDate: '', accepted: false },
  });
  const password = useWatch({ control, name: 'password' });

  const signUp = useMutation({
    mutationFn: ({ name, email, password: secret, birthDate }: SignUpForm) => {
      // Fica só no aparelho, para o onboarding já abrir preenchido. Vem antes do
      // envio porque, com sessão imediata, o onboarding abre antes do onSuccess.
      useOnboardingStore.getState().set({ birthDate });
      return authService.signUp({ name, email, password: secret });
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
      <FormField control={control} name="email" label="E-mail" icon="mail" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" />
      <View style={styles.password}>
        <FormField control={control} name="password" label="Senha" icon="lock" password autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" />
        <PasswordStrength password={password} />
      </View>
      <Controller
        control={control}
        name="accepted"
        render={({ field, fieldState }) => (
          <View style={styles.terms}>
            <View style={styles.termsRow}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: field.value }}
                accessibilityLabel="Li e aceito os Termos de uso e a Política de privacidade"
                hitSlop={10}
                onPress={() => field.onChange(!field.value)}
                style={[styles.box, field.value && styles.boxOn]}
              >
                {field.value ? <Icon name="check" size={18} color={colors.white} strokeWidth={3.4} /> : null}
              </Pressable>
              <Txt style={styles.termsText} color={colors.text}>
                Li e aceito os <Link href="/legal/termos" style={styles.link}>Termos de uso</Link> e a{' '}
                <Link href="/legal/privacidade" style={styles.link}>Política de privacidade</Link>
              </Txt>
            </View>
            {fieldState.error ? <InlineError message={fieldState.error.message ?? ''} /> : null}
          </View>
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  heroText: { flex: 1, gap: 6 },
  password: { gap: 8 },
  terms: { gap: 6 },
  termsRow: { flexDirection: 'row', gap: 12, minHeight: 44 },
  termsText: { flex: 1, fontSize: 15, lineHeight: 20 },
  link: { fontFamily: fonts.extra },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.control, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.greenAction, backgroundColor: colors.greenAction },
});
