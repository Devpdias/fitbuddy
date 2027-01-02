import { create } from 'zustand';

import { isTeen } from '@/features/health/domain/birthDate';
import {
  GOAL_LIMITS, NO_ENERGY, energyOf, habitsOf, personalCalorieFloor, sameEnergy, suggestGoals, suggestHabitGoals,
  type EnergyDraft, type GoalSet, type GoalSource, type GoalsDraft, type HabitGoals,
} from '@/features/health/domain/formulas';
import { TEEN_GOALS, type ActivityLevel, type DietaryPreference, type Goal, type GoalMode, type Sex } from '@/features/health/domain/types';
import { ageOn, toIsoDate } from '@/lib/dates';

/** Só na memória: são dados de saúde e o fluxo leva poucos minutos. */
type Draft = {
  /** Conta que preencheu o cadastro, para o rascunho não passar para outra. */
  email: string | null;
  birthDate: string | null;
  /** Aceitou o aviso para menores de 18 anos. */
  teenNotice: boolean;
  sex: Sex | null;
  /** A pessoa escolheu não informar o sexo. Diferente de ainda não ter respondido. */
  sexUndisclosed: boolean;
  genderIdentity: string;
  goal: Goal | null;
  heightCm: number;
  weightKg: number;
  /** Altura e peso são opcionais. Sem isso, os valores acima não são enviados. */
  shareBody: boolean;
  activity: ActivityLevel | null;
  dietary: DietaryPreference[];
  goalMode: GoalMode | null;
  plan: EnergyDraft;
  /** Menor de 18 anos confirmou que um profissional definiu o plano. */
  professionalConfirmed: boolean;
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
  genderIdentity: string | null;
  dietary: DietaryPreference[];
  saved: { habits: HabitGoals; energy: EnergyDraft | null; source: GoalSource } | undefined;
};

type Store = Draft & {
  set: (change: Change) => void;
  setGoals: (goals: GoalsDraft) => void;
  /** Quem fez 18 anos volta ao onboarding com o que já tinha informado. */
  resume: (known: Resumed) => void;
  reset: () => void;
};

const empty: Draft = {
  email: null, birthDate: null, teenNotice: false, sex: null, sexUndisclosed: false, genderIdentity: '', goal: null,
  heightCm: 170, weightKg: 70, shareBody: false, activity: null, dietary: [],
  goalMode: null, plan: NO_ENERGY, professionalConfirmed: false, customGoals: null, customHabits: null,
};

const AFFECTS_GOALS = ['birthDate', 'sex', 'goal', 'heightCm', 'weightKg', 'shareBody', 'activity'] as const;

type Change = Partial<Omit<Draft, 'plan' | 'customGoals' | 'customHabits'>>;

/** Aplica a mudança e descarta as respostas que deixaram de valer com ela. */
function settle(state: Draft, change: Change): Draft {
  const next = { ...state, ...change };
  if (AFFECTS_GOALS.some((key) => next[key] !== state[key])) next.customGoals = null;
  if (change.sex) next.sexUndisclosed = false;
  else if (next.sexUndisclosed) next.sex = null;

  const teen = isTeen(next.birthDate);
  if (change.birthDate && (state.birthDate === null || teen !== isTeen(state.birthDate))) {
    // As opções de metas e o que é opcional mudam com a idade.
    next.goalMode = change.goalMode ?? null;
    next.shareBody = change.shareBody ?? !teen;
    next.professionalConfirmed = change.professionalConfirmed ?? false;
  }
  if (change.birthDate && teen && next.goal && !TEEN_GOALS.includes(next.goal)) next.goal = null;
  // Sem sexo, altura ou peso não há estimativa.
  if (next.goalMode === 'estimate' && !(next.sex && next.shareBody)) next.goalMode = null;
  // A confirmação vale para os números que o profissional definiu: não passa da estimativa ao plano nem volta.
  if (next.goalMode !== state.goalMode && (next.goalMode === 'estimate' || state.goalMode === 'estimate')) {
    next.professionalConfirmed = false;
  }
  return next;
}

export const useOnboardingStore = create<Store>((set) => ({
  ...empty,
  set: (change) => set((state) => settle(state, change)),
  setGoals: (goals) =>
    set((state) => {
      const current = goalsDraftOf(state);
      const professionalConfirmed = state.professionalConfirmed && current !== null && sameEnergy(goals, current);
      if (state.goalMode === 'estimate') return { customGoals: goals, professionalConfirmed };
      const { calories, proteinG, carbsG, fatG } = goals;
      return { customHabits: habitsOf(goals), professionalConfirmed, ...(state.goalMode === 'plan' ? { plan: { calories, proteinG, carbsG, fatG } } : {}) };
    }),
  resume: ({ goal, activity, heightCm, weightKg, genderIdentity, dietary, saved }) =>
    set((state) => ({
      goal, activity, dietary,
      // O que a pessoa acabou de escrever vale mais que o salvo.
      genderIdentity: state.genderIdentity || (genderIdentity ?? ''),
      // Sem as duas medidas, os valores iniciais não podem virar dados dela.
      shareBody: heightCm !== null && weightKg !== null,
      ...(heightCm ? { heightCm } : {}),
      ...(weightKg ? { weightKg } : {}),
      ...(saved ? { customHabits: saved.habits } : {}),
      // A estimativa de antes dos 18 não é um plano da pessoa: a de adulto é outra.
      ...(saved?.energy && saved.source !== 'suggested' ? { plan: saved.energy, goalMode: 'plan' as const } : {}),
    })),
  reset: () => set(empty),
}));

export type CompleteDraft = Draft & { birthDate: string; goal: Goal; activity: ActivityLevel };

/** Adulto que respondeu tudo. Sexo, altura e peso podem não ter sido informados. */
export function isComplete(draft: Draft): draft is CompleteDraft {
  return Boolean(
    draft.birthDate && !isTeen(draft.birthDate) && (draft.sex || draft.sexUndisclosed) && draft.goal && draft.activity,
  );
}

/** A estimativa precisa de sexo, altura e peso. */
export function canEstimate(draft: Draft): draft is CompleteDraft & { sex: Sex } {
  return (isComplete(draft) || isTeenComplete(draft)) && draft.sex !== null && draft.shareBody;
}

export type TeenDraft = Draft & { birthDate: string; goal: Goal; activity: ActivityLevel };

export function isTeenComplete(draft: Draft): draft is TeenDraft {
  return Boolean(isTeen(draft.birthDate) && draft.teenNotice && draft.goal && TEEN_GOALS.includes(draft.goal) && draft.activity);
}

/** Metas da opção escolhida, mesmo incompletas. null enquanto não há opção ou faltam dados. */
export function goalsDraftOf(draft: Draft, today = toIsoDate(new Date())): GoalsDraft | null {
  if (!draft.goalMode || !(isComplete(draft) || isTeenComplete(draft))) return null;
  const estimate = canEstimate(draft) ? suggestGoals({ ...draft, age: ageOn(draft.birthDate, today) }) : null;
  if (draft.goalMode === 'estimate') return estimate && (draft.customGoals ?? estimate);
  const habits = draft.customHabits ?? habitsOf(estimate ?? suggestHabitGoals(draft.activity));
  return { ...habits, ...(draft.goalMode === 'plan' ? draft.plan : NO_ENERGY) };
}

/** Menor meta calórica aceita. O plano de um adulto segue só o limite geral. */
export function minCaloriesOf(draft: Draft, today = toIsoDate(new Date())): number {
  if (!canEstimate(draft) || (!isTeen(draft.birthDate) && draft.goalMode !== 'estimate')) return GOAL_LIMITS.calories.min;
  return personalCalorieFloor({ ...draft, age: ageOn(draft.birthDate, today) });
}

/** Metas prontas para gravar, ou null se ainda falta algo. */
export function goalSetOf(draft: Draft, today = toIsoDate(new Date())): GoalSet | null {
  const goals = goalsDraftOf(draft, today);
  if (!goals) return null;
  const energy = energyOf(goals);
  if (!energy && draft.goalMode !== 'none') return null;
  const teen = isTeen(draft.birthDate);
  const edited = draft.goalMode === 'estimate'
    ? draft.customGoals && !(teen && canEstimate(draft) && sameEnergy(goals, suggestGoals({ ...draft, age: ageOn(draft.birthDate, today) })))
    : draft.customHabits;
  const source = draft.goalMode === 'plan' ? 'plan' : edited ? 'manual' : 'suggested';
  // Antes dos 18, só a estimativa sem mudança dispensa o profissional.
  const needsProfessional = teen && energy !== null && source !== 'suggested';
  if (needsProfessional && !draft.professionalConfirmed) return null;
  if (teen && energy && energy.calories < minCaloriesOf(draft, today)) return null;
  return { habits: habitsOf(goals), energy, source, professionalConfirmed: needsProfessional };
}
