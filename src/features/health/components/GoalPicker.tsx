import { StyleSheet, View } from 'react-native';

import { ChoiceCard } from '@/ui/Choice';

import { GOALS, TEEN_GOALS, type Goal } from '../domain/types';
import { goalLabels } from '../labels';

type Props = { value: Goal | null; onChange: (goal: Goal) => void; teen: boolean };

export function GoalPicker({ value, onChange, teen }: Props) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {(teen ? TEEN_GOALS : GOALS).map((goal) => (
        <ChoiceCard key={goal} {...goalLabels[goal]} selected={value === goal} onPress={() => onChange(goal)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: 12 } });
