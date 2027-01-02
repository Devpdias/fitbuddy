import { z } from 'zod';

import { birthDateError, isTeen } from '@/features/health/domain/birthDate';
import { parseBrDate } from '@/lib/dates';

import { TEEN_NOTICE_ERROR } from './legal';

const email = z.string().trim().toLowerCase().pipe(z.email('Esse e-mail não parece certo. Pode conferir?'));

export const passwordSchema = z
  .string()
  .min(8, 'Use 8 caracteres ou mais.')
  .max(72, 'Use até 72 caracteres.')
  .regex(/[A-Za-z]/, 'Inclua pelo menos uma letra.')
  .regex(/\d/, 'Inclua pelo menos um número.');

/** Recebe dd/mm/aaaa e devolve a data ISO de quem tem 13 anos ou mais. */
const birthDate = z.string().transform((text, ctx) => {
  const date = parseBrDate(text);
  const message = birthDateError(text);
  if (date && !message) return date;
  ctx.addIssue({ code: 'custom', message });
  return z.NEVER;
});

const samePassword = (form: { password: string; confirmation: string }) => form.password === form.confirmation;
const mismatch = { path: ['confirmation'], message: 'As duas senhas precisam ser iguais.' };

export const signUpSchema = z.object({
  name: z.string().trim().min(1, 'Conta pra gente como te chamar.').max(60, 'Use até 60 letras.'),
  email,
  password: passwordSchema,
  confirmation: z.string(),
  birthDate,
  accepted: z.boolean().refine(Boolean, 'Para criar a conta, é preciso aceitar os termos.'),
  teenAccepted: z.boolean(),
})
  .refine((form) => !isTeen(form.birthDate) || form.teenAccepted, { path: ['teenAccepted'], message: TEEN_NOTICE_ERROR })
  .refine(samePassword, mismatch);
export type SignUpForm = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({ email, password: z.string().min(1, 'Digite sua senha.') });
export type SignInForm = z.infer<typeof signInSchema>;

export const recoverSchema = z.object({ email });
export type RecoverForm = z.infer<typeof recoverSchema>;

export const newPasswordSchema = z
  .object({ password: passwordSchema, confirmation: z.string() })
  .refine(samePassword, mismatch);
export type NewPasswordForm = z.infer<typeof newPasswordSchema>;

/** De 0 a 4, para as quatro barrinhas do cadastro. */
export function passwordStrength(password: string): number {
  if (!password) return 0;
  const valid = passwordSchema.safeParse(password).success;
  if (!valid) return password.length >= 8 ? 2 : 1;
  const varied = /[^A-Za-z0-9]/.test(password) || (/[a-z]/.test(password) && /[A-Z]/.test(password));
  return password.length >= 12 && varied ? 4 : 3;
}
