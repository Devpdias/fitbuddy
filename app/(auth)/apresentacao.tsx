import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Mascot } from '@/features/mascots/components/Mascot';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { Txt } from '@/ui/Txt';

const ART = 390;

type Slide = { title: string; text: string; background: string; art: ReactNode };

const slides: Slide[] = [
  {
    title: 'Você não vai sozinho',
    text: 'Quatro buddies acompanham sua comida, seus treinos, sua água e suas vitórias.',
    background: colors.greenSoft,
    art: (
      <>
        <Mascot id="nino" width={150} height={178} style={{ position: 'absolute', left: 18, top: 178 }} />
        <Mascot id="balu" width={150} height={178} style={{ position: 'absolute', right: 14, top: 178 }} />
        <Mascot id="miau" state="motivating" width={190} height={212} style={{ position: 'absolute', left: 100, top: 96 }} label="Miau e os amigos Nino, Pipo e Balu" />
        <Mascot id="pipo" state="celebrating" width={116} height={137} style={{ position: 'absolute', left: 138, top: 250 }} />
      </>
    ),
  },
  {
    title: 'Registrar leva segundos',
    text: 'Busque, repita uma refeição ou ajuste a porção. Sem tabela complicada.',
    background: colors.yellowSoft,
    art: (
      <>
        <Mascot id="miau" state="eating" width={250} height={276} style={{ position: 'absolute', left: 66, top: 70 }} label="Miau comendo um prato colorido" />
        <Tag style={{ left: 30, top: 60 }}>Arroz, feijão e frango</Tag>
        <Tag style={{ right: 22, top: 108 }} color={colors.greenText}>509 kcal</Tag>
      </>
    ),
  },
  {
    title: 'Cada passo conta',
    text: 'Ganhe XP, moedas e medalhas no seu ritmo. Dia difícil também faz parte.',
    background: colors.greenSoft,
    art: (
      <>
        <Image source={require('@assets/mascots/miau-trofeu.png')} contentFit="contain" accessibilityLabel="Miau segurando um troféu" style={{ position: 'absolute', left: 92, top: 52, width: 210, height: 292 }} />
        <Image source={require('@assets/medals/m-semana1.svg')} contentFit="contain" style={{ position: 'absolute', left: 24, top: 92, width: 84, height: 92 }} />
        <Image source={require('@assets/medals/m-agua7.svg')} contentFit="contain" style={{ position: 'absolute', right: 18, top: 210, width: 92, height: 100 }} />
      </>
    ),
  },
];

function Tag({ children, style, color = colors.text }: { children: string; style: object; color?: string }) {
  return <View style={[styles.tag, style]}><Txt variant="label" color={color}>{children}</Txt></View>;
}

export default function Introduction() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const slide = slides[index]!;
  const last = index === slides.length - 1;
  const scale = Math.min(1.15, width / ART, (height - insets.top - 400) / ART);

  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/cadastro')}
        style={[styles.skip, { marginTop: insets.top + 8 }]}
      >
        <Txt variant="strong" color={colors.greenText}>Pular</Txt>
      </Pressable>
      <View style={styles.content}>
        <View style={{ width: ART * scale, height: ART * scale, alignSelf: 'center' }}>
          <View key={index} style={[styles.art, { transform: [{ scale }] }]}>
            <View style={[styles.blob, { backgroundColor: slide.background }]} />
            {slide.art}
          </View>
        </View>
        <View style={styles.text}>
          <Txt variant="hero" accessibilityRole="header" center>{slide.title}</Txt>
          <Txt center style={styles.body}>{slide.text}</Txt>
        </View>
      </View>
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) + 8 }]}>
        <View style={styles.dots} accessible accessibilityLabel={`Tela ${index + 1} de ${slides.length}`}>
          {slides.map((s, i) => <View key={s.title} style={[styles.dot, i === index && styles.dotOn]} />)}
        </View>
        <Button title={last ? 'Criar minha conta' : 'Continuar'} onPress={() => (last ? router.push('/cadastro') : setIndex(index + 1))} />
        <Button kind="text" title="Já tenho conta" onPress={() => router.push('/entrar')} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.cream },
  skip: { alignSelf: 'flex-end', minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, marginRight: 12 },
  content: { flex: 1, justifyContent: 'flex-end', gap: 26 },
  art: { width: ART, height: ART, transformOrigin: 'top left' },
  blob: { position: 'absolute', left: 35, top: 40, width: 320, height: 320, borderTopLeftRadius: 155, borderTopRightRadius: 165, borderBottomRightRadius: 170, borderBottomLeftRadius: 150 },
  tag: { position: 'absolute', backgroundColor: colors.white, borderRadius: 20, paddingVertical: 9, paddingHorizontal: 14 },
  text: { minHeight: 142, paddingHorizontal: 32, gap: 10 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 23 },
  footer: { gap: 10, paddingHorizontal: 20, paddingTop: 12 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingBottom: 14 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: colors.control },
  dotOn: { width: 26, backgroundColor: colors.greenAction },
});
