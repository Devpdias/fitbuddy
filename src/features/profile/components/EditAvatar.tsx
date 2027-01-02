import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';
import { Icon } from '@/ui/Icon';

import { Avatar } from './Avatar';

/** Retrato com o lápis do mockup, que abre a edição dos dados. */
export function EditAvatar({ onPress }: { onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Editar seus dados e avatar" onPress={onPress} style={({ pressed }) => pressed && styles.pressed}>
      <Avatar size={128} />
      <View style={styles.pencil}>
        <Icon name="pencil" size={19} color={colors.greenText} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { transform: [{ scale: 0.96 }] },
  pencil: {
    position: 'absolute', right: 0, bottom: 0, width: 40, height: 40, borderRadius: 20, borderWidth: 2,
    borderColor: colors.line, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
});
