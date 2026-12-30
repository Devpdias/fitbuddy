import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/theme/tokens';
import { Txt } from '@/ui/Txt';

type Props = { title: string; period: string; image: ImageSource | number; first?: boolean; children: ReactNode };

export function GoalRow({ title, period, image, first = false, children }: Props) {
  return (
    <View style={[styles.row, !first && styles.line]}>
      <View style={styles.icon}><Image source={image} style={styles.image} contentFit="contain" /></View>
      <View style={styles.flex}>
        <Txt variant="strong">{title}</Txt>
        <Txt variant="small">{period}</Txt>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  line: { borderTopWidth: 1.5, borderColor: colors.line },
  icon: { width: 50, height: 50, borderRadius: 17, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center' },
  image: { width: 35, height: 35 },
});
