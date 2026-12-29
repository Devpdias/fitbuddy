import { StyleSheet, View } from 'react-native';

import type { Goals } from '@/features/health/domain/formulas';
import { formatNumber } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';
import { Txt } from '@/ui/Txt';

/** Metas do dia. O consumo entra na fase 2, com o diário de refeições. */
export function GoalsCard({ goals }: { goals: Goals }) {
  const macros = [
    ['Proteína', goals.proteinG, colors.greenAction],
    ['Carboidratos', goals.carbsG, colors.honey],
    ['Gorduras', goals.fatG, colors.coral],
  ] as const;
  return (
    <View style={styles.card}>
      <View>
        <Txt style={styles.label} color={colors.text}>Meta diária</Txt>
        <Txt style={styles.calories} color={colors.text}>{`${formatNumber(goals.calories)} kcal`}</Txt>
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
        {`${formatNumber(goals.waterMl / 1000, goals.waterMl % 1000 ? 2 : 0)} L de água por dia · ${goals.workoutsPerWeek} ${goals.workoutsPerWeek === 1 ? 'treino' : 'treinos'} por semana`}
      </Txt>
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
