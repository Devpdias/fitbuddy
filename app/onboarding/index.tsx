import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SignOutDialog } from '@/features/auth/components/SignOutDialog';
import { TeenNotice } from '@/features/auth/components/TeenNotice';
import { TEEN_NOTICE_ERROR } from '@/features/auth/legal';
import { birthDateError, isTeenText } from '@/features/health/domain/birthDate';
import { SEXES, type Sex } from '@/features/health/domain/types';
import { Mascot } from '@/features/mascots/components/Mascot';
import { StepScreen } from '@/features/onboarding/components/StepScreen';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { usePreferences } from '@/features/profile/hooks/usePreferences';
import { useGoals, useProfile } from '@/features/profile/hooks/useProfile';
import { maskBrDate, parseBrDate } from '@/lib/dates';
import { toAppError } from '@/lib/errors';
import { Bubble } from '@/ui/Bubble';
import { Button } from '@/ui/Button';
import { ChoiceTile } from '@/ui/Choice';
import { Field, InlineError } from '@/ui/Field';
import { Txt } from '@/ui/Txt';

const sexLabel: Record<Sex, string> = { female: 'Feminino', male: 'Masculino' };

export default function AboutYou() {
  const { birthDate, teenNotice, sex, sexUndisclosed, genderIdentity, set, resume } = useOnboardingStore();
  const profile = useProfile().data;
  const name = profile?.displayName.split(' ')[0];
  // Só quem já terminou uma vez, como adolescente, chega aqui com a data no perfil.
  const cameOfAge = Boolean(profile?.birthDate);
  const saved = useGoals(cameOfAge);
  // Sem os dados salvos, refazer o onboarding trocaria o plano e o peso pelos valores iniciais.
  const preferences = usePreferences();
  const missingSaved = cameOfAge && (!saved.data || !preferences.loaded);
  const failure = saved.error ?? preferences.error;
  // Data já salva não muda mais: o banco recusa outra.
  const known = profile?.birthDate ?? birthDate;
  const [typed, setBirth] = useState<string | null>(null);
  const birth = (cameOfAge ? null : typed) ?? (known ? known.split('-').reverse().join('/') : '');
  const [tried, setTried] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const error = birthDateError(birth);
  const teen = isTeenText(birth);
  // Quem aceitou no cadastro não vê o aviso de novo.
  const [accepted] = useState(teenNotice);

  const next = () => {
    setTried(true);
    if (missingSaved || error || (teen ? !teenNotice : !sex && !sexUndisclosed)) return;
    const date = parseBrDate(birth);
    const first = birthDate !== date;
    set({ birthDate: date });
    if (cameOfAge && first && profile) {
      resume({
        goal: profile.goal, activity: profile.activity, heightCm: profile.heightCm,
        weightKg: saved.data?.weightKg ?? null, saved: saved.data,
        genderIdentity: profile.genderIdentity, dietary: preferences.data.dietary,
      });
    }
    router.push('/onboarding/objetivo');
  };

  return (
    <StepScreen step={1} action="Continuar" onNext={next} loading={missingSaved && !failure} disabled={missingSaved} gap={24}>
      <View style={styles.row}>
        <Mascot id="miau" state="motivating" width={92} height={103} />
        <Bubble>{cameOfAge
          ? 'Você já tem 18 anos! Me conta mais um pouquinho para montar suas novas metas?'
          : `Oi, ${name ?? 'tudo bem'}! Me conta um pouquinho sobre você?`}</Bubble>
      </View>
      {missingSaved && failure ? (
        <View style={styles.group}>
          <InlineError message={toAppError(failure).message} />
          <Button kind="secondary" title="Tentar de novo" loading={saved.isFetching} onPress={() => { saved.refetch(); preferences.refetch(); }} />
        </View>
      ) : null}
      <View style={styles.group}>
        <Field
          label="Data de nascimento" icon="calendar" placeholder="dd/mm/aaaa" keyboardType="number-pad" maxLength={10}
          value={birth} onChangeText={(text) => setBirth(maskBrDate(text))} editable={!cameOfAge}
          error={tried || birth.length === 10 ? error : undefined}
        />
        {cameOfAge ? <Txt variant="small">Essa data já está salva e não muda.</Txt> : null}
      </View>
      {teen && !accepted ? (
        <TeenNotice
          accepted={teenNotice} onChange={(value) => set({ teenNotice: value })}
          error={tried && !teenNotice ? TEEN_NOTICE_ERROR : undefined}
        />
      ) : null}
      {teen ? null : (
        <View style={styles.group}>
          <Txt variant="label">Sexo biológico</Txt>
          <Txt variant="small">Usamos só para calcular suas metas de energia.</Txt>
          <View style={styles.options} accessibilityRole="radiogroup">
            {SEXES.map((option) => (
              <ChoiceTile key={option} style={styles.half} title={sexLabel[option]} selected={sex === option} onPress={() => set({ sex: option })} />
            ))}
            <ChoiceTile style={styles.whole} title="Prefiro não informar" selected={sexUndisclosed} onPress={() => set({ sexUndisclosed: true })} />
          </View>
          {tried && !sex && !sexUndisclosed ? <InlineError message="Escolha uma opção para continuar." /> : null}
        </View>
      )}
      <Field
        label="Como você se identifica? (opcional)" icon="user" placeholder="Escreva como preferir" maxLength={60}
        value={genderIdentity} onChangeText={(text) => set({ genderIdentity: text })}
      />
      <Button kind="text" title="Sair da conta" onPress={() => setLeaving(true)} />
      <SignOutDialog visible={leaving} onClose={() => setLeaving(false)} message="Sua conta já existe. Quando voltar, é só entrar e continuar daqui." />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  half: { flexGrow: 1, flexBasis: '45%' },
  whole: { flexBasis: '100%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  group: { gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
});
