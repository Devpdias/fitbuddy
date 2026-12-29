import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { Mascot } from '@/features/mascots/components/Mascot';
import type { MascotId, MascotState } from '@/features/mascots/registry';

import { Txt } from './Txt';

type Props = { mascot?: MascotId; state: MascotState; title: string; children: ReactNode };

/** Vazio, sucesso ou erro: um buddy, um título e o que fazer em seguida. */
export function Message({ mascot = 'miau', state, title, children }: Props) {
  return (
    <View style={styles.wrap}>
      <Mascot id={mascot} state={state} width={160} height={210} animated />
      <Txt variant="heading" accessibilityRole="header" center>{title}</Txt>
      <Txt center>{children}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({ wrap: { alignItems: 'center', gap: 14, paddingTop: 24 } });
