import { create } from 'zustand';

import { suggestGoals, type Goals } from '@/features/health/domain/formulas';
import type { ActivityLevel, Goal, Sex } from '@/features/health/domain/types';
import { ageOn, toIsoDate } from '@/lib/dates';

export const DIETARY_PREFERENCES = ['vegetarian', 'vegan', 'lactose_free', 'gluten_free'] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

/** Só na memória: são dados de saúde e o fluxo leva poucos minutos. */
type Draft = {
  birthDate: string | null;
  sex: Sex | null;
  genderIdentity: string;
  goal: Goal | null;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel | null;
  dietary: DietaryPreference[];
  /** null = usar a sugestão calculada. */
  customGoals: Goals | null;
};

type Store = Draft & {
  set: (change: Partial<Omit<Draft, 'customGoals'>>) => void;
  setGoals: (goals: Goals) => void;
  reset: () => void;
};

const empty: Draft = {
  birthDate: null, sex: null, genderIdentity: '', goal: null,
  heightCm: 170, weightKg: 70, activity: null, dietary: [], customGoals: null,
};

const AFFECTS_GOALS = ['birthDate', 'sex', 'goal', 'heightCm', 'weightKg', 'activity'] as const;

export const useOnboardingStore = create<Store>((set) => ({
  ...empty,
  set: (change) =>
    set((state) => {
      const recalculates = AFFECTS_GOALS.some((key) => key in change && change[key] !== state[key]);
      return { ...change, customGoals: recalculates ? null : state.customGoals };
    }),
  setGoals: (customGoals) => set({ customGoals }),
  reset: () => set(empty),
}));

export type CompleteDraft = Draft & { birthDate: string; sex: Sex; goal: Goal; activity: ActivityLevel };

export function isComplete(draft: Draft): draft is CompleteDraft {
  return Boolean(draft.birthDate && draft.sex && draft.goal && draft.activity);
}

export function goalsOf(draft: CompleteDraft, today = toIsoDate(new Date())): Goals {
  return draft.customGoals ?? suggestGoals({ ...draft, age: ageOn(draft.birthDate, today) });
}
