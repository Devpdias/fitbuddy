import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { useUserId } from '@/features/auth/sessionStore';
import { Mascot } from '@/features/mascots/components/Mascot';
import { mascotKeys, useMascots } from '@/features/mascots/hooks/useMascots';
import { mascotArt, type MascotId } from '@/features/mascots/registry';
import { StepScreen, StepTitle } from '@/features/onboarding/components/StepScreen';
import { goalSetOf, isComplete, isTeenComplete, useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { onboardingService } from '@/features/onboarding/services/onboardingService';
import { preferencesKeys } from '@/features/profile/hooks/usePreferences';
import { profileKeys } from '@/features/profile/hooks/useProfile';
import { toAppError } from '@/lib/errors';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Txt } from '@/ui/Txt';

export default function BuddyStep() {
  const draft = useOnboardingStore();
  const userId = useUserId();
  const client = useQueryClient();
  const mascots = useMascots();
  // Quem volta aos 18 anos mantém o buddy que já tinha.
  const [choice, setSelected] = useState<MascotId | null>(null);
  const selected = choice ?? mascots.data?.find((m) => m.primary)?.id ?? 'miau';

  const finish = useMutation({
    mutationFn: async (mascot: MascotId) => {
      if (isComplete(draft) || isTeenComplete(draft)) await onboardingService.complete(draft, mascot);
    },
    onSuccess: async () => {
      // Quem fez 18 anos ainda tem as metas e as preferências antigas no cache.
      client.removeQueries({ queryKey: profileKeys.goals(userId) });
      client.removeQueries({ queryKey: preferencesKeys.all(userId) });
      await client.invalidateQueries({ queryKey: mascotKeys.list(userId) });
      // Ao recarregar o perfil, os guardas de rota abrem o início.
      await client.invalidateQueries({ queryKey: profileKeys.profile(userId) });
      useOnboardingStore.getState().reset();
    },
  });

  const complete = goalSetOf(draft) !== null;
  if (!complete && !finish.isPending && !finish.isSuccess) return <Redirect href="/onboarding" />;
  const buddy = mascots.data?.find((m) => m.id === selected);
  const busy = finish.isPending || finish.isSuccess;

  return (
    <StepScreen
      step={5}
      gap={16}
      action={buddy && !buddy.unlocked ? `${buddy.name} libera no nível ${buddy.unlockLevel}` : 'Vamos juntos!'}
      disabled={!buddy?.unlocked}
      loading={busy}
      error={finish.error ? toAppError(finish.error).message : undefined}
      onBack={busy ? undefined : router.back}
      onNext={() => complete && finish.mutate(selected)}
    >
      <StepTitle center title="Quem vai com você?" hint="Este será seu parceiro principal. Os outros também aparecem pelo caminho." />
      {mascots.isPending ? <ActivityIndicator accessibilityLabel="Carregando" color={colors.greenAction} size="large" /> : null}
      {mascots.error ? (
        <>
          <InlineError message={toAppError(mascots.error).message} />
          <Button kind="secondary" title="Tentar de novo" onPress={() => mascots.refetch()} />
        </>
      ) : null}
      {buddy ? (
        <>
          <View style={styles.stage}>
            <View style={[styles.blob, { backgroundColor: mascotArt[buddy.id].background }]} />
            <Mascot id={buddy.id} state={buddy.id === 'miau' ? 'motivating' : 'happy'} width={220} height={246} animated label={buddy.name} />
          </View>
          <View style={styles.about} accessibilityLiveRegion="polite">
            <Txt variant="heading" center>{buddy.name}</Txt>
            <Txt variant="label" color={colors.greenText} center>{buddy.role}</Txt>
            <Txt center>{buddy.description}</Txt>
          </View>
        </>
      ) : null}
      <View style={styles.options} accessibilityRole="radiogroup">
        {mascots.data?.map((m) => (
          <Pressable
            key={m.id}
            accessibilityRole="radio"
            accessibilityState={{ checked: m.id === selected }}
            accessibilityLabel={m.unlocked ? m.name : `${m.name}, bloqueado até o nível ${m.unlockLevel}`}
            disabled={busy}
            onPress={() => setSelected(m.id)}
            style={[styles.option, { backgroundColor: mascotArt[m.id].background }, m.id === selected && styles.optionOn]}
          >
            <Mascot id={m.id} state={m.id === 'miau' ? 'motivating' : 'happy'} width={66} height={74} style={!m.unlocked && styles.locked} />
          </Pressable>
        ))}
      </View>
    </StepScreen>
  );
}

const styles = StyleSheet.create({
  stage: { height: 262, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 },
  blob: { position: 'absolute', bottom: 0, width: 260, height: 240, borderTopLeftRadius: 128, borderTopRightRadius: 132, borderBottomRightRadius: 104, borderBottomLeftRadius: 104 },
  about: { gap: 3, minHeight: 108 },
  options: { flexDirection: 'row', gap: 10 },
  option: { flex: 1, height: 88, borderRadius: 22, borderWidth: 2.5, borderColor: 'transparent', alignItems: 'center', justifyContent: 'center' },
  optionOn: { borderColor: colors.greenAction },
  locked: { opacity: 0.5 },
});
