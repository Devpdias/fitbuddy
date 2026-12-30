import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { isTeen } from '@/features/health/domain/birthDate';
import type { ActivityLevel } from '@/features/health/domain/types';
import { StepScreen, StepTitle } from '@/features/onboarding/components/StepScreen';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { Checkbox } from '@/ui/Checkbox';
import { ChoiceTile } from '@/ui/Choice';
import { SliderCard } from '@/ui/SliderCard';
import { Txt } from '@/ui/Txt';

/** As três opções do mockup equivalem a três dos cinco níveis da calculadora. */
const options: { level: ActivityLevel; title: string; hint: string }[] = [
  { level: 'sedentary', title: 'Pouco', hint: '0 a 1x' },
  { level: 'moderate', title: 'Médio', hint: '2 a 4x' },
  { level: 'active', title: 'Bastante', hint: '5x ou mais' },
];

export default function BodyStep() {
  const { birthDate, heightCm, weightKg, shareBody, activity, set } = useOnboardingStore();
  const teen = isTeen(birthDate);
  const sliders = (
    <>
      <SliderCard label="Altura" unit="cm" value={heightCm} min={teen ? 120 : 130} max={210} step={1} onChange={(v) => set({ heightCm: v })} />
      <SliderCard label="Peso" unit="kg" value={weightKg} min={teen ? 30 : 35} max={160} step={0.5} decimals={1} onChange={(v) => set({ weightKg: v })} />
    </>
  );
  return (
    <StepScreen step={3} action="Continuar" gap={18} disabled={!activity} onBack={router.back} onNext={() => router.push('/onboarding/metas')}>
      {teen ? (
        <>
          <StepTitle title="Como é a sua semana?" hint="Para sugerir um ritmo que caiba na sua rotina." />
          <Checkbox label="Quero informar minha altura e meu peso (opcional)" checked={shareBody} onChange={(v) => set({ shareBody: v })} />
          {shareBody ? sliders : null}
        </>
      ) : (
        <>
          <StepTitle title="Suas medidas de hoje" hint="É só o ponto de partida. Um valor aproximado já serve." />
          {sliders}
        </>
      )}
      <View style={styles.group}>
        <Txt variant="strong">Quanto você se movimenta?</Txt>
        <View style={styles.row} accessibilityRole="radiogroup">
          {options.map((o) => (
            <ChoiceTile key={o.level} style={styles.tile} title={o.title} hint={o.hint} selected={activity === o.level} onPress={() => set({ activity: o.level })} />
          ))}
        </View>
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  group: { gap: 10 },
  row: { flexDirection: 'row', gap: 8 },
  tile: { flex: 1, minHeight: 66 },
});
