import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';
import { Txt } from '@/ui/Txt';

/** Fica sempre junto das calorias, em qualquer idade. */
export function CalorieNotice({ estimated }: { estimated: boolean }) {
  return (
    <View style={styles.box} accessible>
      <Icon name="info" size={22} color={colors.text} />
      <View style={styles.text}>
        <Txt variant="strong" color={colors.text}>{estimated ? 'Este valor é uma estimativa' : 'Confirme com um nutricionista'}</Txt>
        <Txt variant="small" color={colors.text}>
          {estimated
            ? 'O cálculo pode variar de pessoa para pessoa. O correto é verificar com um nutricionista e ajustar o valor aqui.'
            : 'Recomendamos verificar com um nutricionista quantas calorias você deve consumir por dia e informar o valor aqui.'}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { flexDirection: 'row', gap: 12, padding: 16, borderRadius: radius.field, backgroundColor: colors.yellowSoft },
  text: { flex: 1, gap: 2 },
});
