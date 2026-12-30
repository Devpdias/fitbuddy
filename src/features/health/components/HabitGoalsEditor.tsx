import { View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { Stepper } from '@/ui/Stepper';

import { GOAL_LIMITS, type HabitGoals } from '../domain/formulas';
import { GoalRow } from './GoalRow';

type Props<T extends HabitGoals> = { value: T; onChange: (goals: T) => void; first?: boolean };

/** Água e treinos: as únicas metas do modo adolescente e o fim da lista de adultos. */
export function HabitGoalsEditor<T extends HabitGoals>({ value, onChange, first = true }: Props<T>) {
  const { waterMl, workouts } = GOAL_LIMITS;
  return (
    <View>
      <GoalRow first={first} title="Água" period="por dia" image={require('@assets/icons/gota.svg')}>
        <Stepper
          label="Água" unit="litros" display={formatNumber(value.waterMl / 1000, 2)} value={value.waterMl}
          min={waterMl.min} max={waterMl.max} step={waterMl.step} onChange={(v) => onChange({ ...value, waterMl: v })}
        />
      </GoalRow>
      <GoalRow title="Treinos" period="por semana" image={require('@assets/icons/halter.svg')}>
        <Stepper
          label="Treinos" unit={value.workoutsPerWeek === 1 ? 'treino' : 'treinos'} display={String(value.workoutsPerWeek)}
          value={value.workoutsPerWeek} min={workouts.min} max={workouts.max} step={workouts.step}
          onChange={(v) => onChange({ ...value, workoutsPerWeek: v })}
        />
      </GoalRow>
    </View>
  );
}
