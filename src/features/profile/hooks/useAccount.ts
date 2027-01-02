import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AccessibilityInfo } from 'react-native';

import { authService } from '@/features/auth/services/authService';
import { useSessionStore, useUserEmail, useUserId } from '@/features/auth/sessionStore';
import { useOnboardingStore } from '@/features/onboarding/onboardingStore';

import { consentService } from '../services/consentService';
import { useSingleMutation } from './useSingleMutation';

export function useConsents() {
  const userId = useUserId();
  return useQuery({
    queryKey: ['consents', userId],
    queryFn: () => consentService.list(userId!),
    enabled: userId !== null,
  });
}

// gcTime 0: a senha digitada não fica no cache depois que a tela fecha.

export function useChangePassword() {
  const email = useUserEmail();
  return useSingleMutation('change-password', {
    gcTime: 0,
    mutationFn: ({ current, next }: { current: string; next: string }) => authService.changePassword({ email, current, next }),
  });
}

/** Ao terminar, os guardas de rota levam às boas-vindas. */
export function useDeleteAccount() {
  const email = useUserEmail();
  const client = useQueryClient();
  return useSingleMutation('delete-account', {
    gcTime: 0,
    mutationFn: (password: string) => authService.deleteAccount({ email, password }),
    onSuccess: () => {
      // A conta já não existe, mesmo que o aviso de saída do Supabase não chegue.
      useSessionStore.getState().setSession(null);
      useOnboardingStore.getState().reset();
      client.clear();
      AccessibilityInfo.announceForAccessibility('Sua conta foi excluída.');
    },
  });
}
