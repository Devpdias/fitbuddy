import { router } from 'expo-router';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Landscape, Leaf } from '@/features/auth/components/Landscape';
import { Mascot } from '@/features/mascots/components/Mascot';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Txt } from '@/ui/Txt';

/** Altura do chão no desenho: 245 de 844, contados de baixo. */
const GROUND = 245;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const scale = Math.max(width / 390, height / 844);
  // O mascote acompanha a paisagem, mas encolhe em telas baixas para não cobrir o título.
  const mascotHeight = Math.min(299 * scale, height - GROUND * scale - insets.top - 230);

  return (
    <View style={styles.root}>
      <Landscape />
      <View style={[styles.top, { paddingTop: insets.top + 34 }]}>
        <Leaf />
        <Txt style={styles.logo} accessibilityRole="header" accessibilityLabel="FitBuddy" color={colors.text}>
          Fit<Txt style={styles.logo} color={colors.greenDark}>Buddy</Txt>
        </Txt>
        <Txt style={styles.tagline} color={colors.text} center>Sua jornada por uma vida mais saudável</Txt>
      </View>
      <View style={[styles.mascot, { bottom: GROUND * scale }]}>
        <Mascot
          id="miau" state="happy" animated height={mascotHeight} width={mascotHeight * 0.85}
          label="Miau, um gato laranja de faixa verde, segurando uma garrafinha e fazendo joinha"
        />
      </View>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, 20) + 16 }]}>
        <Button title="Começar" icon="arrow" onPress={() => router.push('/apresentacao')} />
        <Button kind="text" title="Já tenho conta" onPress={() => router.push('/entrar')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream, overflow: 'hidden' },
  top: { alignItems: 'center', gap: 6 },
  logo: { fontFamily: fonts.title, fontSize: 52, lineHeight: 58, letterSpacing: -0.5 },
  tagline: { width: 250, fontSize: 18, lineHeight: 24 },
  mascot: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  actions: { position: 'absolute', left: 24, right: 24, bottom: 0, gap: 8 },
});
