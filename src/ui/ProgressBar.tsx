import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { colors, motion } from '@/theme/tokens';

type Props = { value: number; label: string; height?: number };

/** `value` de 0 a 1. Parte do valor anterior, como pede DS-Movimento. */
export function ProgressBar({ value, label, height = 12 }: Props) {
  const target = Math.min(1, Math.max(0, value));
  const progress = useSharedValue(target);

  useEffect(() => {
    progress.set(
      withTiming(target, {
        duration: motion.progress,
        easing: Easing.out(Easing.cubic),
        reduceMotion: ReduceMotion.System,
      }),
    );
  }, [progress, target]);

  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(target * 100) }}
      style={[styles.track, { height, borderRadius: height }]}
    >
      <Animated.View style={[styles.fill, { borderRadius: height }, fill]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: { backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.greenAction },
});
