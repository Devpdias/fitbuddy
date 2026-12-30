import { isTeen } from '@/features/health/domain/birthDate';
import type { IsoDate } from '@/lib/dates';

type Row = { onboardedAt: string | null; birthDate: IsoDate | null; sex: string | null; heightCm: number | null };

/** Quem entrou como adolescente e fez 18 volta ao onboarding para informar os dados de adulto. */
export function isSetUp(row: Row, today?: IsoDate): boolean {
  if (row.onboardedAt === null) return false;
  return isTeen(row.birthDate, today) || (row.sex !== null && row.heightCm !== null);
}
