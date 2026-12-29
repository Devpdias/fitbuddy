import { Pressable, StyleSheet } from 'react-native';

import { colors, hitSize } from '@/theme/tokens';

import { Icon, type IconName } from './Icon';

type Props = {
  icon: IconName;
  label: string;
  onPress: () => void;
  filled?: boolean;
  disabled?: boolean;
};

export function IconButton({ icon, label, onPress, filled = false, disabled = false }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        filled && { backgroundColor: colors.greenMist },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}
    >
      <Icon name={icon} size={filled ? 20 : 24} color={filled ? colors.greenText : colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: hitSize, height: hitSize, borderRadius: hitSize / 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.94 }] },
  disabled: { opacity: 0.35 },
});
