import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';

import { InlineError } from './Field';
import { Icon } from './Icon';
import { Txt } from './Txt';

type Props = {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  /** Texto à vista, quando tem links. Sem ele, mostra o próprio label. */
  children?: ReactNode;
};

export function Checkbox({ label, checked, onChange, error, children }: Props) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked }}
          accessibilityLabel={label}
          hitSlop={10}
          onPress={() => onChange(!checked)}
          style={[styles.box, checked && styles.boxOn]}
        >
          {checked ? <Icon name="check" size={18} color={colors.white} strokeWidth={3.4} /> : null}
        </Pressable>
        <Txt style={styles.text} color={colors.text} onPress={children ? undefined : () => onChange(!checked)}>{children ?? label}</Txt>
      </View>
      {error ? <InlineError message={error} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', gap: 12, minHeight: 44 },
  text: { flex: 1, fontSize: 15, lineHeight: 20 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: colors.control, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  boxOn: { borderColor: colors.greenAction, backgroundColor: colors.greenAction },
});
