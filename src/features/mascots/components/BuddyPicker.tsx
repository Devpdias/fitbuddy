import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { toAppError } from '@/lib/errors';
import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { Txt } from '@/ui/Txt';

import { useMascots, useSetPrimaryMascot } from '../hooks/useMascots';
import { mascotArt } from '../registry';
import { Mascot } from './Mascot';

/** Escolher um buddy já troca o principal, sem depender do botão da tela. */
export function BuddyPicker() {
  const mascots = useMascots();
  const change = useSetPrimaryMascot();

  return (
    <View style={styles.wrap}>
      <Txt variant="label">Avatar</Txt>
      {mascots.isPending ? <ActivityIndicator accessibilityLabel="Carregando" color={colors.greenAction} /> : null}
      {mascots.error && !mascots.data ? (
        <>
          <InlineError message={toAppError(mascots.error).message} />
          <Button kind="secondary" title="Tentar de novo" onPress={() => mascots.refetch()} />
        </>
      ) : null}
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Avatar">
        {mascots.data?.map((buddy) => {
          const selected = change.isPending ? buddy.id === change.variables : buddy.primary;
          return (
            <View key={buddy.id} style={styles.option}>
              <Pressable
                accessibilityRole="radio"
                accessibilityLabel={buddy.unlocked ? buddy.name : `${buddy.name}, bloqueado até o nível ${buddy.unlockLevel}`}
                accessibilityState={{ checked: selected, disabled: !buddy.unlocked || change.isPending }}
                disabled={!buddy.unlocked || change.isPending}
                onPress={() => { if (!buddy.primary) change.mutate(buddy.id); }}
                style={[styles.circle, { backgroundColor: mascotArt[buddy.id].background }, selected && styles.selected]}
              >
                <Mascot id={buddy.id} state={buddy.id === 'miau' ? 'motivating' : 'happy'} width={60} height={64} style={!buddy.unlocked && styles.locked} />
              </Pressable>
              {buddy.unlocked ? null : <Txt style={styles.level} importantForAccessibility="no" center>{`Nível ${buddy.unlockLevel}`}</Txt>}
            </View>
          );
        })}
      </View>
      {change.error ? <InlineError message={toAppError(change.error).message} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  options: { flexDirection: 'row', gap: 10 },
  option: { flex: 1, alignItems: 'center', gap: 4 },
  circle: {
    width: 78, height: 78, maxWidth: '100%', borderRadius: 39, borderWidth: 4, borderColor: 'transparent',
    overflow: 'hidden', alignItems: 'center', paddingTop: 4,
  },
  selected: { borderColor: colors.greenAction },
  locked: { opacity: 0.5 },
  level: { fontFamily: fonts.bold, fontSize: 13, lineHeight: 18 },
});
