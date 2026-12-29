import './polyfills';

import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import type { Database } from '@/types/database';

import { env } from './env';
import { sessionStorage } from './sessionStorage';

/** Importado somente pelos arquivos de `services`. */
export const supabase = createClient<Database>(env.supabaseUrl, env.supabaseKey, {
  auth: {
    ...(sessionStorage ? { storage: sessionStorage } : {}),
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    // Os links são tratados pelas rotas /confirmar e /nova-senha.
    detectSessionInUrl: false,
  },
});

if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
