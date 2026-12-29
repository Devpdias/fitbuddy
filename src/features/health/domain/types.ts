export const SEXES = ['female', 'male'] as const;
export type Sex = (typeof SEXES)[number];

export const ACTIVITY_LEVELS = ['sedentary', 'light', 'moderate', 'active', 'very_active'] as const;
export type ActivityLevel = (typeof ACTIVITY_LEVELS)[number];

export const GOALS = ['lose_weight', 'maintain', 'gain_muscle', 'build_habits', 'care_health'] as const;
export type Goal = (typeof GOALS)[number];
