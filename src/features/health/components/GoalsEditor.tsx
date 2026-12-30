import { View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { Stepper } from '@/ui/Stepper';

import { GOAL_LIMITS, deriveFatAndCarbs, type Goals } from '../domain/formulas';
import { GoalRow } from './GoalRow';
import { HabitGoalsEditor } from './HabitGoalsEditor';

type Props = {
  value: Goals;
  onChange: (goals: Goals) => void;
  weightKg: number;
  /** Menor meta calórica aceita para esta pessoa. */
  minCalories: number;
};

export function GoalsEditor({ value, onChange, weightKg, minCalories }: Props) {
  const { calories, protein } = GOAL_LIMITS;

  // Carboidrato e gordura acompanham as calorias e a proteína escolhidas.
  const setEnergy = (change: Partial<Pick<Goals, 'calories' | 'proteinG'>>) => {
    const next = { ...value, ...change };
    onChange({ ...next, ...deriveFatAndCarbs({ calories: next.calories, proteinG: next.proteinG, weightKg }) });
  };

  return (
    <View>
      <GoalRow first title="Energia" period="por dia" image={require('@assets/icons/fogo.svg')}>
        <Stepper
          label="Energia" unit="kcal" display={formatNumber(value.calories)} value={value.calories}
          min={minCalories} max={calories.max} step={calories.step} onChange={(v) => setEnergy({ calories: v })}
        />
      </GoalRow>
      <GoalRow title="Proteína" period="por dia" image={require('@assets/icons/ovo.svg')}>
        <Stepper
          label="Proteína" unit="g" display={formatNumber(value.proteinG)} value={value.proteinG}
          min={protein.min} max={protein.max} step={protein.step} onChange={(v) => setEnergy({ proteinG: v })}
        />
      </GoalRow>
      <HabitGoalsEditor first={false} value={value} onChange={onChange} />
    </View>
  );
}
