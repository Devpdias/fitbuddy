import { Pressable, StyleSheet } from 'react-native';

import { colors } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';
import { Txt } from './Txt';

type Props = { icon: IconName; title: string; value?: string; first?: boolean; onPress?: () => void };

export function ListRow({ icon, title, value, first = false, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${title}: ${value}` : title}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, !first && styles.line, pressed && styles.pressed]}
    >
      <Icon name={icon} color={colors.greenText} />
      <Txt variant="strong" style={styles.title}>{title}</Txt>
      {value ? <Txt variant="small" style={styles.value} numberOfLines={1}>{value}</Txt> : null}
      {onPress ? <Icon name="next" size={20} color={colors.textSoft} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  line: { borderTopWidth: 1.5, borderColor: colors.line },
  pressed: { opacity: 0.6 },
  title: { flexGrow: 1 },
  value: { flexShrink: 1 },
});
