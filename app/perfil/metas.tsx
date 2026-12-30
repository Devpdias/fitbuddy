import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { GoalsEditor } from '@/features/health/components/GoalsEditor';
import { HabitGoalsEditor } from '@/features/health/components/HabitGoalsEditor';
import {
  basalMetabolicRate, calorieFloor, suggestGoals, suggestHabitGoals, type BodyProfile, type Goals, type HabitGoals,
} from '@/features/health/domain/formulas';
import type { ActivityLevel, Goal } from '@/features/health/domain/types';
import { goalLabels } from '@/features/health/labels';
import { Mascot } from '@/features/mascots/components/Mascot';
import { useGoals, useProfile, useSaveGoals, useSaveHabitGoals } from '@/features/profile/hooks/useProfile';
import { ageOn, toIsoDate } from '@/lib/dates';
import { toAppError } from '@/lib/errors';
import { colors, fonts, radius } from '@/theme/tokens';
import { Bubble } from '@/ui/Bubble';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

const header = <Header title="Metas pessoais" onBack={() => goBack()} />;

export default function PersonalGoals() {
  const profile = useProfile().data;
  const saved = useGoals();

  if (profile?.goal && profile.activity && saved.data) {
    const { goal, activity, birthDate, sex, heightCm } = profile;
    if (saved.data.kind === 'teen') return <TeenGoals saved={saved.data.goals} goal={goal} activity={activity} />;
    if (birthDate && sex && heightCm) {
      const age = ageOn(birthDate, toIsoDate(new Date()));
      return <AdultGoals saved={saved.data.goals} body={{ sex, heightCm, activity, goal, age, weightKg: saved.data.weightKg }} />;
    }
  }
  return (
    <Screen header={header}>
      {saved.error ? (
        <>
          <InlineError message={toAppError(saved.error).message} />
          <Button kind="secondary" title="Tentar de novo" onPress={() => saved.refetch()} />
        </>
      ) : <ActivityIndicator color={colors.greenAction} size="large" />}
    </Screen>
  );
}

function AdultGoals({ saved, body }: { saved: Goals; body: BodyProfile }) {
  const save = useSaveGoals();
  const [edited, setEdited] = useState<Goals | null>(null);
  return (
    <GoalsLayout
      goal={body.goal} edited={edited !== null} saving={save.isPending} error={save.error}
      onSave={() => edited && save.mutate(edited, { onSuccess: () => goBack() })}
      onRecalculate={() => setEdited(suggestGoals(body))}
      note="Estimativas para adultos saudáveis. Não substituem a avaliação de um profissional."
    >
      <GoalsEditor value={edited ?? saved} onChange={setEdited} weightKg={body.weightKg} minCalories={calorieFloor(basalMetabolicRate(body))} />
    </GoalsLayout>
  );
}

/** Dos 13 aos 17: só água e treinos. */
function TeenGoals({ saved, goal, activity }: { saved: HabitGoals; goal: Goal; activity: ActivityLevel }) {
  const save = useSaveHabitGoals();
  const [edited, setEdited] = useState<HabitGoals | null>(null);
  return (
    <GoalsLayout
      goal={goal} edited={edited !== null} saving={save.isPending} error={save.error}
      onSave={() => edited && save.mutate(edited, { onSuccess: () => goBack() })}
      onRecalculate={() => setEdited(suggestHabitGoals(activity))}
      note="Sugestões gerais. Se tiver alguma condição de saúde ou dúvida, converse com seu responsável e com um profissional."
    >
      <HabitGoalsEditor value={edited ?? saved} onChange={setEdited} />
    </GoalsLayout>
  );
}

type LayoutProps = {
  goal: Goal;
  edited: boolean;
  saving: boolean;
  error: unknown;
  note: string;
  onSave: () => void;
  onRecalculate: () => void;
  children: ReactNode;
};

function GoalsLayout({ goal: goalId, edited, saving, error, note, onSave, onRecalculate, children }: LayoutProps) {
  const goal = goalLabels[goalId];
  return (
    <Screen
      header={header}
      gap={16}
      footer={
        <>
          {error ? <InlineError message={toAppError(error).message} /> : null}
          <Button title="Salvar metas" disabled={!edited} loading={saving} onPress={onSave} />
        </>
      }
    >
      <View style={styles.goal}>
        <Image source={goal.image} style={styles.goalImage} contentFit="contain" />
        <View style={styles.flex}>
          <Txt style={styles.goalLabel} color={colors.text}>Objetivo</Txt>
          <Txt style={styles.goalTitle} color={colors.text}>{goal.title}</Txt>
          <Txt variant="small" color={colors.text}>{goal.hint}</Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mudar objetivo" style={styles.change} onPress={() => router.push('/perfil/objetivo')}>
          <Txt variant="label" color={colors.greenText}>Mudar</Txt>
        </Pressable>
      </View>
      {children}
      <Button kind="secondary" title="Recalcular com meus dados" onPress={onRecalculate} />
      <View style={styles.tip}>
        <Mascot id="balu" state="motivating" width={76} height={90} />
        <Bubble>Meta boa é a que cabe na sua vida. Pode ajustar sem culpa.</Bubble>
      </View>
      <Txt variant="small">{note}</Txt>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 1 },
  goal: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.greenLeaf, borderRadius: radius.card, paddingVertical: 16, paddingHorizontal: 18 },
  goalImage: { width: 54, height: 54 },
  goalLabel: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 19 },
  goalTitle: { fontFamily: fonts.title, fontSize: 21, lineHeight: 25 },
  change: { minHeight: 44, justifyContent: 'center' },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 16 },
});
