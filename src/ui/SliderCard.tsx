import Slider from '@react-native-community/slider';
import { StyleSheet, View } from 'react-native';

import { formatNumber } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';

import { Txt } from './Txt';

type Props = {
  label: string; unit: string; value: number; min: number; max: number; step: number;
  decimals?: number; onChange: (value: number) => void;
};

export function SliderCard({ label, unit, value, min, max, step, decimals = 0, onChange }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Txt variant="strong">{label}</Txt>
        <View style={styles.value}>
          <Txt style={styles.number} color={colors.text}>{formatNumber(value, decimals)}</Txt>
          <Txt style={styles.unit}>{unit}</Txt>
        </View>
      </View>
      <Slider
        style={styles.slider}
        value={value}
        minimumValue={min}
        maximumValue={max}
        step={step}
        onValueChange={(v) => onChange(Number(v.toFixed(decimals)))}
        minimumTrackTintColor={colors.greenAction}
        maximumTrackTintColor={colors.control}
        thumbTintColor={colors.greenAction}
        accessibilityLabel={label}
        accessibilityUnits={unit}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cream, borderRadius: radius.item, padding: 16, gap: 2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  number: { fontFamily: fonts.title, fontSize: 32, lineHeight: 38 },
  unit: { fontFamily: fonts.bold },
  slider: { width: '100%', height: 44 },
});
