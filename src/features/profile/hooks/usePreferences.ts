import { useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useUserId } from '@/features/auth/sessionStore';

import { preferencesService, type Preferences } from '../services/preferencesService';

export const preferencesKeys = { all: (userId: string | null) => ['preferences', userId] as const };

const DEFAULTS: Preferences = { showCalories: true, reduceMotion: false, buddyTips: true, dietary: [] };

/** `data` sempre existe: o padrão vale enquanto carrega, e o que está sendo salvo já aparece. */
export function usePreferences() {
  const userId = useUserId();
  const { data, error, isPending, isLoading, refetch } = useQuery({
    queryKey: preferencesKeys.all(userId),
    queryFn: () => preferencesService.get(userId!),
    enabled: userId !== null,
  });
  const saving = useMutationState({
    filters: { mutationKey: preferencesKeys.all(userId), status: 'pending' },
    select: (mutation) => mutation.state.variables as Partial<Preferences>,
  });
  // A mudança que falha sai de `saving`, e a tela volta sozinha ao valor salvo.
  const shown: Preferences = Object.assign({}, DEFAULTS, data, ...saving);
  return { data: shown, loaded: data !== undefined, error, isPending, isLoading, refetch };
}

export function useUpdatePreferences() {
  const userId = useUserId();
  const client = useQueryClient();
  const queryKey = preferencesKeys.all(userId);
  // Guardado à parte: o `error` da mutação só conta a última mudança.
  const [error, setError] = useState<unknown>(null);
  const { mutate } = useMutation({
    mutationKey: queryKey,
    // Uma por vez, para o banco terminar com a última escolha.
    scope: { id: 'preferences' },
    mutationFn: (change: Partial<Preferences>) => preferencesService.update(userId!, change),
    onMutate: () => setError(null),
    onError: (failure) => setError(failure),
    onSuccess: async (_, change) => {
      // Uma leitura iniciada antes da gravação traria o valor antigo.
      await client.cancelQueries({ queryKey });
      client.setQueryData<Preferences>(queryKey, (saved) => saved && { ...saved, ...change });
    },
  });
  return { mutate, error };
}
