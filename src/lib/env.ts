import { z } from 'zod';

const schema = z.object({
  supabaseUrl: z.url(),
  supabaseKey: z
    .string()
    .min(20)
    .refine((key) => !key.startsWith('sb_secret_'), 'Use a chave publicável, nunca a secreta.'),
});

const parsed = schema.safeParse({
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_KEY,
});

if (!parsed.success) {
  throw new Error('Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_KEY em .env.local (veja .env.example).');
}

export const env = parsed.data;
