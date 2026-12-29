import { getCalendars } from 'expo-localization';

import type { MascotId } from '@/features/mascots/registry';
import { toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import { goalsOf, type CompleteDraft } from '../onboardingStore';

export const onboardingService = {
  /** Uma única transação no servidor: ou grava tudo, ou nada. */
  async complete(draft: CompleteDraft, mascotId: MascotId): Promise<void> {
    const goals = goalsOf(draft);
    const { error } = await supabase.rpc('complete_onboarding', {
      p_birth_date: draft.birthDate,
      p_sex: draft.sex,
      p_gender_identity: draft.genderIdentity,
      p_height_cm: draft.heightCm,
      p_weight_kg: draft.weightKg,
      p_activity_level: draft.activity,
      p_goal: draft.goal,
      p_timezone: getCalendars()[0]?.timeZone ?? 'America/Sao_Paulo',
      p_dietary_preferences: draft.dietary,
      p_mascot_id: mascotId,
      p_calories_kcal: goals.calories,
      p_protein_g: goals.proteinG,
      p_carbs_g: goals.carbsG,
      p_fat_g: goals.fatG,
      p_workouts_per_week: goals.workoutsPerWeek,
      p_water_ml: goals.waterMl,
      p_goals_source: draft.customGoals ? 'manual' : 'suggested',
    });
    if (error) throw toAppError(error);
  },
};
