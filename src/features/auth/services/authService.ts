import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import { LEGAL_VERSION, TEEN_NOTICE_VERSION } from '../legal';

/** Executa uma chamada do Supabase e converte qualquer falha em AppError. */
async function run<R extends { data: unknown; error: unknown }>(
  call: PromiseLike<R>,
): Promise<Extract<R, { error: null }>['data']> {
  let result: R;
  try {
    result = await call;
  } catch (error) {
    throw toAppError(error);
  }
  if (result.error) throw toAppError(result.error);
  return result.data;
}

const confirmUrl = () => Linking.createURL('/confirmar');
const newPasswordUrl = () => Linking.createURL('/nova-senha');

export const authService = {
  onChange(listener: (session: Session | null) => void): () => void {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => listener(session));
    return () => data.subscription.unsubscribe();
  },

  /** Devolve true quando ainda falta confirmar o e-mail. */
  async signUp(input: { name: string; email: string; password: string; teenNotice: boolean }): Promise<boolean> {
    const data = await run(
      supabase.auth.signUp({
        email: input.email,
        password: input.password,
        options: {
          emailRedirectTo: confirmUrl(),
          data: {
            display_name: input.name,
            legal_version: LEGAL_VERSION,
            ...(input.teenNotice ? { teen_notice_version: TEEN_NOTICE_VERSION } : {}),
          },
        },
      }),
    );
    return data.session === null;
  },

  async signIn(input: { email: string; password: string }): Promise<void> {
    await run(supabase.auth.signInWithPassword(input));
  },

  async resendConfirmation(email: string): Promise<void> {
    await run(supabase.auth.resend({ type: 'signup', email, options: { emailRedirectTo: confirmUrl() } }));
  },

  async requestPasswordReset(email: string): Promise<void> {
    await run(supabase.auth.resetPasswordForEmail(email, { redirectTo: newPasswordUrl() }));
  },

  async openLink(code: string): Promise<void> {
    await run(supabase.auth.exchangeCodeForSession(code));
  },

  async updatePassword(password: string): Promise<void> {
    await run(supabase.auth.updateUser({ password }));
  },

  /** Sai só deste aparelho; funciona mesmo sem internet. */
  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw toAppError(error);
  },
};
