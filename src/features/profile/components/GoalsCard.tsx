import { StyleSheet, View } from 'react-native';

import type { EnergyGoals, HabitGoals } from '@/features/health/domain/formulas';
import { formatNumber } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';
import { Txt } from '@/ui/Txt';

import { usePreferences } from '../hooks/usePreferences';

const liters = (ml: number) => `${formatNumber(ml / 1000, ml % 1000 ? 2 : 0)} L`;
const workouts = (n: number) => `${n} ${n === 1 ? 'treino' : 'treinos'}`;

/** Metas do dia. O consumo entra na fase 2, com o diário de refeições. */
export function GoalsCard({ habits, energy, estimated }: { habits: HabitGoals; energy: EnergyGoals | null; estimated: boolean }) {
  const { data: preferences, loaded } = usePreferences();
  // Quem escondeu as calorias não deve vê-las enquanto a preferência carrega ou se ela falhar.
  const showCalories = preferences.showCalories && loaded;
  if (!energy) {
    return (
      <View style={[styles.card, styles.row]}>
        <Habit name="Água por dia" value={liters(habits.waterMl)} />
        <Habit name="Por semana" value={workouts(habits.workoutsPerWeek)} />
      </View>
    );
  }
  const macros = [
    ['Proteína', energy.proteinG, colors.greenAction],
    ['Carboidratos', energy.carbsG, colors.honey],
    ['Gorduras', energy.fatG, colors.coral],
  ] as const;
  return (
    <View style={styles.card}>
      <View>
        <Txt style={styles.label} color={colors.text}>Meta diária</Txt>
        {showCalories ? <Txt style={styles.calories} color={colors.text}>{`${formatNumber(energy.calories)} kcal`}</Txt> : null}
      </View>
      <View style={styles.row}>
        {macros.map(([name, grams, color]) => (
          <View key={name} style={styles.macro} accessible accessibilityLabel={`${name}: ${grams} gramas`}>
            <View style={styles.name}>
              <View style={[styles.dot, { backgroundColor: color }]} />
              <Txt style={styles.macroName} color={colors.text} numberOfLines={1}>{name}</Txt>
            </View>
            <Txt style={styles.grams} color={colors.text}>{`${formatNumber(grams)} g`}</Txt>
          </View>
        ))}
      </View>
      <Txt style={styles.extra} color={colors.text}>
        {`${liters(habits.waterMl)} de água por dia · ${workouts(habits.workoutsPerWeek)} por semana`}
      </Txt>
      <Txt style={styles.extra} color={colors.text}>
        {estimated ? 'Metas estimadas. O correto é confirmar com um nutricionista.' : 'Confirme suas metas com um nutricionista.'}
      </Txt>
    </View>
  );
}

function Habit({ name, value }: { name: string; value: string }) {
  return (
    <View style={styles.macro} accessible>
      <Txt style={styles.label} color={colors.text}>{name}</Txt>
      <Txt style={styles.calories} color={colors.text}>{value}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.greenLeaf, borderRadius: radius.card, padding: 18, gap: 16 },
  label: { fontFamily: fonts.bold, fontSize: 14 },
  calories: { fontFamily: fonts.title, fontSize: 29, lineHeight: 34 },
  row: { flexDirection: 'row', gap: 12 },
  macro: { flex: 1, gap: 2 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  macroName: { fontFamily: fonts.extra, fontSize: 13, lineHeight: 18, flexShrink: 1 },
  grams: { fontFamily: fonts.title, fontSize: 19, lineHeight: 23 },
  extra: { fontSize: 14, lineHeight: 19 },
});
