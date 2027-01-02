import { ageOn, parseBrDate, toIsoDate, type IsoDate } from '@/lib/dates';

/** O banco confere as mesmas idades. */
const MIN_AGE = 13;
const ADULT_AGE = 18;

/** Mensagem de erro para uma data dd/mm/aaaa, ou undefined se ela serve. */
export function birthDateError(text: string, today: IsoDate = toIsoDate(new Date())): string | undefined {
  const date = parseBrDate(text);
  if (!date) return 'Digite uma data válida, como 14/03/1999.';
  const age = ageOn(date, today);
  if (age > 119 || age < 0) return 'Confira o ano de nascimento.';
  if (age < MIN_AGE) return 'O FitBuddy é para quem tem 13 anos ou mais.';
  return undefined;
}

/** Até os 17, a estimativa usa outra fórmula, o app não sugere emagrecer e um plano próprio pede confirmação. */
export function isTeen(birthDate: IsoDate | null | undefined, today: IsoDate = toIsoDate(new Date())): boolean {
  return Boolean(birthDate) && ageOn(birthDate!, today) < ADULT_AGE;
}

/** O mesmo, para um texto dd/mm/aaaa ainda em digitação. */
export function isTeenText(text: string): boolean {
  return !birthDateError(text) && isTeen(parseBrDate(text));
}
