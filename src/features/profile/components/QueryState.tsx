import { ActivityIndicator } from 'react-native';

import { toAppError } from '@/lib/errors';
import { colors } from '@/theme/tokens';
import { Button } from '@/ui/Button';
import { InlineError } from '@/ui/Field';

/** O que aparece no lugar dos dados enquanto eles não chegam. */
export function QueryState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (!error) return <ActivityIndicator accessibilityLabel="Carregando" color={colors.greenAction} size="large" />;
  return (
    <>
      <InlineError message={toAppError(error).message} />
      <Button kind="secondary" title="Tentar de novo" onPress={onRetry} />
    </>
  );
}
