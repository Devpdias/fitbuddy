import type { ActivityLevel, Goal, Sex } from './types';

/**
 * Estimativas. Não são diagnóstico nem prescrição.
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
 * Gasto energético estimado (EER) dos 3 aos 18 anos, das Dietary Reference Intakes for Energy (2023):
 * constante + idade × anos + altura × cm + peso × kg + custo do crescimento. Fontes: docs/formulas.md
 */
type EnergyEquation = { base: number; age: number; height: number; weight: number };
const TEEN_EQUATIONS: Record<Sex, Record<'inactive' | 'lowActive' | 'active' | 'veryActive', EnergyEquation>> = {
  male: {
    inactive: { base: -447.51, age: 3.68, height: 13.01, weight: 13.15 },
    lowActive: { base: 19.12, age: 3.68, height: 8.62, weight: 20.28 },
    active: { base: -388.19, age: 3.68, height: 12.66, weight: 20.46 },
    veryActive: { base: -671.75, age: 3.68, height: 15.38, weight: 23.25 },
  },
  female: {
    inactive: { base: 55.59, age: -22.25, height: 8.43, weight: 17.07 },
    lowActive: { base: -297.54, age: -22.25, height: 12.77, weight: 14.73 },
    active: { base: -189.55, age: -22.25, height: 11.74, weight: 18.34 },
    veryActive: { base: -709.59, age: -22.25, height: 18.22, weight: 14.25 },
  },
};
const TEEN_ACTIVITY = {
  sedentary: 'inactive', light: 'lowActive', moderate: 'lowActive', active: 'active', very_active: 'veryActive',
} as const;
const ADULT_AGE = 18;
/** Dentro das faixas de 4 a 18 anos: proteína de 10 a 30%, gordura de 25 a 35%. O resto é carboidrato. */
const TEEN_MACRO_SHARE = { protein: 0.2, fat: 0.3 };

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

/** Gasto estimado dos 13 aos 17 anos, com o custo do crescimento e sem nenhum corte. */
export function teenEnergyRequirement(p: Omit<BodyProfile, 'goal'>): number {
  const { base, age, height, weight } = TEEN_EQUATIONS[p.sex][TEEN_ACTIVITY[p.activity]];
  const growth = p.age < 14 ? { male: 25, female: 30 }[p.sex] : 20;
  return base + age * p.age + height * p.heightCm + weight * p.weightKg + growth;
}

/**
 * Menor meta calórica aceita para esta pessoa. Dos 13 aos 17, é o gasto estimado de um dia parado;
 * o banco repete a conta em private.teen_calorie_floor(). Mude os dois juntos.
 */
export function personalCalorieFloor(p: Omit<BodyProfile, 'goal'>): number {
  if (p.age >= ADULT_AGE) return calorieFloor(basalMetabolicRate(p));
  const { min, max, step } = GOAL_LIMITS.calories;
  const atRest = teenEnergyRequirement({ ...p, activity: 'sedentary' });
  // A conta exata tem até 3 casas. Tira o erro do ponto flutuante para dar o mesmo que o banco.
  return clamp(Math.floor(Math.round(atRest * 1000) / 1000 / step) * step, min, max);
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

/** Antes dos 18, calorias só contam se vieram da estimativa ou de um profissional. */
export function energyInUse(saved: Pick<GoalSet, 'energy' | 'source' | 'professionalConfirmed'>, teen: boolean): EnergyGoals | null {
  return teen && saved.source !== 'suggested' && !saved.professionalConfirmed ? null : saved.energy;
}

export function sameEnergy(a: EnergyDraft, b: EnergyDraft): boolean {
  return a.calories === b.calories && a.proteinG === b.proteinG && a.carbsG === b.carbsG && a.fatG === b.fatG;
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

/** Repõe o gasto do dia. O objetivo não muda as calorias nessa idade. */
function suggestTeenGoals(p: BodyProfile): Goals {
  const { max, step } = GOAL_LIMITS.calories;
  const calories = clamp(roundTo(teenEnergyRequirement(p), step), personalCalorieFloor(p), max);
  const proteinG = Math.round((calories * TEEN_MACRO_SHARE.protein) / KCAL.protein);
  const fatG = Math.round((calories * TEEN_MACRO_SHARE.fat) / KCAL.fat);
  const carbsG = Math.floor((calories - proteinG * KCAL.protein - fatG * KCAL.fat) / KCAL.carbs);
  return { calories, proteinG, carbsG, fatG, ...suggestHabitGoals(p.activity) };
}

export function suggestGoals(p: BodyProfile): Goals {
  if (p.age < ADULT_AGE) return suggestTeenGoals(p);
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
