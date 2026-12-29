import type { Session } from '@supabase/supabase-js';
import { create } from 'zustand';

type SessionState = {
  /** false até lermos a sessão guardada no aparelho. */
  ready: boolean;
  session: Session | null;
  setSession: (session: Session | null) => void;
};

export const useSessionStore = create<SessionState>((set) => ({
  ready: false,
  session: null,
  setSession: (session) => set({ ready: true, session }),
}));

export const useUserId = () => useSessionStore((s) => s.session?.user.id ?? null);
export const useUserEmail = () => useSessionStore((s) => s.session?.user.email ?? '');
