import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/sessionStore';
import type { Goal } from '@/features/health/domain/types';

import { profileService } from '../services/profileService';

export const profileKeys = {
  profile: (userId: string | null) => ['profile', userId] as const,
  goals: (userId: string | null) => ['goals', userId] as const,
};

export function useProfile() {
  const userId = useUserId();
  return useQuery({
    queryKey: profileKeys.profile(userId),
    queryFn: () => profileService.getProfile(userId!),
    enabled: userId !== null,
  });
}

export function useGoals() {
  const userId = useUserId();
  return useQuery({
    queryKey: profileKeys.goals(userId),
    queryFn: () => profileService.getGoals(userId!),
    enabled: userId !== null,
  });
}

export function useSaveGoals() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: profileService.saveGoals,
    onSuccess: () => client.invalidateQueries({ queryKey: profileKeys.goals(userId) }),
  });
}

export function useSaveHabitGoals() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: profileService.saveHabitGoals,
    onSuccess: () => client.invalidateQueries({ queryKey: profileKeys.goals(userId) }),
  });
}

export function useUpdateGoal() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (goal: Goal) => profileService.updateGoal(userId!, goal),
    onSuccess: () => client.invalidateQueries({ queryKey: profileKeys.profile(userId) }),
  });
}
