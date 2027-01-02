import { z } from 'zod';

import { ACTIVITY_LEVELS, GOALS, SEXES, type Goal, type Sex } from '@/features/health/domain/types';
import { GOAL_SOURCES, energyOf, type GoalSet } from '@/features/health/domain/formulas';
import { AppError, toAppError } from '@/lib/errors';
import { toIsoDate } from '@/lib/dates';
import { nullable } from '@/lib/rpc';
import { supabase } from '@/lib/supabase';

import { isSetUp } from '../domain/setup';

const profileSchema = z
  .object({
    id: z.string(),
    display_name: z.string(),
    gender_identity: z.string().nullable(),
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
    genderIdentity: row.gender_identity,
    birthDate: row.birth_date,
    sex: row.sex,
    heightCm: row.height_cm,
    activity: row.activity_level,
    goal: row.goal,
    onboarded: isSetUp({ onboardedAt: row.onboarded_at, birthDate: row.birth_date }),
    createdAt: row.created_at,
  }));
export type Profile = z.output<typeof profileSchema>;

/** Energia e peso podem faltar para quem tem menos de 18 anos. */
export type SavedGoals = GoalSet & { weightKg: number | null };

export type ProfileChange = {
  displayName: string;
  genderIdentity: string | null;
  sex: Sex | null;
  heightCm: number | null;
  /** null = o peso não mudou, e nenhuma medida é gravada. */
  weightKg: number | null;
};

export const profileService = {
  async getProfile(userId: string): Promise<Profile> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, gender_identity, birth_date, sex, height_cm, activity_level, goal, onboarded_at, created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error) throw toAppError(error);
    // Sessão guardada de uma conta que não existe mais.
    if (!data) throw new AppError('session_expired');
    return profileSchema.parse(data);
  },

  /** São duas gravações: se a segunda falhar, salvar de novo repete as duas sem duplicar nada. */
  async updateProfile(userId: string, change: ProfileChange): Promise<void> {
    const profile = await supabase
      .from('profiles')
      .update({
        display_name: change.displayName.trim(),
        gender_identity: change.genderIdentity?.trim() || null,
        sex: change.sex,
        height_cm: change.heightCm,
      })
      .eq('id', userId);
    if (profile.error) throw toAppError(profile.error);
    if (change.weightKg === null) return;
    const weight = await supabase
      .from('body_measurements')
      .upsert(
        { user_id: userId, measured_on: toIsoDate(new Date()), weight_kg: change.weightKg },
        { onConflict: 'user_id,measured_on' },
      );
    if (weight.error) throw toAppError(weight.error);
  },

  async updateGoal(userId: string, goal: Goal): Promise<void> {
    const { error } = await supabase.from('profiles').update({ goal }).eq('id', userId);
    if (error) throw toAppError(error);
  },

  /** Metas em vigor e o peso mais recente, usado para recalcular a estimativa. */
  async getGoals(userId: string): Promise<SavedGoals> {
    const [goals, water, weight] = await Promise.all([
      supabase.from('user_goals').select('calories_kcal, protein_g, carbs_g, fat_g, workouts_per_week, source, professional_confirmed')
        .eq('user_id', userId).order('valid_from', { ascending: false }).limit(1).single(),
      supabase.from('water_goals').select('goal_ml')
        .eq('user_id', userId).order('valid_from', { ascending: false }).limit(1).single(),
      supabase.from('body_measurements').select('weight_kg')
        .eq('user_id', userId).not('weight_kg', 'is', null).order('measured_on', { ascending: false }).limit(1).maybeSingle(),
    ]);
    if (goals.error) throw toAppError(goals.error);
    if (water.error) throw toAppError(water.error);
    if (weight.error) throw toAppError(weight.error);
    const { calories_kcal: calories, protein_g: proteinG, carbs_g: carbsG, fat_g: fatG } = goals.data;
    return {
      habits: { workoutsPerWeek: goals.data.workouts_per_week, waterMl: water.data.goal_ml },
      energy: energyOf({ calories, proteinG, carbsG, fatG }),
      source: z.enum(GOAL_SOURCES).parse(goals.data.source),
      professionalConfirmed: goals.data.professional_confirmed,
      weightKg: weight.data ? Number(weight.data.weight_kg) : null,
    };
  },

  async saveGoals({ habits, energy, source, professionalConfirmed }: GoalSet): Promise<void> {
    const { error } = await supabase.rpc('save_goals', {
      p_calories_kcal: nullable(energy?.calories),
      p_protein_g: nullable(energy?.proteinG),
      p_carbs_g: nullable(energy?.carbsG),
      p_fat_g: nullable(energy?.fatG),
      p_workouts_per_week: habits.workoutsPerWeek,
      p_water_ml: habits.waterMl,
      p_source: source,
      p_professional_confirmed: professionalConfirmed,
    });
    if (error) throw toAppError(error);
  },
};
