import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { formatNumber, parseWholeNumber } from '@/lib/format';
import { colors, fonts, radius } from '@/theme/tokens';

import { IconButton } from './IconButton';
import { Txt } from './Txt';

type Props<V extends number | null> = {
  label: string;
  value: V;
  unit: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: V) => void;
};

function StepButton({ label, value, min, max, step, onChange, up }: Omit<Props<number | null>, 'unit'> & { up: boolean }) {
  return (
    <IconButton
      filled icon={up ? 'plus' : 'minus'} label={`${up ? 'Aumentar' : 'Diminuir'} ${label}`}
      disabled={value === null || (up ? value >= max : value <= min)}
      onPress={() => value !== null && onChange(up ? Math.min(max, value + step) : Math.max(min, value - step))}
    />
  );
}

export function Stepper({ display, ...props }: Props<number> & { display: string }) {
  const onChange = (next: number | null) => next !== null && props.onChange(next);
  return (
    <View style={styles.row}>
      <StepButton {...props} onChange={onChange} up={false} />
      <View style={styles.value} accessible accessibilityLabel={`${props.label}: ${display} ${props.unit}`} accessibilityLiveRegion="polite">
        <Txt style={styles.number} color={colors.text}>{display}</Txt>
        <Txt style={styles.unit}>{props.unit}</Txt>
      </View>
      <StepButton {...props} onChange={onChange} up />
    </View>
  );
}

/**
 * Stepper em que também dá para digitar um número inteiro. Enquanto o texto não serve, o valor
 * é null, para a tela não salvar um número diferente do que está à vista.
 */
export function NumberStepper(props: Props<number | null>) {
  const { label, value, unit, min, max, onChange } = props;
  const [editing, setEditing] = useState<{ text: string; before: number | null } | null>(null);

  const type = (text: string) => {
    setEditing({ text, before: editing ? editing.before : value });
    const typed = parseWholeNumber(text);
    onChange(typed !== null && typed >= min && typed <= max ? typed : null);
  };
  const leave = () => {
    if (!editing) return;
    const typed = parseWholeNumber(editing.text);
    const next = typed === null ? editing.before : Math.min(max, Math.max(min, typed));
    if (next !== value) onChange(next);
    setEditing(null);
  };
  const invalid = editing !== null && value === null && editing.text !== '';

  return (
    <View style={styles.row}>
      <StepButton {...props} up={false} />
      <View style={styles.value}>
        <TextInput
          accessibilityLabel={`${label} em ${unit}`}
          value={editing?.text ?? (value === null ? '' : formatNumber(value))}
          placeholder="Digite" placeholderTextColor={colors.textSoft}
          keyboardType="number-pad" returnKeyType="done" selectTextOnFocus maxLength={7} maxFontSizeMultiplier={1.4}
          onChangeText={type} onBlur={leave}
          style={[styles.input, invalid && styles.invalid]}
        />
        <Txt style={styles.unit}>{invalid ? `${formatNumber(min)} a ${formatNumber(max)}` : unit}</Txt>
      </View>
      <StepButton {...props} up />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  value: { minWidth: 58, alignItems: 'center' },
  number: { fontFamily: fonts.title, fontSize: 19, lineHeight: 21 },
  unit: { fontFamily: fonts.bold, fontSize: 12, lineHeight: 14 },
  input: {
    width: 70, minHeight: 32, paddingVertical: 2, paddingHorizontal: 2, textAlign: 'center', fontFamily: fonts.title, fontSize: 19, color: colors.text,
    borderRadius: radius.field, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, outlineWidth: 0,
  },
  invalid: { borderColor: colors.errorLine },
});
