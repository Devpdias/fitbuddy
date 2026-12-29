import { z } from 'zod';

import { ACTIVITY_LEVELS, GOALS, SEXES, type Goal } from '@/features/health/domain/types';
import type { Goals } from '@/features/health/domain/formulas';
import { AppError, toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

const profileSchema = z
  .object({
    id: z.string(),
    display_name: z.string(),
    birth_date: z.string().nullable(),
    sex: z.enum(SEXES).nullable(),
    height_cm: z.number().nullable(),
    activity_level: z.enum(ACTIVITY_LEVELS).nullable(),
    goal: z.enum(GOALS).nullable(),
    onboarded_at: z.string().nullable(),
    created_at: z.string(),
  })
  .transform((row) => ({
    id: row.id,
    displayName: row.display_name,
    birthDate: row.birth_date,
    sex: row.sex,
    heightCm: row.height_cm,
    activity: row.activity_level,
    goal: row.goal,
    onboarded: row.onboarded_at !== null,
    createdAt: row.created_at,
  }));
export type Profile = z.output<typeof profileSchema>;

export const profileService = {
  async getProfile(userId: string): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, birth_date, sex, height_cm, activity_level, goal, onboarded_at, created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw toAppError(error);
    // Sessão guardada de uma conta que não existe mais.
    if (!data) throw new AppError('session_expired');
    return profileSchema.parse(data);
  },

  async updateGoal(userId: string, goal: Goal): Promise<void> {
    const { error } = await supabase.from('profiles').update({ goal }).eq('id', userId);
    if (error) throw toAppError(error);
  },

  /** Metas em vigor e o peso mais recente, usado para recalcular os macros. */
  async getGoals(userId: string): Promise<{ goals: Goals; weightKg: number }> {
    const [goals, water, weight] = await Promise.all([
      supabase.from('user_goals').select('calories_kcal, protein_g, carbs_g, fat_g, workouts_per_week')
        .eq('user_id', userId).order('valid_from', { ascending: false }).limit(1).single(),
      supabase.from('water_goals').select('goal_ml')
        .eq('user_id', userId).order('valid_from', { ascending: false }).limit(1).single(),
      supabase.from('body_measurements').select('weight_kg')
        .eq('user_id', userId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).single(),
    ]);
    if (goals.error) throw toAppError(goals.error);
    if (water.error) throw toAppError(water.error);
    if (weight.error) throw toAppError(weight.error);
    return {
      goals: {
        calories: goals.data.calories_kcal,
        proteinG: goals.data.protein_g,
        carbsG: goals.data.carbs_g,
        fatG: goals.data.fat_g,
        workoutsPerWeek: goals.data.workouts_per_week,
        waterMl: water.data.goal_ml,
      },
      weightKg: Number(weight.data.weight_kg),
    };
  },

  async saveGoals(goals: Goals): Promise<void> {
    const { error } = await supabase.rpc('save_goals', {
      p_calories_kcal: goals.calories,
      p_protein_g: goals.proteinG,
      p_carbs_g: goals.carbsG,
      p_fat_g: goals.fatG,
      p_workouts_per_week: goals.workoutsPerWeek,
      p_water_ml: goals.waterMl,
    });
    if (error) throw toAppError(error);
  },
};
