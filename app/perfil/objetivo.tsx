import { useState } from 'react';

import { GoalPicker } from '@/features/health/components/GoalPicker';
import { isTeen } from '@/features/health/domain/birthDate';
import type { Goal } from '@/features/health/domain/types';
import { useProfile, useUpdateGoal } from '@/features/profile/hooks/useProfile';
import { toAppError } from '@/lib/errors';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Header, Screen, goBack } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

export default function ChangeGoal() {
  const profile = useProfile().data;
  const current = profile?.goal ?? null;
  const [choice, setChoice] = useState<Goal | null>(null);
  const update = useUpdateGoal();
  const goal = choice ?? current;

  return (
    <Screen
      header={<Header title="Objetivo" onBack={() => goBack()} />}
      footer={
        <>
          {update.error ? <InlineError message={toAppError(update.error).message} /> : null}
          <Button title="Salvar objetivo" disabled={!goal || goal === current} loading={update.isPending} onPress={() => goal && update.mutate(goal, { onSuccess: () => goBack() })} />
        </>
      }
    >
      <Txt>Suas metas atuais continuam valendo. Você pode ajustá-las quando quiser.</Txt>
      <GoalPicker teen={isTeen(profile?.birthDate)} value={goal} onChange={setChoice} />
    </Screen>
  );
}
