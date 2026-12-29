import { router } from 'expo-router';

import { GoalPicker } from '@/features/health/components/GoalPicker';
import { StepScreen, StepTitle } from '@/features/onboarding/components/StepScreen';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';

export default function GoalStep() {
  const { goal, set } = useOnboardingStore();
  return (
    <StepScreen step={2} action="Continuar" gap={22} disabled={!goal} onBack={router.back} onNext={() => router.push('/onboarding/medidas')}>
      <StepTitle title="O que te traz aqui?" hint="Dá para mudar quando quiser." />
      <GoalPicker value={goal} onChange={(value) => set({ goal: value })} />
    </StepScreen>
  );
}
