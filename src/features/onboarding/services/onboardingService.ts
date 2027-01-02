import { getCalendars } from 'expo-localization';

import { TEEN_NOTICE_VERSION } from '@/features/auth/legal';
import { isTeen } from '@/features/health/domain/birthDate';
import type { MascotId } from '@/features/mascots/registry';
import { AppError, toAppError } from '@/lib/errors';
import { nullable } from '@/lib/rpc';
import { supabase } from '@/lib/supabase';

import { goalSetOf, type CompleteDraft, type TeenDraft } from '../onboardingStore';

export const onboardingService = {
  /** Uma única transação no servidor: ou grava tudo, ou nada. */
  async complete(draft: CompleteDraft | TeenDraft, mascotId: MascotId): Promise<void> {
    const goals = goalSetOf(draft);
    if (!goals) throw new AppError('invalid_data');
    const teen = isTeen(draft.birthDate);
    const { error } = await supabase.rpc('complete_onboarding', {
      p_birth_date: draft.birthDate,
      p_sex: nullable(teen ? null : draft.sex),
      p_gender_identity: draft.genderIdentity,
      p_height_cm: nullable(draft.shareBody ? draft.heightCm : null),
      p_weight_kg: nullable(draft.shareBody ? draft.weightKg : null),
      p_activity_level: draft.activity,
      p_goal: draft.goal,
      p_timezone: getCalendars()[0]?.timeZone ?? 'America/Sao_Paulo',
      p_dietary_preferences: draft.dietary,
      p_mascot_id: mascotId,
      p_calories_kcal: nullable(goals.energy?.calories),
      p_protein_g: nullable(goals.energy?.proteinG),
      p_carbs_g: nullable(goals.energy?.carbsG),
      p_fat_g: nullable(goals.energy?.fatG),
      p_workouts_per_week: goals.habits.workoutsPerWeek,
      p_water_ml: goals.habits.waterMl,
      p_goals_source: goals.source,
      p_professional_confirmed: goals.professionalConfirmed,
      ...(teen ? { p_teen_notice_version: TEEN_NOTICE_VERSION } : {}),
    });
    if (error) throw toAppError(error);
  },
};
