import type { ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ChoiceCard } from '@/ui/Choice';

import type { GoalMode } from '../domain/types';

type Option = { title: string; hint: string; image: ImageSource | number };

const estimate: Option = { title: 'Quero uma estimativa', hint: 'Calculada com meus dados', image: require('@assets/icons/estrela.svg') };
const none: Option = { title: 'Começar sem metas de calorias', hint: 'Só água e treinos', image: require('@assets/icons/gota.svg') };
const plan = (hint: string): Option => ({ title: 'Já tenho um plano', hint, image: require('@assets/icons/maca.svg') });

const adultOptions: [GoalMode, Option][] = [['plan', plan('Vou informar minhas metas')], ['estimate', estimate]];
const teenOptions: [GoalMode, Option][] = [['plan', plan('Feito com um profissional')], ['none', none]];

type Props = { teen: boolean; value: GoalMode | null; onChange: (mode: GoalMode) => void };

export function GoalModePicker({ teen, value, onChange }: Props) {
  return (
    <View style={styles.list} accessibilityRole="radiogroup">
      {(teen ? teenOptions : adultOptions).map(([mode, option]) => (
        <ChoiceCard key={mode} {...option} selected={value === mode} onPress={() => onChange(mode)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ list: { gap: 12 } });
