import type { ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ChoiceCard } from '@/ui/Choice';
import { Txt } from '@/ui/Txt';

import { TEEN_CALORIE_FLOOR } from '../domain/formulas';
import type { GoalMode } from '../domain/types';
import { TeenPlanUnavailable } from './TeenPlan';

type Option = { title: string; hint: string; image: ImageSource | number };

const estimate: Option = { title: 'Quero uma estimativa', hint: 'Calculada com meus dados', image: require('@assets/icons/estrela.svg') };
const none: Option = { title: 'Começar sem metas de calorias', hint: 'Só água e treinos', image: require('@assets/icons/gota.svg') };
const plan = (hint: string): Option => ({ title: 'Já tenho um plano', hint, image: require('@assets/icons/maca.svg') });

const adultOptions: [GoalMode, Option][] = [['plan', plan('Vou informar minhas metas')], ['estimate', estimate]];
const teenOptions: [GoalMode, Option][] = [['plan', plan('Feito com um profissional')], ['none', none]];

type Props = {
  teen: boolean;
  /** Adulto informou sexo, altura e peso. */
  canEstimate: boolean;
  /** Menor meta de calorias dos 13 aos 17. null = o plano próprio ainda não é oferecido. */
  teenFloor?: number | null;
  value: GoalMode | null;
  onChange: (mode: GoalMode) => void;
};

export function GoalModePicker({ teen, canEstimate, teenFloor = TEEN_CALORIE_FLOOR, value, onChange }: Props) {
  const offered = (mode: GoalMode) => (mode === 'estimate' ? canEstimate : mode !== 'plan' || !teen || teenFloor !== null);
  return (
    <View style={styles.wrap}>
      <View style={styles.list} accessibilityRole="radiogroup">
        {(teen ? teenOptions : adultOptions).filter(([mode]) => offered(mode)).map(([mode, option]) => (
          <ChoiceCard key={mode} {...option} selected={value === mode} onPress={() => onChange(mode)} />
        ))}
      </View>
      {teen && !offered('plan') ? <TeenPlanUnavailable /> : null}
      {!teen && !canEstimate ? (
        <Txt variant="small">Para fazer uma estimativa, precisamos do seu sexo biológico, da altura e do peso. Se quiser, volte e informe.</Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { gap: 10 }, list: { gap: 12 } });
