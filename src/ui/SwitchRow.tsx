import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { Txt } from './Txt';

type Props = {
  title: string;
  hint: string;
  value: boolean;
  onChange: (value: boolean) => void;
  first?: boolean;
  disabled?: boolean;
};

/** Linha com chave de liga e desliga. A linha inteira responde ao toque. */
export function SwitchRow({ title, hint, value, onChange, first = false, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={`${title}. ${hint}`}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={[styles.row, !first && styles.line]}
    >
      <View style={styles.flex}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="small">{hint}</Txt>
      </View>
      <View style={[styles.track, value && styles.trackOn]}>
        <View style={[styles.thumb, value && styles.thumbOn]} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 8 },
  line: { borderTopWidth: 1.5, borderColor: colors.line },
  // A borda escura dá contraste à chave desligada, que no mockup quase some no fundo.
  track: { width: 52, height: 32, borderRadius: 16, borderWidth: 2, padding: 2, borderColor: colors.textSoft, backgroundColor: colors.control },
  trackOn: { borderColor: colors.greenAction, backgroundColor: colors.greenAction },
  thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.white },
  thumbOn: { alignSelf: 'flex-end' },
});
