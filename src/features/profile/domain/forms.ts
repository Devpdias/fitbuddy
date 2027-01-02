import { z } from 'zod';

import { passwordSchema } from '@/features/auth/schemas';
import { SEXES } from '@/features/health/domain/types';

/** Os mesmos limites das colunas do banco. */
const HEIGHT = { min: 100, max: 250, message: 'Use uma altura de 100 a 250 cm.' };
const WEIGHT = { min: 30, max: 350, message: 'Use um peso de 30 a 350 kg.' };

/** Lê "70", "70,5" ou "70.5" com uma casa, como o banco guarda. null se não for um número. */
export function parseMeasure(text: string): number | null {
  const clean = text.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(clean) ? Math.round(Number(clean) * 10) / 10 : null;
}

const measure = ({ min, max, message }: typeof HEIGHT, whenEmpty: string | null) =>
  z.string().transform((text, ctx) => {
    if (!text.trim() && whenEmpty === null) return null;
    const value = parseMeasure(text);
    if (value !== null && value >= min && value <= max) return value;
    ctx.addIssue({ code: 'custom', message: text.trim() ? message : whenEmpty! });
    return z.NEVER;
  });

type Rules = {
  /** A estimativa de energia em uso depende de sexo, altura e peso. */
  bodyInUse: boolean;
  hasWeight: boolean;
};

export function profileFormSchema({ bodyInUse, hasWeight }: Rules) {
  const inUse = 'Suas metas usam esse dado.';
  return z.object({
    displayName: z.string().trim().min(1, 'Conta pra gente como te chamar.').max(60, 'Use até 60 letras.'),
    heightCm: measure(HEIGHT, bodyInUse ? inUse : null),
    // O peso é um registro com data: deixar o campo vazio não o apagaria.
    weightKg: measure(WEIGHT, bodyInUse ? inUse : hasWeight ? 'Digite seu peso atual.' : null),
    sex: z.enum(SEXES).nullable().refine((sex) => sex !== null || !bodyInUse, 'Suas metas usam esse dado. Escolha uma opção.'),
    genderIdentity: z.string().trim().max(60, 'Use até 60 letras.').transform((text) => text || null),
  });
}

export const changePasswordSchema = z
  .object({ current: z.string().min(1, 'Digite sua senha atual.'), password: passwordSchema, confirmation: z.string() })
  .refine((form) => form.password === form.confirmation, { path: ['confirmation'], message: 'As duas senhas precisam ser iguais.' })
  .refine((form) => form.password !== form.current, { path: ['password'], message: 'Essa já é a sua senha atual. Escolha uma diferente.' });
export type ChangePasswordForm = z.infer<typeof changePasswordSchema>;

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Digite sua senha.'),
  understood: z.boolean().refine(Boolean, 'Marque para confirmar que você quer excluir a conta.'),
});
export type DeleteAccountForm = z.infer<typeof deleteAccountSchema>;

/** '2026-12-30' vira '30/12/2026'. */
export const toBrDate = (date: string) => date.split('-').reverse().join('/');
