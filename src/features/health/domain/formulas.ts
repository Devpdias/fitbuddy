import type { ActivityLevel, Goal, Sex } from './types';

/**
 * Estimativas para adultos. Não são diagnóstico nem prescrição.
 * Origem e limites de cada regra: docs/formulas.md
 */
export const ACTIVITY_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

const CALORIE_ADJUSTMENT: Record<Goal, number> = {
  lose_weight: -300,
  maintain: 0,
  gain_muscle: 250,
  build_habits: 0,
  care_health: 0,
};

const PROTEIN_PER_KG: Record<Goal, number> = {
  lose_weight: 1.8,
  maintain: 1.6,
  gain_muscle: 2,
  build_habits: 1.6,
  care_health: 1.6,
};

export const GOAL_LIMITS = {
  calories: { min: 1200, max: 4500, step: 50 },
  protein: { min: 50, max: 250, step: 2 },
  waterMl: { min: 1000, max: 5000, step: 250 },
  workouts: { min: 1, max: 7, step: 1 },
} as const;

const KCAL = { protein: 4, carbs: 4, fat: 9 };
const UNDERWEIGHT_BMI = 18.5;
/** Teto de proteína e de gordura na sugestão, como fração das calorias. */
const MAX_MACRO_SHARE = 0.3;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const roundTo = (value: number, step: number) => Math.round(value / step) * step;

export function bmi(weightKg: number, heightCm: number): number {
  return weightKg / (heightCm / 100) ** 2;
}

/** Mifflin-St Jeor. */
export function basalMetabolicRate(p: { weightKg: number; heightCm: number; age: number; sex: Sex }): number {
  return 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'male' ? 5 : -161);
}

export function dailyEnergyExpenditure(bmr: number, activity: ActivityLevel): number {
  return bmr * ACTIVITY_FACTOR[activity];
}

/** Menor meta calórica aceita: nunca abaixo do gasto em repouso. */
export function calorieFloor(bmr: number): number {
  const { min, max, step } = GOAL_LIMITS.calories;
  return clamp(Math.ceil(bmr / step) * step, min, max);
}

/** Gordura por peso; o carboidrato completa as calorias. */
export function deriveFatAndCarbs(p: { calories: number; proteinG: number; weightKg: number }) {
  const fatG = Math.round(Math.min(p.weightKg, (p.calories * MAX_MACRO_SHARE) / KCAL.fat));
  const remaining = p.calories - p.proteinG * KCAL.protein - fatG * KCAL.fat;
  return { fatG, carbsG: Math.max(0, Math.floor(remaining / KCAL.carbs)) };
}

/** Metas que não dependem do corpo. São as únicas do modo adolescente. */
export type HabitGoals = { waterMl: number; workoutsPerWeek: number };

export type Goals = HabitGoals & {
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
};

export type BodyProfile = {
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  goal: Goal;
};

const SUGGESTED_WORKOUTS: Record<ActivityLevel, number> = {
  sedentary: 2,
  light: 3,
  moderate: 4,
  active: 5,
  very_active: 5,
};

/** Ponto de partida fixo, para não pedir o peso de adolescentes. */
const TEEN_WATER_ML = 1750;

export function suggestHabitGoals(activity: ActivityLevel): HabitGoals {
  return { waterMl: TEEN_WATER_ML, workoutsPerWeek: SUGGESTED_WORKOUTS[activity] };
}

export function suggestGoals(p: BodyProfile): Goals {
  const bmr = basalMetabolicRate(p);
  const underweight = bmi(p.weightKg, p.heightCm) < UNDERWEIGHT_BMI;
  // Abaixo da faixa de referência, a sugestão nunca é comer menos.
  const adjustment = underweight ? Math.max(0, CALORIE_ADJUSTMENT[p.goal]) : CALORIE_ADJUSTMENT[p.goal];

  const { calories: cal, protein, waterMl: water } = GOAL_LIMITS;
  const target = roundTo(dailyEnergyExpenditure(bmr, p.activity) + adjustment, cal.step);
  const calories = clamp(target, calorieFloor(bmr), cal.max);

  const proteinG = clamp(
    Math.round(Math.min(p.weightKg * PROTEIN_PER_KG[p.goal], (calories * MAX_MACRO_SHARE) / KCAL.protein)),
    protein.min,
    protein.max,
  );

  return {
    calories,
    proteinG,
    ...deriveFatAndCarbs({ calories, proteinG, weightKg: p.weightKg }),
    waterMl: clamp(roundTo(p.weightKg * 30, water.step), water.min, water.max),
    workoutsPerWeek: SUGGESTED_WORKOUTS[p.activity],
  };
}
