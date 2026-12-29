import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors, fonts } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';
import { IconButton } from '@/ui/IconButton';
import { ProgressBar } from '@/ui/ProgressBar';
import { Screen } from '@/ui/Screen';
import { Txt } from '@/ui/Txt';

const TOTAL = 5;

type Props = {
  step: number;
  action: string;
  onNext: () => void;
  /** Ausente no primeiro passo. */
  onBack?: () => void;
  disabled?: boolean;
  loading?: boolean;
  error?: string;
  gap?: number;
  children: ReactNode;
};

export function StepScreen({ step, action, onNext, onBack, disabled, loading, error, gap, children }: Props) {
  return (
    <Screen
      gap={gap}
      header={
        <View style={[styles.header, !onBack && styles.noBack]}>
          {onBack ? <IconButton icon="back" label="Voltar" onPress={onBack} /> : null}
          <View style={styles.flex}><ProgressBar value={step / TOTAL} label={`Passo ${step} de ${TOTAL}`} /></View>
          <Txt style={styles.count}>{`${step} de ${TOTAL}`}</Txt>
        </View>
      }
      footer={
        <>
          {error ? <InlineError message={error} /> : null}
          <Button title={action} onPress={onNext} disabled={disabled} loading={loading} />
        </>
      }
    >
      {children}
    </Screen>
  );
}

export function StepTitle({ title, hint, center = false }: { title: string; hint: string; center?: boolean }) {
  return (
    <View style={styles.title}>
      <Txt variant="title" accessibilityRole="header" center={center}>{title}</Txt>
      <Txt center={center}>{hint}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 12, paddingRight: 20, paddingBottom: 8 },
  noBack: { paddingLeft: 20 },
  count: { fontFamily: fonts.extra, fontSize: 14, color: colors.textSoft },
  title: { gap: 4 },
});
