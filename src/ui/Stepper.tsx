import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props = {
  label: string;
  value: number;
  display: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
};

export function Stepper({ label, value, display, unit, min, max, step, onChange }: Props) {
  return (
    <View style={styles.row}>
      <IconButton filled icon="minus" label={`Diminuir ${label}`} disabled={value <= min} onPress={() => onChange(Math.max(min, value - step))} />
      <View style={styles.value} accessible accessibilityLabel={`${label}: ${display} ${unit}`} accessibilityLiveRegion="polite">
        <Txt style={styles.number} color={colors.text}>{display}</Txt>
        <Txt style={styles.unit}>{unit}</Txt>
      </View>
      <IconButton filled icon="plus" label={`Aumentar ${label}`} disabled={value >= max} onPress={() => onChange(Math.min(max, value + step))} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  value: { minWidth: 58, alignItems: 'center' },
  number: { fontFamily: fonts.title, fontSize: 19, lineHeight: 21 },
  unit: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 14 },
});
