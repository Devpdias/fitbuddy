import { create } from 'zustand';

import { isTeen } from '@/features/health/domain/birthDate';
import { suggestGoals, suggestHabitGoals, type Goals, type HabitGoals } from '@/features/health/domain/formulas';
import { TEEN_GOALS, type ActivityLevel, type Goal, type Sex } from '@/features/health/domain/types';
import { ageOn, toIsoDate } from '@/lib/dates';

export const DIETARY_PREFERENCES = ['vegetarian', 'vegan', 'lactose_free', 'gluten_free'] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

/** Só na memória: são dados de saúde e o fluxo leva poucos minutos. */
type Draft = {
  birthDate: string | null;
  /** Aceitou o aviso para menores de 18 anos. */
  teenNotice: boolean;
  sex: Sex | null;
  genderIdentity: string;
  goal: Goal | null;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel | null;
  dietary: DietaryPreference[];
  /** null = usar a sugestão calculada. */
  customGoals: Goals | null;
  /** O mesmo, para o modo adolescente. */
  customHabits: HabitGoals | null;
};

type Store = Draft & {
  set: (change: Partial<Omit<Draft, 'customGoals' | 'customHabits'>>) => void;
  setGoals: (goals: Goals) => void;
  setHabits: (goals: HabitGoals) => void;
  reset: () => void;
};

const empty: Draft = {
  birthDate: null, teenNotice: false, sex: null, genderIdentity: '', goal: null,
  heightCm: 170, weightKg: 70, activity: null, dietary: [], customGoals: null, customHabits: null,
};

const AFFECTS_GOALS = ['birthDate', 'sex', 'goal', 'heightCm', 'weightKg', 'activity'] as const;

export const useOnboardingStore = create<Store>((set) => ({
  ...empty,
  set: (change) =>
    set((state) => {
      const recalculates = AFFECTS_GOALS.some((key) => key in change && change[key] !== state[key]);
      const next = { ...change, ...(recalculates ? { customGoals: null, customHabits: null } : {}) };
      if (!change.birthDate || !isTeen(change.birthDate)) return next;
      // Não guarda o que o modo adolescente não pergunta.
      const goal = next.goal ?? state.goal;
      return { ...next, sex: null, goal: goal && TEEN_GOALS.includes(goal) ? goal : null };
    }),
  setGoals: (customGoals) => set({ customGoals }),
  setHabits: (customHabits) => set({ customHabits }),
  reset: () => set(empty),
}));

export type CompleteDraft = Draft & { birthDate: string; sex: Sex; goal: Goal; activity: ActivityLevel };

export function isComplete(draft: Draft): draft is CompleteDraft {
  return Boolean(draft.birthDate && !isTeen(draft.birthDate) && draft.sex && draft.goal && draft.activity);
}

export type TeenDraft = Draft & { birthDate: string; goal: Goal; activity: ActivityLevel };

export function isTeenComplete(draft: Draft): draft is TeenDraft {
  return Boolean(isTeen(draft.birthDate) && draft.goal && TEEN_GOALS.includes(draft.goal) && draft.activity);
}

export function habitGoalsOf(draft: TeenDraft): HabitGoals {
  return draft.customHabits ?? suggestHabitGoals(draft.activity);
}

export function goalsOf(draft: CompleteDraft, today = toIsoDate(new Date())): Goals {
  return draft.customGoals ?? suggestGoals({ ...draft, age: ageOn(draft.birthDate, today) });
}
