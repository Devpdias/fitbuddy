import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { GoalsEditor } from '@/features/health/components/GoalsEditor';
import { basalMetabolicRate, calorieFloor, suggestGoals, type Goals } from '@/features/health/domain/formulas';
import { goalLabels } from '@/features/health/labels';
import { Mascot } from '@/features/mascots/components/Mascot';
import { useGoals, useProfile, useSaveGoals } from '@/features/profile/hooks/useProfile';
import { ageOn, toIsoDate } from '@/lib/dates';
import { toAppError } from '@/lib/errors';
import { colors, fonts, radius } from '@/theme/tokens';
import { Bubble } from '@/ui/Bubble';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function PersonalGoals() {
  const profile = useProfile().data;
  const saved = useGoals();
  const save = useSaveGoals();
  const [edited, setEdited] = useState<Goals | null>(null);
  const header = <Header title="Metas pessoais" onBack={() => goBack()} />;

  if (!profile?.birthDate || !profile.sex || !profile.heightCm || !profile.activity || !profile.goal || !saved.data) {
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

  const { weightKg } = saved.data;
  const body = {
    sex: profile.sex, heightCm: profile.heightCm, activity: profile.activity, goal: profile.goal, weightKg,
    age: ageOn(profile.birthDate, toIsoDate(new Date())),
  };
  const goal = goalLabels[profile.goal];

  return (
    <Screen
      header={header}
      gap={16}
      footer={
        <>
          {save.error ? <InlineError message={toAppError(save.error).message} /> : null}
          <Button title="Salvar metas" disabled={!edited} loading={save.isPending} onPress={() => edited && save.mutate(edited, { onSuccess: () => goBack() })} />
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
      <GoalsEditor value={edited ?? saved.data.goals} onChange={setEdited} weightKg={weightKg} minCalories={calorieFloor(basalMetabolicRate(body))} />
      <Button kind="secondary" title="Recalcular com meus dados" onPress={() => setEdited(suggestGoals(body))} />
      <View style={styles.tip}>
        <Mascot id="balu" state="motivating" width={76} height={90} />
        <Bubble>Meta boa é a que cabe na sua vida. Pode ajustar sem culpa.</Bubble>
      </View>
      <Txt variant="small">Estimativas para adultos saudáveis. Não substituem a avaliação de um profissional.</Txt>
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
