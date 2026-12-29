import { StyleSheet, View } from 'react-native';

import { ChoiceCard } from '@/ui/Choice';

import { GOALS, type Goal } from '../domain/types';
import { goalLabels } from '../labels';

export function GoalPicker({ value, onChange }: { value: Goal | null; onChange: (goal: Goal) => void }) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {GOALS.map((goal) => (
        <ChoiceCard key={goal} {...goalLabels[goal]} selected={value === goal} onPress={() => onChange(goal)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: 12 } });
