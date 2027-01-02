export const SEXES = ['female', 'male'] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = ['lose_weight', 'maintain', 'gain_muscle', 'build_habits', 'care_health'] as const;
/** Dos 13 aos 17 anos, o app não sugere emagrecer. */
export const TEEN_GOALS: readonly Goal[] = ['maintain', 'gain_muscle', 'build_habits', 'care_health'];
export type Goal = (typeof GOALS)[number];

export const DIETARY_PREFERENCES = ['vegetarian', 'vegan', 'lactose_free', 'gluten_free'] as const;
export type DietaryPreference = (typeof DIETARY_PREFERENCES)[number];

/** Plano próprio, estimativa (só adultos) ou só água e treinos (só menores de 18). */
export type GoalMode = 'plan' | 'estimate' | 'none';
