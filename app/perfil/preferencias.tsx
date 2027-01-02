import { StyleSheet, View } from 'react-native';

import { DIETARY_PREFERENCES, type DietaryPreference } from '@/features/health/domain/types';
import { dietaryLabels } from '@/features/health/labels';
import { QueryState } from '@/features/profile/components/QueryState';
import { usePreferences, useUpdatePreferences } from '@/features/profile/hooks/usePreferences';
import { toAppError } from '@/lib/errors';
import { colors } from '@/theme/tokens';
import { ChoiceTile } from '@/ui/Choice';
import { InlineError } from '@/ui/Field';
import { Header, Screen, goBack } from '@/ui/Screen';
import { SwitchRow } from '@/ui/SwitchRow';
import { Txt } from '@/ui/Txt';

export default function PreferencesScreen() {
  const { data, loaded, error, refetch } = usePreferences();
  const update = useUpdatePreferences();
  const header = <Header title="Preferências" onBack={() => goBack()} />;
  // Mostrar o padrão como se fosse a escolha da pessoa faria a tela mentir.
  if (!loaded) return <Screen header={header}><QueryState error={error} onRetry={() => refetch()} /></Screen>;

  const toggle = (option: DietaryPreference) =>
    update.mutate({ dietary: DIETARY_PREFERENCES.filter((item) => (item === option) !== data.dietary.includes(item)) });

  return (
    <Screen
      header={header}
      gap={24}
      footer={update.error ? <InlineError message={`Não deu para salvar. ${toAppError(update.error).message}`} /> : null}
    >
      <View>
        <Txt variant="label" color={colors.greenText} accessibilityRole="header">Experiência</Txt>
        <SwitchRow
          first title="Mostrar calorias" hint="Desligue para ver só macros, água e treinos"
          value={data.showCalories} onChange={(showCalories) => update.mutate({ showCalories })}
        />
        <SwitchRow
          title="Menos animações" hint="Deixa a tela mais calma"
          value={data.reduceMotion} onChange={(reduceMotion) => update.mutate({ reduceMotion })}
        />
        <SwitchRow
          title="Falas dos buddies" hint="Dicas e incentivos pelo app"
          value={data.buddyTips} onChange={(buddyTips) => update.mutate({ buddyTips })}
        />
      </View>
      <View style={styles.group}>
        <Txt variant="label" color={colors.greenText} accessibilityRole="header">Preferências alimentares</Txt>
        <View style={styles.options}>
          {DIETARY_PREFERENCES.map((option) => (
            <ChoiceTile
              key={option} role="checkbox" style={styles.option} title={dietaryLabels[option]}
              selected={data.dietary.includes(option)} onPress={() => toggle(option)}
            />
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: { flexGrow: 1, flexBasis: '45%' },
});
