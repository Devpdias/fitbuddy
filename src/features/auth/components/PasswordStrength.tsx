import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';
import { Txt } from '@/ui/Txt';

import { passwordStrength } from '../schemas';

const HINTS = [
  'Use 8 caracteres ou mais, com letras e um número.',
  'Use 8 caracteres ou mais, com letras e um número.',
  'Quase! Misture letras e pelo menos um número.',
  'Senha boa! Tem 8 caracteres ou mais e um número.',
  'Senha ótima! Difícil de adivinhar.',
];

export function PasswordStrength({ password }: { password: string }) {
  const level = passwordStrength(password);
  return (
    <View style={styles.wrap} accessible accessibilityLabel={HINTS[level]}>
      <View style={styles.bars}>
        {[1, 2, 3, 4].map((bar) => (
          <View key={bar} style={[styles.bar, bar <= level && styles.on]} />
        ))}
      </View>
      <Txt variant="small" style={styles.hint} color={level >= 3 ? colors.greenText : colors.textSoft}>{HINTS[level]}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  bars: { flexDirection: 'row', gap: 5 },
  bar: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.line },
  on: { backgroundColor: colors.green },
  hint: { fontFamily: fonts.bold },
});
