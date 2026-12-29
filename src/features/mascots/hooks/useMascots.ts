import { useQuery } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/sessionStore';

import { mascotService } from '../services/mascotService';

export const mascotKeys = { list: (userId: string | null) => ['mascots', userId] as const };

export function useMascots() {
  const userId = useUserId();
  return useQuery({
    queryKey: mascotKeys.list(userId),
    queryFn: () => mascotService.list(userId!),
    enabled: userId !== null,
  });
}

export function usePrimaryMascot() {
  return useMascots().data?.find((mascot) => mascot.primary);
}
