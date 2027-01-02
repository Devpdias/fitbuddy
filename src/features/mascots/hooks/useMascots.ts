import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/sessionStore';

import type { MascotId } from '../registry';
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

export function useSetPrimaryMascot() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (id: MascotId) => mascotService.setPrimary(id),
    onSuccess: () => client.invalidateQueries({ queryKey: mascotKeys.list(userId) }),
  });
}
