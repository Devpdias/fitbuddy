import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/features/mascots/components/Mascot';
import { usePrimaryMascot } from '@/features/mascots/hooks/useMascots';
import { mascotArt } from '@/features/mascots/registry';
import { colors } from '@/theme/tokens';

/** Retrato redondo do buddy principal. */
export function Avatar({ size, bordered = false }: { size: number; bordered?: boolean }) {
  const id = usePrimaryMascot()?.id ?? 'miau';
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: mascotArt[id].background }, bordered && styles.border]}>
      <Mascot id={id} state={id === 'miau' ? 'motivating' : 'happy'} width={size * 1.1} height={size * 1.27} style={{ marginTop: size * 0.09 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', alignItems: 'center' },
  border: { borderWidth: 2, borderColor: colors.green },
});
