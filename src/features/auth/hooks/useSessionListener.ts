import { useEffect } from 'react';

import { useOnboardingStore } from '@/features/onboarding/onboardingStore';
import { queryClient } from '@/lib/queryClient';

import { authService } from '../services/authService';
import { useSessionStore } from '../sessionStore';

/** Mantém o store em dia com o Supabase e apaga dados locais ao trocar de conta. */
export function useSessionListener() {
  useEffect(
    () =>
      authService.onChange((session) => {
        const previous = useSessionStore.getState().session?.user.id;
        if (previous && previous !== session?.user.id) {
          queryClient.clear();
          useOnboardingStore.getState().reset();
        }
        const { email, reset } = useOnboardingStore.getState();
        if (session && email && email !== session.user.email) reset();
        useSessionStore.getState().setSession(session);
      }),
    [],
  );
}
