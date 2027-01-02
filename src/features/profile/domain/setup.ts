import { isTeen } from '@/features/health/domain/birthDate';
import { toIsoDate, type IsoDate } from '@/lib/dates';

type Row = { onboardedAt: string | null; birthDate: IsoDate | null };

/** Quem concluiu o onboarding antes dos 18 anos volta a ele ao fazer 18. */
export function isSetUp({ onboardedAt, birthDate }: Row, today?: IsoDate): boolean {
  if (onboardedAt === null || birthDate === null) return false;
  return isTeen(birthDate, today) || !isTeen(birthDate, toIsoDate(new Date(onboardedAt)));
}
