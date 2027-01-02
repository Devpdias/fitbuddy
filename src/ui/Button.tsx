import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

const kinds = {
  primary: { bg: colors.greenAction, fg: colors.white, shadow: `0px 4px 0px ${colors.greenActionShadow}` },
  secondary: { bg: colors.greenMist, fg: colors.greenText, shadow: `0px 3px 0px ${colors.greenMistShadow}` },
  danger: { bg: colors.error, fg: colors.white, shadow: undefined },
  text: { bg: 'transparent', fg: colors.greenText, shadow: undefined },
} as const;

type Props = {
  title: string;
  onPress: () => void;
  kind?: keyof typeof kinds;
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
};

export function Button({ title, onPress, kind = 'primary', icon, loading = false, disabled = false }: Props) {
  const blocked = disabled || loading;
  const look = kinds[kind];
  const off = disabled && kind !== 'text';
  const fg = off ? colors.textSoft : look.fg;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: blocked, busy: loading }}
      disabled={blocked}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        kind === 'text' && styles.text,
        { backgroundColor: off ? colors.disabled : look.bg },
        look.shadow && !off && !pressed ? { boxShadow: look.shadow } : null,
        pressed && (kind === 'text' ? styles.fade : styles.sink),
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={styles.row}>
          <Txt style={styles.label} color={fg}>{title}</Txt>
          {icon ? <Icon name={icon} size={20} color={fg} strokeWidth={2.4} /> : null}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { minHeight: 54, borderRadius: 27, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  text: { minHeight: 46 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontFamily: fonts.extra, fontSize: 17, lineHeight: 23, textAlign: 'center' },
  sink: { transform: [{ translateY: 4 }] },
  fade: { opacity: 0.6 },
});
