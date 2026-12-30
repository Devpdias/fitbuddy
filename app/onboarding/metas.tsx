import { Redirect, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { GoalModePicker } from '@/features/health/components/GoalModePicker';
import { GoalsEditor } from '@/features/health/components/GoalsEditor';
import { HabitGoalsEditor } from '@/features/health/components/HabitGoalsEditor';
import { GOAL_LIMITS, basalMetabolicRate, calorieFloor } from '@/features/health/domain/formulas';
import { Mascot } from '@/features/mascots/components/Mascot';
import { StepScreen, StepTitle } from '@/features/onboarding/components/StepScreen';
import {
  DIETARY_PREFERENCES, goalSetOf, goalsDraftOf, isComplete, isTeenComplete, useOnboardingStore, type DietaryPreference,
} from '@/features/onboarding/onboardingStore';
import { ageOn, toIsoDate } from '@/lib/dates';
import { Bubble } from '@/ui/Bubble';
import { ChoiceTile } from '@/ui/Choice';
import { Txt } from '@/ui/Txt';

const dietaryLabel: Record<DietaryPreference, string> = {
  vegetarian: 'Vegetariana', vegan: 'Vegana', lactose_free: 'Sem lactose', gluten_free: 'Sem glúten',
};

export default function GoalsStep() {
  const draft = useOnboardingStore();
  const adult = isComplete(draft);
  if (!adult && !isTeenComplete(draft)) return <Redirect href="/onboarding" />;

  const { dietary, goalMode, set } = draft;
  const goals = goalsDraftOf(draft);
  const toggle = (item: DietaryPreference) =>
    set({ dietary: dietary.includes(item) ? dietary.filter((d) => d !== item) : [...dietary, item] });
  // O piso calculado vale para a estimativa. O plano da pessoa segue só o limite geral.
  const minCalories = adult && goalMode === 'estimate'
    ? calorieFloor(basalMetabolicRate({ ...draft, age: ageOn(draft.birthDate, toIsoDate(new Date())) }))
    : GOAL_LIMITS.calories.min;

  return (
    <StepScreen step={4} action="Combinado!" disabled={!goalSetOf(draft)} onBack={router.back} onNext={() => router.push('/onboarding/buddy')}>
      <StepTitle title="Suas metas" hint="Escolha como quer começar. Dá para mudar depois." />
      <GoalModePicker teen={!adult} value={goalMode} onChange={(mode) => set({ goalMode: mode })} />
      {goals && goalMode === 'none' ? <HabitGoalsEditor value={goals} onChange={draft.setGoals} /> : null}
      {goals && goalMode !== 'none' ? (
        <GoalsEditor key={goalMode} value={goals} onChange={draft.setGoals} minCalories={minCalories} weightKg={adult ? draft.weightKg : undefined} />
      ) : null}
      <View style={styles.row}>
        <Mascot id="nino" width={84} height={99} />
        <Bubble>Metas são um guia, não uma prova. Se um dia sair diferente, tudo bem.</Bubble>
      </View>
      <View style={styles.group}>
        <Txt variant="label">Alguma preferência alimentar? (opcional)</Txt>
        <View style={styles.chips}>
          {DIETARY_PREFERENCES.map((item) => (
            <ChoiceTile key={item} role="checkbox" style={styles.chip} title={dietaryLabel[item]} selected={dietary.includes(item)} onPress={() => toggle(item)} />
          ))}
        </View>
      </View>
      <Txt variant="small">
        {adult
          ? 'Valores para adultos saudáveis. Não substituem a avaliação de um profissional. Se tem alguma condição de saúde, está grávida ou amamentando, defina as metas com quem te acompanha.'
          : 'Sugestões gerais. Se você tem alguma condição de saúde ou dúvida, converse com seu responsável e com um profissional.'}
      </Txt>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  group: { gap: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { flexGrow: 1, flexBasis: '45%', minHeight: 48 },
});
