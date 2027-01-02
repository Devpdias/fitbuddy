import { z } from 'zod';

import { DIETARY_PREFERENCES } from '@/features/health/domain/types';
import { toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

const preferencesSchema = z
  .object({
    show_calories: z.boolean(),
    reduce_motion: z.boolean(),
    buddy_tips: z.boolean(),
    dietary_preferences: z.array(z.enum(DIETARY_PREFERENCES)),
  })
  .transform((row) => ({
    showCalories: row.show_calories,
    reduceMotion: row.reduce_motion,
    buddyTips: row.buddy_tips,
    dietary: row.dietary_preferences,
  }));
export type Preferences = z.output<typeof preferencesSchema>;

export const preferencesService = {
  async get(userId: string): Promise<Preferences> {
    const { data, error } = await supabase
      .from('user_preferences')
      .select('show_calories, reduce_motion, buddy_tips, dietary_preferences')
      .eq('user_id', userId)
      .single();
    if (error) throw toAppError(error);
    return preferencesSchema.parse(data);
  },

  /** Só o que veio em `change` é gravado. */
  async update(userId: string, change: Partial<Preferences>): Promise<void> {
    const { error } = await supabase
      .from('user_preferences')
      .update({
        ...(change.showCalories === undefined ? {} : { show_calories: change.showCalories }),
        ...(change.reduceMotion === undefined ? {} : { reduce_motion: change.reduceMotion }),
        ...(change.buddyTips === undefined ? {} : { buddy_tips: change.buddyTips }),
        ...(change.dietary === undefined ? {} : { dietary_preferences: change.dietary }),
      })
      .eq('user_id', userId);
    if (error) throw toAppError(error);
  },
};
