import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';

import { AppError, toAppError } from '@/lib/errors';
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

/** Confere a senha de quem já entrou. O login também renova a sessão que o banco exige para excluir a conta. */
async function confirmPassword(email: string, password: string): Promise<void> {
  try {
    await run(supabase.auth.signInWithPassword({ email, password }));
  } catch (error) {
    const failure = toAppError(error);
    throw failure.code === 'invalid_credentials' ? new AppError('wrong_password', failure.cause) : failure;
  }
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

  /** Troca a senha e encerra as sessões dos outros aparelhos. */
  async changePassword(input: { email: string; current: string; next: string }): Promise<void> {
    await confirmPassword(input.email, input.current);
    await run(supabase.auth.updateUser({ password: input.next, current_password: input.current }));
    // A senha já mudou: uma falha aqui não pode parecer que a troca deu errado.
    await supabase.auth.signOut({ scope: 'others' }).catch(() => undefined);
  },

  /** Apaga a conta e todos os dados dela. Não tem volta. */
  async deleteAccount(input: { email: string; password: string }): Promise<void> {
    await confirmPassword(input.email, input.password);
    await run(supabase.rpc('delete_account'));
    // A conta já não existe: o servidor pode recusar a saída, mas o aparelho esquece a sessão.
    await supabase.auth.signOut({ scope: 'local' }).catch(() => undefined);
  },

  /** Sai só deste aparelho; funciona mesmo sem internet. */
  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) throw toAppError(error);
  },
};
