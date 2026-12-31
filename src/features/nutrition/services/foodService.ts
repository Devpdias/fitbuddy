import { z } from 'zod';

import { toAppError } from '@/lib/errors';
import { nullable } from '@/lib/rpc';
import { supabase } from '@/lib/supabase';

import { BASE_UNITS, FOOD_SOURCES, type Food, type NewFood } from '../domain/types';

const foodSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    preparation: z.string().nullable(),
    base_unit: z.enum(BASE_UNITS),
    kcal: z.number().nullable(),
    protein_g: z.number().nullable(),
    carbs_g: z.number().nullable(),
    fat_g: z.number().nullable(),
    source: z.enum(FOOD_SOURCES),
    servings: z.array(z.object({ label: z.string(), amount: z.number() })),
  })
  .transform((row): Food => ({
    id: row.id,
    name: row.name,
    preparation: row.preparation,
    baseUnit: row.base_unit,
    per100: { kcal: row.kcal, proteinG: row.protein_g, carbsG: row.carbs_g, fatG: row.fat_g },
    source: row.source,
    servings: row.servings,
  }));

export const foodService = {
  async search(query: string): Promise<Food[]> {
    const { data, error } = await supabase.rpc('search_foods', { p_query: query });
    if (error) throw toAppError(error);
    return z.array(foodSchema).parse(data);
  },

  async save(food: NewFood): Promise<void> {
    const { error } = await supabase.rpc('save_food', {
      p_id: food.id,
      p_name: food.name,
      p_serving_amount: food.servingAmount,
      p_base_unit: food.baseUnit,
      p_kcal: food.kcal,
      p_protein_g: nullable(food.proteinG),
      p_carbs_g: nullable(food.carbsG),
      p_fat_g: nullable(food.fatG),
    });
    if (error) throw toAppError(error);
  },

  async archive(id: string): Promise<void> {
    const { error } = await supabase.rpc('archive_food', { p_id: id });
    if (error) throw toAppError(error);
  },
};
