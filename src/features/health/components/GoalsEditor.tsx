import type { ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { Button } from '@/ui/Button';
import { NumberStepper } from '@/ui/Stepper';
import { Txt } from '@/ui/Txt';

import {
  GOAL_LIMITS, deriveFatAndCarbs, energyOf, goalsDisagree, macroCalories, type EnergyDraft, type GoalsDraft,
} from '../domain/formulas';
import { GoalRow } from './GoalRow';
import { HabitGoalsEditor } from './HabitGoalsEditor';

type Props = {
  value: GoalsDraft;
  onChange: (goals: GoalsDraft) => void;
  /** Menor meta calórica aceita para esta pessoa. */
  minCalories: number;
  /** Com o peso, dá para ajustar os macros pela fórmula de adultos. */
  weightKg?: number;
};

type Row = { key: keyof EnergyDraft; title: string; unit: string; image: ImageSource | number; limits: { min: number; max: number; step: number } };

const rows: Row[] = [
  { key: 'calories', title: 'Energia', unit: 'kcal', image: require('@assets/icons/fogo.svg'), limits: GOAL_LIMITS.calories },
  { key: 'proteinG', title: 'Proteína', unit: 'g', image: require('@assets/icons/ovo.svg'), limits: GOAL_LIMITS.protein },
  { key: 'carbsG', title: 'Carboidratos', unit: 'g', image: require('@assets/icons/arroz.svg'), limits: GOAL_LIMITS.carbs },
  { key: 'fatG', title: 'Gorduras', unit: 'g', image: require('@assets/icons/castanha.svg'), limits: GOAL_LIMITS.fat },
];

export function GoalsEditor({ value, onChange, minCalories, weightKg }: Props) {
  const energy = energyOf(value);
  const disagree = energy !== null && goalsDisagree(energy);
  return (
    <View>
      {rows.map(({ key, title, unit, image, limits }, index) => (
        <GoalRow key={key} first={index === 0} title={title} period="por dia" image={image}>
          <NumberStepper
            label={title} unit={unit} value={value[key]} {...limits} min={key === 'calories' ? minCalories : limits.min}
            onChange={(next) => onChange({ ...value, [key]: next })}
          />
        </GoalRow>
      ))}
      {disagree ? (
        <View style={styles.notice}>
          <Txt variant="small">
            {`Os macros somam ${formatNumber(macroCalories(energy))} kcal, diferente da sua meta de energia. Pode salvar assim mesmo.`}
          </Txt>
          {weightKg ? (
            <Button kind="text" title="Ajustar carboidratos e gorduras" onPress={() => onChange({ ...value, ...deriveFatAndCarbs({ ...energy, weightKg }) })} />
          ) : null}
        </View>
      ) : null}
      <HabitGoalsEditor first={false} value={value} onChange={onChange} />
    </View>
  );
}

const styles = StyleSheet.create({ notice: { paddingBottom: 12, gap: 4 } });
