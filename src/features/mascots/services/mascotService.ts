import { toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

import { isMascotId, type MascotId } from '../registry';

export type MascotInfo = {
  id: MascotId;
  name: string;
  role: string;
  description: string;
  unlockLevel: number | null;
  unlocked: boolean;
  primary: boolean;
};

export const mascotService = {
  async list(userId: string): Promise<MascotInfo[]> {
    const [catalog, owned] = await Promise.all([
      supabase.from('mascots').select('id, name, role, description, unlock_level').order('sort_order'),
      supabase.from('user_mascots').select('mascot_id, is_primary').eq('user_id', userId),
    ]);
    if (catalog.error) throw toAppError(catalog.error);
    if (owned.error) throw toAppError(owned.error);
    return catalog.data.flatMap((row) => {
      // Um mascote novo no banco só aparece quando este app tiver a arte dele.
      if (!isMascotId(row.id)) return [];
      const mine = owned.data.find((o) => o.mascot_id === row.id);
      return [{
        id: row.id, name: row.name, role: row.role, description: row.description,
        unlockLevel: row.unlock_level, unlocked: Boolean(mine), primary: mine?.is_primary ?? false,
      }];
    });
  },

  /** O banco recusa um mascote ainda bloqueado. */
  async setPrimary(id: MascotId): Promise<void> {
    const { error } = await supabase.rpc('set_primary_mascot', { p_mascot_id: id });
    if (error) throw toAppError(error);
  },
};
