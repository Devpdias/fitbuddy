import { Image } from 'expo-image';
import { useEffect } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';

import { poseOf, type MascotId, type MascotState } from '../registry';

type Props = {
  id: MascotId;
  state?: MascotState;
  width: number;
  height: number;
  /** Descrição para leitores de tela. Sem ela, a imagem é tratada como decorativa. */
  label?: string;
  /** Salto elástico ao aparecer e ao mudar de personagem ou estado. */
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Mascot({ id, state = 'happy', width, height, label, animated = false, style }: Props) {
  const jump = useSharedValue(animated ? 0 : 1);

  useEffect(() => {
    if (!animated) return;
    jump.set(0);
    jump.set(withSpring(1, { damping: 11, stiffness: 170, reduceMotion: ReduceMotion.System }));
  }, [animated, id, state, jump]);

  const motionStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - jump.get()) * 24 }, { scale: 0.8 + jump.get() * 0.2 }],
  }));

  return (
    <Animated.View style={[{ width, height }, motionStyle, style]}>
      <Image
        source={poseOf(id, state)}
        style={{ width, height }}
        contentFit="contain"
        accessible={Boolean(label)}
        accessibilityLabel={label}
        alt={label ?? ''}
      />
    </Animated.View>
  );
}
