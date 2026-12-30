export const SEXES = ['female', 'male'] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = ['lose_weight', 'maintain', 'gain_muscle', 'build_habits', 'care_health'] as const;
/** Os únicos objetivos dos 13 aos 17 anos: nenhum fala de peso. */
export const TEEN_GOALS: readonly Goal[] = ['build_habits', 'care_health'];
export type Goal = (typeof GOALS)[number];
