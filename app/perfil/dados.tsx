import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';

import { isTeen } from '@/features/health/domain/birthDate';
import type { Sex } from '@/features/health/domain/types';
import { BuddyPicker } from '@/features/mascots/components/BuddyPicker';
import { QueryState } from '@/features/profile/components/QueryState';
import { profileFormSchema, toBrDate } from '@/features/profile/domain/forms';
import { useGoals, useProfile, useUpdateProfile } from '@/features/profile/hooks/useProfile';
import type { Profile, SavedGoals } from '@/features/profile/services/profileService';
import { toAppError } from '@/lib/errors';
import { formatNumber } from '@/lib/format';
import { Button } from '@/ui/Button';
import { ChoiceTile } from '@/ui/Choice';
import { InlineError } from '@/ui/Field';
import { FormField } from '@/ui/FormField';
import { ListRow } from '@/ui/ListRow';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

const header = <Header title="Seus dados" onBack={() => goBack()} />;

export default function PersonalData() {
  const profile = useProfile();
  const goals = useGoals();
  if (profile.data && goals.data) return <Editor profile={profile.data} saved={goals.data} />;

  const retry = () => {
    if (!profile.data) profile.refetch();
    if (!goals.data) goals.refetch();
  };
  return <Screen header={header}><QueryState error={profile.error ?? goals.error} onRetry={retry} /></Screen>;
}

const SEX_OPTIONS: { value: Sex | null; title: string }[] = [
  { value: 'female', title: 'Feminino' },
  { value: 'male', title: 'Masculino' },
  { value: null, title: 'Prefiro não informar' },
];

function Editor({ profile, saved }: { profile: Profile; saved: SavedGoals }) {
  const save = useUpdateProfile();
  const teen = isTeen(profile.birthDate);
  // A estimativa de energia só existe para adultos.
  const bodyInUse = !teen && saved.source !== 'plan';
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(profileFormSchema({ bodyInUse, hasWeight: saved.weightKg !== null })),
    defaultValues: {
      displayName: profile.displayName,
      heightCm: profile.heightCm === null ? '' : formatNumber(profile.heightCm, Number.isInteger(profile.heightCm) ? 0 : 1),
      weightKg: saved.weightKg === null ? '' : formatNumber(saved.weightKg, 1),
      sex: profile.sex,
      genderIdentity: profile.genderIdentity ?? '',
    },
  });
  const submit = handleSubmit((form) =>
    save.mutate({ ...form, weightKg: form.weightKg === saved.weightKg ? null : form.weightKg }, { onSuccess: () => { AccessibilityInfo.announceForAccessibility('Dados salvos.'); goBack(); } }),
  );

  return (
    <Screen
      header={header}
      footer={
        <>
          {save.error ? <InlineError message={toAppError(save.error).message} /> : null}
          <Button title="Salvar" loading={save.isPending} onPress={submit} />
        </>
      }
    >
      <BuddyPicker />
      <FormField control={control} name="displayName" label="Nome" icon="user" autoCapitalize="words" autoComplete="given-name" textContentType="givenName" maxLength={60} />
      <View style={styles.group}>
        <View style={styles.pair}>
          <View style={styles.flex}>
            <FormField control={control} name="heightCm" label="Altura" suffix="cm" keyboardType="decimal-pad" maxLength={6} />
          </View>
          <View style={styles.flex}>
            <FormField control={control} name="weightKg" label="Peso" suffix="kg" keyboardType="decimal-pad" maxLength={6} />
          </View>
        </View>
        {bodyInUse ? null : <Txt variant="small">Altura e peso são opcionais.</Txt>}
        <Txt variant="small">Suas metas não mudam sozinhas. Para ajustar, abra Metas pessoais.</Txt>
      </View>
      {teen ? null : (
        <Controller
          control={control}
          name="sex"
          render={({ field, fieldState }) => (
            <View style={styles.group}>
              <Txt variant="label">Sexo biológico</Txt>
              <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Sexo biológico">
                {SEX_OPTIONS.filter(({ value }) => value !== null || !bodyInUse).map(({ value, title }) => (
                  <ChoiceTile key={title} style={value ? styles.half : styles.whole} title={title} selected={field.value === value} onPress={() => field.onChange(value)} />
                ))}
              </View>
              {fieldState.error?.message ? <InlineError message={fieldState.error.message} /> : null}
            </View>
          )}
        />
      )}
      <FormField control={control} name="genderIdentity" label="Como você se identifica? (opcional)" icon="user" placeholder="Escreva como preferir" maxLength={60} />
      {profile.birthDate ? <ListRow first icon="calendar" title="Data de nascimento" value={toBrDate(profile.birthDate)} /> : null}
      <Txt variant="small">Só você vê esses dados.</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  group: { gap: 8 },
  pair: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  half: { flexGrow: 1, flexBasis: '45%' },
  whole: { flexBasis: '100%' },
});
