import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Image, type ImageSource } from 'expo-image';

import { colors, fonts, radius } from '@/theme/tokens';

import { Icon } from './Icon';
import { Txt } from './Txt';

type TileProps = {
  title: string;
  hint?: string;
  selected: boolean;
  onPress: () => void;
  role?: 'radio' | 'checkbox';
  style?: StyleProp<ViewStyle>;
};

const look = (selected: boolean) => ({
  borderColor: selected ? colors.greenAction : colors.line,
  backgroundColor: selected ? colors.greenMist : colors.white,
});

export function ChoiceTile({ title, hint, selected, onPress, role = 'radio', style }: TileProps) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      accessibilityLabel={hint ? `${title}, ${hint}` : title}
      onPress={onPress}
      style={({ pressed }) => [styles.tile, look(selected), pressed && styles.pressed, style]}
    >
      <Txt variant="strong" center>{title}</Txt>
      {hint ? <Txt variant="small" center>{hint}</Txt> : null}
    </Pressable>
  );
}

type CardProps = { title: string; hint: string; image: ImageSource | number; selected: boolean; onPress: () => void };

export function ChoiceCard({ title, hint, image, selected, onPress }: CardProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={`${title}. ${hint}`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, look(selected), pressed && styles.pressed]}
    >
      <Image source={image} style={styles.image} contentFit="contain" />
      <View style={styles.flex}>
        <Txt style={styles.cardTitle} color={colors.text}>{title}</Txt>
        <Txt variant="small">{hint}</Txt>
      </View>
      <View style={[styles.dot, selected && styles.dotOn]}>
        {selected ? <Icon name="check" size={16} color={colors.white} strokeWidth={3.4} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { transform: [{ scale: 0.97 }] },
  tile: {
    minHeight: 56, paddingHorizontal: 6, paddingVertical: 8, borderRadius: radius.field, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  card: {
    flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 22, borderWidth: 2,
    paddingVertical: 13, paddingHorizontal: 16,
  },
  cardTitle: { fontFamily: fonts.extra, fontSize: 17 },
  image: { width: 46, height: 46 },
  dot: {
    width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: colors.control,
    alignItems: 'center', justifyContent: 'center',
  },
  dotOn: { borderColor: colors.greenAction, backgroundColor: colors.greenAction },
});
