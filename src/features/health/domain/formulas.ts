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
  protein: { min: 0, max: 250, step: 2 },
  carbs: { min: 0, max: 1200, step: 5 },
  fat: { min: 0, max: 400, step: 2 },
  waterMl: { min: 1000, max: 5000, step: 250 },
  workouts: { min: 1, max: 7, step: 1 },
} as const;

/**
 * Menor meta de calorias aceita dos 13 aos 17 anos. Por ora é o mínimo geral do app:
 * falta um nutricionista definir o valor para essa idade.
 * O banco decide, em private.teen_calorie_floor(). Mude os dois juntos.
 */
export const TEEN_CALORIE_FLOOR: number = GOAL_LIMITS.calories.min;

/** Menor proteína que a estimativa sugere. Um plano próprio pode ter menos. */
const MIN_SUGGESTED_PROTEIN = 50;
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

/** Metas que não dependem do corpo. */
export type HabitGoals = { waterMl: number; workoutsPerWeek: number };
export type EnergyGoals = { calories: number; proteinG: number; carbsG: number; fatG: number };
export type Goals = HabitGoals & EnergyGoals;

/** Metas durante a edição: null é um valor que falta ou ainda não é válido. */
export type EnergyDraft = { [K in keyof EnergyGoals]: number | null };
export type GoalsDraft = HabitGoals & EnergyDraft;

export const NO_ENERGY: EnergyDraft = { calories: null, proteinG: null, carbsG: null, fatG: null };

/** De onde as metas vieram: da estimativa, de um ajuste nela ou do plano da pessoa. */
export const GOAL_SOURCES = ['suggested', 'manual', 'plan'] as const;
export type GoalSource = (typeof GOAL_SOURCES)[number];

/** Metas prontas para gravar. Sem energia, a pessoa acompanha só água e treinos. */
export type GoalSet = {
  habits: HabitGoals;
  energy: EnergyGoals | null;
  source: GoalSource;
  /** Menor de 18 anos confirmou que um profissional definiu o plano. */
  professionalConfirmed: boolean;
};

/** As quatro metas de energia, ou null se faltar alguma. */
export function energyOf({ calories, proteinG, carbsG, fatG }: EnergyDraft): EnergyGoals | null {
  if (calories === null || proteinG === null || carbsG === null || fatG === null) return null;
  return { calories, proteinG, carbsG, fatG };
}

/** Calorias de menor de 18 anos só contam com a confirmação do profissional. */
export function energyInUse(saved: Pick<GoalSet, 'energy' | 'professionalConfirmed'>, teen: boolean): EnergyGoals | null {
  return teen && !saved.professionalConfirmed ? null : saved.energy;
}

export function habitsOf({ waterMl, workoutsPerWeek }: HabitGoals): HabitGoals {
  return { waterMl, workoutsPerWeek };
}

export function macroCalories(g: Pick<EnergyGoals, 'proteinG' | 'carbsG' | 'fatG'>): number {
  return g.proteinG * KCAL.protein + g.carbsG * KCAL.carbs + g.fatG * KCAL.fat;
}

/** Diferença entre os macros e a energia que vale avisar. Um plano arredondado não passa disso. */
export function goalsDisagree(g: EnergyGoals): boolean {
  return Math.abs(macroCalories(g) - g.calories) > g.calories * 0.1;
}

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

/** Ponto de partida fixo: dos 13 aos 17, informar o peso é opcional. */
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
    MIN_SUGGESTED_PROTEIN,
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
