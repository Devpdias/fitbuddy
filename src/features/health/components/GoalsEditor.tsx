import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { colors } from '@/theme/tokens';
import { Stepper } from '@/ui/Stepper';
import { Txt } from '@/ui/Txt';

import { GOAL_LIMITS, deriveFatAndCarbs, type Goals } from '../domain/formulas';

type Props = {
  value: Goals;
  onChange: (goals: Goals) => void;
  weightKg: number;
  /** Menor meta calórica aceita para esta pessoa. */
  minCalories: number;
};

export function GoalsEditor({ value, onChange, weightKg, minCalories }: Props) {
  const { calories, protein, waterMl, workouts } = GOAL_LIMITS;

  // Carboidrato e gordura acompanham as calorias e a proteína escolhidas.
  const setEnergy = (change: Partial<Pick<Goals, 'calories' | 'proteinG'>>) => {
    const next = { ...value, ...change };
    onChange({ ...next, ...deriveFatAndCarbs({ calories: next.calories, proteinG: next.proteinG, weightKg }) });
  };

  return (
    <View>
      <Row first title="Energia" period="por dia" image={require('@assets/icons/fogo.svg')}>
        <Stepper
          label="Energia" unit="kcal" display={formatNumber(value.calories)} value={value.calories}
          min={minCalories} max={calories.max} step={calories.step} onChange={(v) => setEnergy({ calories: v })}
        />
      </Row>
      <Row title="Proteína" period="por dia" image={require('@assets/icons/ovo.svg')}>
        <Stepper
          label="Proteína" unit="g" display={formatNumber(value.proteinG)} value={value.proteinG}
          min={protein.min} max={protein.max} step={protein.step} onChange={(v) => setEnergy({ proteinG: v })}
        />
      </Row>
      <Row title="Água" period="por dia" image={require('@assets/icons/gota.svg')}>
        <Stepper
          label="Água" unit="litros" display={formatNumber(value.waterMl / 1000, 2)} value={value.waterMl}
          min={waterMl.min} max={waterMl.max} step={waterMl.step} onChange={(v) => onChange({ ...value, waterMl: v })}
        />
      </Row>
      <Row title="Treinos" period="por semana" image={require('@assets/icons/halter.svg')}>
        <Stepper
          label="Treinos" unit={value.workoutsPerWeek === 1 ? 'treino' : 'treinos'} display={String(value.workoutsPerWeek)}
          value={value.workoutsPerWeek} min={workouts.min} max={workouts.max} step={workouts.step}
          onChange={(v) => onChange({ ...value, workoutsPerWeek: v })}
        />
      </Row>
    </View>
  );
}

type RowProps = { title: string; period: string; image: ImageSource | number; first?: boolean; children: ReactNode };

function Row({ title, period, image, first = false, children }: RowProps) {
  return (
    <View style={[styles.row, !first && styles.line]}>
      <View style={styles.icon}><Image source={image} style={styles.image} contentFit="contain" /></View>
      <View style={styles.flex}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="small">{period}</Txt>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  line: { borderTopWidth: 1.5, borderColor: colors.line },
  icon: { width: 50, height: 50, borderRadius: 17, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  image: { width: 35, height: 35 },
});
