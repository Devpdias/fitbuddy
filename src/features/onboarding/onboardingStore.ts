import { create } from 'zustand';

import { isTeen } from '@/features/health/domain/birthDate';
import {
  NO_ENERGY, energyOf, habitsOf, suggestGoals, suggestHabitGoals,
  type EnergyDraft, type GoalSet, type GoalsDraft, type HabitGoals,
} from '@/features/health/domain/formulas';
import { TEEN_GOALS, type ActivityLevel, type Goal, type GoalMode, type Sex } from '@/features/health/domain/types';
import { ageOn, toIsoDate } from '@/lib/dates';

export const DIETARY_PREFERENCES = ['vegetarian', 'vegan', 'lactose_free', 'gluten_free'] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

/** Só na memória: são dados de saúde e o fluxo leva poucos minutos. */
type Draft = {
  /** Conta que preencheu o cadastro, para o rascunho não passar para outra. */
  email: string | null;
  birthDate: string | null;
  /** Aceitou o aviso para menores de 18 anos. */
  teenNotice: boolean;
  sex: Sex | null;
  genderIdentity: string;
  goal: Goal | null;
  heightCm: number;
  weightKg: number;
  /** Menores de 18 escolhem se informam altura e peso. Sem isso, os valores acima não são enviados. */
  shareBody: boolean;
  activity: ActivityLevel | null;
  dietary: DietaryPreference[];
  goalMode: GoalMode | null;
  plan: EnergyDraft;
  /** null = usar a estimativa calculada. */
  customGoals: GoalsDraft | null;
  /** Água e treinos de quem não usa a estimativa. null = usar a sugestão. */
  customHabits: HabitGoals | null;
};

type Resumed = {
  goal: Goal | null;
  activity: ActivityLevel | null;
  heightCm: number | null;
  weightKg: number | null;
  saved: { habits: HabitGoals; energy: EnergyDraft | null } | undefined;
};

type Store = Draft & {
  set: (change: Partial<Omit<Draft, 'plan' | 'customGoals' | 'customHabits'>>) => void;
  setGoals: (goals: GoalsDraft) => void;
  /** Quem fez 18 anos volta ao onboarding com o que já tinha informado. */
  resume: (known: Resumed) => void;
  reset: () => void;
};

const empty: Draft = {
  email: null, birthDate: null, teenNotice: false, sex: null, genderIdentity: '', goal: null,
  heightCm: 170, weightKg: 70, shareBody: false, activity: null, dietary: [],
  goalMode: null, plan: NO_ENERGY, customGoals: null, customHabits: null,
};

const AFFECTS_GOALS = ['birthDate', 'sex', 'goal', 'heightCm', 'weightKg', 'activity'] as const;

export const useOnboardingStore = create<Store>((set) => ({
  ...empty,
  set: (change) =>
    set((state) => {
      const recalculates = AFFECTS_GOALS.some((key) => key in change && change[key] !== state[key]);
      const next = { ...change, ...(recalculates ? { customGoals: null } : {}) };
      if (!change.birthDate) return next;
      const teen = isTeen(change.birthDate);
      // As opções de metas mudam com a idade.
      const goalMode = teen === isTeen(state.birthDate) ? (next.goalMode ?? state.goalMode) : (next.goalMode ?? null);
      if (!teen) return { ...next, goalMode };
      // Não guarda o que o app não pergunta nem oferece a menores de 18.
      const goal = next.goal ?? state.goal;
      return { ...next, goalMode, sex: null, goal: goal && TEEN_GOALS.includes(goal) ? goal : null };
    }),
  setGoals: (goals) =>
    set((state) => {
      if (state.goalMode === 'estimate') return { customGoals: goals };
      const { calories, proteinG, carbsG, fatG } = goals;
      return { customHabits: habitsOf(goals), ...(state.goalMode === 'plan' ? { plan: { calories, proteinG, carbsG, fatG } } : {}) };
    }),
  resume: ({ goal, activity, heightCm, weightKg, saved }) =>
    set({
      goal, activity,
      ...(heightCm ? { heightCm } : {}),
      ...(weightKg ? { weightKg } : {}),
      ...(saved ? { customHabits: saved.habits } : {}),
      ...(saved?.energy ? { plan: saved.energy, goalMode: 'plan' as const } : {}),
    }),
  reset: () => set(empty),
}));

export type CompleteDraft = Draft & { birthDate: string; sex: Sex; goal: Goal; activity: ActivityLevel };

export function isComplete(draft: Draft): draft is CompleteDraft {
  return Boolean(draft.birthDate && !isTeen(draft.birthDate) && draft.sex && draft.goal && draft.activity);
}

export type TeenDraft = Draft & { birthDate: string; goal: Goal; activity: ActivityLevel };

export function isTeenComplete(draft: Draft): draft is TeenDraft {
  return Boolean(isTeen(draft.birthDate) && draft.teenNotice && draft.goal && TEEN_GOALS.includes(draft.goal) && draft.activity);
}

/** Metas da opção escolhida, mesmo incompletas. null enquanto não há opção ou faltam dados. */
export function goalsDraftOf(draft: Draft, today = toIsoDate(new Date())): GoalsDraft | null {
  const adult = isComplete(draft);
  if (!draft.goalMode || (!adult && !isTeenComplete(draft))) return null;
  const estimate = adult ? suggestGoals({ ...draft, age: ageOn(draft.birthDate, today) }) : null;
  if (draft.goalMode === 'estimate') return draft.customGoals ?? estimate;
  const habits = draft.customHabits ?? habitsOf(estimate ?? suggestHabitGoals(draft.activity));
  return { ...habits, ...(draft.goalMode === 'plan' ? draft.plan : NO_ENERGY) };
}

/** Metas prontas para gravar, ou null se ainda falta algo. */
export function goalSetOf(draft: Draft, today?: string): GoalSet | null {
  const goals = goalsDraftOf(draft, today);
  if (!goals) return null;
  const energy = energyOf(goals);
  if (!energy && draft.goalMode !== 'none') return null;
  const edited = draft.goalMode === 'estimate' ? draft.customGoals : draft.customHabits;
  return { habits: habitsOf(goals), energy, source: draft.goalMode === 'plan' ? 'plan' : edited ? 'manual' : 'suggested' };
}
