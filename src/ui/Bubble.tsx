import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';

import { Txt } from './Txt';

/** Balão de fala do buddy, com a ponta virada para a esquerda. */
export function Bubble({ children }: { children: string }) {
  return (
    <View style={styles.box}>
      <View style={styles.tip} />
      <Txt style={styles.text} color={colors.text}>{children}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1, backgroundColor: colors.white, borderWidth: 2, borderColor: colors.bubbleLine, borderRadius: 20,
    paddingVertical: 12, paddingHorizontal: 16,
  },
  tip: {
    position: 'absolute', left: -9, top: '50%', width: 14, height: 14, backgroundColor: colors.white,
    borderLeftWidth: 2, borderBottomWidth: 2, borderColor: colors.bubbleLine, transform: [{ rotate: '45deg' }],
  },
  text: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 20 },
});
