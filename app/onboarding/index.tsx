import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { SEXES, type Sex } from '@/features/health/domain/types';
import { Mascot } from '@/features/mascots/components/Mascot';
import { StepScreen } from '@/features/onboarding/components/StepScreen';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { useProfile } from '@/features/profile/hooks/useProfile';
import { ageOn, maskBrDate, parseBrDate, toIsoDate } from '@/lib/dates';
import { Bubble } from '@/ui/Bubble';
import { ChoiceTile } from '@/ui/Choice';
import { Field, InlineError } from '@/ui/Field';
import { Txt } from '@/ui/Txt';

const sexLabel: Record<Sex, string> = { female: 'Feminino', male: 'Masculino' };
const MIN_AGE = 18;

function birthError(text: string): string | undefined {
  const date = parseBrDate(text);
  if (!date) return 'Digite uma data válida, como 14/03/1999.';
  const age = ageOn(date, toIsoDate(new Date()));
  if (age > 119 || age < 0) return 'Confira o ano de nascimento.';
  if (age < MIN_AGE) return 'Por enquanto, o FitBuddy é só para maiores de 18 anos.';
  return undefined;
}

export default function AboutYou() {
  const { birthDate, sex, genderIdentity, set } = useOnboardingStore();
  const name = useProfile().data?.displayName.split(' ')[0];
  const [birth, setBirth] = useState(birthDate ? birthDate.split('-').reverse().join('/') : '');
  const [tried, setTried] = useState(false);
  const error = birthError(birth);

  const next = () => {
    setTried(true);
    if (error || !sex) return;
    set({ birthDate: parseBrDate(birth) });
    router.push('/onboarding/objetivo');
  };

  return (
    <StepScreen step={1} action="Continuar" onNext={next} gap={24}>
      <View style={styles.row}>
        <Mascot id="miau" state="motivating" width={92} height={103} />
        <Bubble>{`Oi, ${name ?? 'tudo bem'}! Me conta um pouquinho sobre você?`}</Bubble>
      </View>
      <Field
        label="Data de nascimento" icon="calendar" placeholder="dd/mm/aaaa" keyboardType="number-pad" maxLength={10}
        value={birth} onChangeText={(text) => setBirth(maskBrDate(text))}
        error={tried || birth.length === 10 ? error : undefined}
      />
      <View style={styles.group}>
        <Txt variant="label">Sexo biológico</Txt>
        <Txt variant="small">Usamos só para calcular suas metas de energia.</Txt>
        <View style={styles.options} accessibilityRole="radiogroup">
          {SEXES.map((option) => (
            <ChoiceTile key={option} style={styles.flex} title={sexLabel[option]} selected={sex === option} onPress={() => set({ sex: option })} />
          ))}
        </View>
        {tried && !sex ? <InlineError message="Escolha uma opção para continuar." /> : null}
      </View>
      <Field
        label="Como você se identifica? (opcional)" icon="user" placeholder="Escreva como preferir" maxLength={60}
        value={genderIdentity} onChangeText={(text) => set({ genderIdentity: text })}
      />
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  group: { gap: 8 },
  options: { flexDirection: 'row', gap: 10 },
});
