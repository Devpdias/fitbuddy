import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { GoalsEditor } from '@/features/health/components/GoalsEditor';
import { HabitGoalsEditor } from '@/features/health/components/HabitGoalsEditor';
import { isTeen } from '@/features/health/domain/birthDate';
import {
  GOAL_LIMITS, NO_ENERGY, basalMetabolicRate, calorieFloor, energyOf, habitsOf, suggestGoals,
  type BodyProfile, type GoalSource, type GoalsDraft,
} from '@/features/health/domain/formulas';
import type { Goal } from '@/features/health/domain/types';
import { goalLabels } from '@/features/health/labels';
import { Mascot } from '@/features/mascots/components/Mascot';
import { useGoals, useProfile, useSaveGoals } from '@/features/profile/hooks/useProfile';
import type { Profile, SavedGoals } from '@/features/profile/services/profileService';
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
  if (profile?.goal && profile.birthDate && saved.data) return <Editor profile={profile} goal={profile.goal} birthDate={profile.birthDate} saved={saved.data} />;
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

type Edition = { goals: GoalsDraft; tracksEnergy: boolean; source: GoalSource };

function Editor({ profile, goal, birthDate, saved }: { profile: Profile; goal: Goal; birthDate: string; saved: SavedGoals }) {
  const save = useSaveGoals();
  const [edited, setEdited] = useState<Edition | null>(null);
  const current = edited ?? {
    goals: { ...saved.habits, ...(saved.energy ?? NO_ENERGY) }, tracksEnergy: saved.energy !== null, source: saved.source,
  };
  const { goals, tracksEnergy, source } = current;

  // Só adultos têm estimativa de calorias.
  const teen = isTeen(birthDate);
  const { sex, heightCm, activity } = profile;
  const body: BodyProfile | null = !teen && sex && heightCm && activity && saved.weightKg
    ? { sex, heightCm, activity, goal, weightKg: saved.weightKg, age: ageOn(birthDate, toIsoDate(new Date())) }
    : null;
  const minCalories = body && source !== 'plan' ? calorieFloor(basalMetabolicRate(body)) : GOAL_LIMITS.calories.min;

  const energy = tracksEnergy ? energyOf(goals) : null;
  const ready = edited !== null && (energy !== null || !tracksEnergy);
  const change = (next: GoalsDraft) => setEdited({ ...current, goals: next, source: source === 'plan' ? 'plan' : 'manual' });
  const label = goalLabels[goal];

  return (
    <Screen
      header={header}
      gap={16}
      footer={
        <>
          {save.error ? <InlineError message={toAppError(save.error).message} /> : null}
          <Button
            title="Salvar metas" disabled={!ready} loading={save.isPending}
            onPress={() => save.mutate({ habits: habitsOf(goals), energy, source }, { onSuccess: () => goBack() })}
          />
        </>
      }
    >
      <View style={styles.goal}>
        <Image source={label.image} style={styles.goalImage} contentFit="contain" />
        <View style={styles.flex}>
          <Txt style={styles.goalLabel} color={colors.text}>Objetivo</Txt>
          <Txt style={styles.goalTitle} color={colors.text}>{label.title}</Txt>
          <Txt variant="small" color={colors.text}>{label.hint}</Txt>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Mudar objetivo" style={styles.change} onPress={() => router.push('/perfil/objetivo')}>
          <Txt variant="label" color={colors.greenText}>Mudar</Txt>
        </Pressable>
      </View>
      {source === 'plan' ? <Txt variant="small">Metas do seu plano. Troque quando ele mudar.</Txt> : null}
      {tracksEnergy
        ? <GoalsEditor value={goals} onChange={change} minCalories={minCalories} weightKg={body?.weightKg} />
        : <HabitGoalsEditor value={goals} onChange={change} />}
      {source === 'plan' ? null : (
        <Button kind="secondary" title="Adicionar meu plano" onPress={() => setEdited({ goals: { ...goals, ...NO_ENERGY }, tracksEnergy: true, source: 'plan' })} />
      )}
      {body ? (
        <Button kind="secondary" title="Recalcular com meus dados" onPress={() => setEdited({ goals: suggestGoals(body), tracksEnergy: true, source: 'suggested' })} />
      ) : null}
      {teen && tracksEnergy ? (
        <Button kind="text" title="Acompanhar só água e treinos" onPress={() => setEdited({ goals: { ...goals, ...NO_ENERGY }, tracksEnergy: false, source: 'manual' })} />
      ) : null}
      <View style={styles.tip}>
        <Mascot id="balu" state="motivating" width={76} height={90} />
        <Bubble>Meta boa é a que cabe na sua vida. Pode ajustar sem culpa.</Bubble>
      </View>
      <Txt variant="small">
        {teen
          ? 'Se tiver alguma condição de saúde ou dúvida, converse com seu responsável e com um profissional.'
          : 'Estimativas para adultos saudáveis. Não substituem a avaliação de um profissional.'}
      </Txt>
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
