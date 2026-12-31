export const BASE_UNITS = ['g', 'ml'] as const;
export type BaseUnit = (typeof BASE_UNITS)[number];

export const FOOD_SOURCES = ['taco', 'usda', 'user'] as const;
export type FoodSource = (typeof FOOD_SOURCES)[number];

/** Nulo = sem informação, que não é o mesmo que zero. */
export type Nutrients = { kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null };

export type Food = {
  id: string;
  name: string;
  preparation: string | null;
  baseUnit: BaseUnit;
  /** Valores por 100 da unidade base. */
  per100: Nutrients;
  source: FoodSource;
  servings: { label: string; amount: number }[];
};

/** Alimento próprio, com os valores de uma porção. O ID vem do app, para salvar de novo sem duplicar. */
export type NewFood = { id: string; name: string; servingAmount: number; baseUnit: BaseUnit } & Nutrients & { kcal: number };
