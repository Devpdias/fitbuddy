import { z } from 'zod';

import { toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';

const consentSchema = z
  .object({
    document: z.enum(['terms', 'privacy', 'teen_notice']),
    version: z.string(),
    accepted_at: z.string(),
  })
  .transform((row) => ({ document: row.document, version: row.version, acceptedAt: row.accepted_at }));
export type Consent = z.output<typeof consentSchema>;

export const consentService = {
  /** Do mais novo para o mais antigo. */
  async list(userId: string): Promise<Consent[]> {
    const { data, error } = await supabase
      .from('user_consents')
      .select('document, version, accepted_at')
      .eq('user_id', userId)
      .order('accepted_at', { ascending: false });
    if (error) throw toAppError(error);
    return z.array(consentSchema).parse(data);
  },
};
