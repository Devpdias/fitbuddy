import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import { AppError, toAppError } from '@/lib/errors';

import { authService } from '../services/authService';

type LinkState = { status: 'opening' | 'ready' } | { status: 'failed'; error: AppError };

/** Troca o código do link recebido por e-mail por uma sessão. O código vale uma vez só. */
export function useAuthLink(): LinkState {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [state, setState] = useState<LinkState>(
    code ? { status: 'opening' } : { status: 'failed', error: new AppError('link_expired') },
  );
  const used = useRef<string | null>(null);

  useEffect(() => {
    if (!code || used.current === code) return;
    used.current = code;
    authService
      .openLink(code)
      .then(() => setState({ status: 'ready' }))
      .catch((error: unknown) => setState({ status: 'failed', error: toAppError(error) }));
  }, [code]);

  return state;
}
