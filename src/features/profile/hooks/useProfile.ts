import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useUserId } from '@/features/auth/sessionStore';
import type { Goal } from '@/features/health/domain/types';

import { profileService, type ProfileChange } from '../services/profileService';
import { useSingleMutation } from './useSingleMutation';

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

/** Só existem depois do onboarding. */
export function useGoals(enabled = true) {
  const userId = useUserId();
  return useQuery({
    queryKey: profileKeys.goals(userId),
    queryFn: () => profileService.getGoals(userId!),
    enabled: enabled && userId !== null,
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

export function useUpdateGoal() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: (goal: Goal) => profileService.updateGoal(userId!, goal),
    onSuccess: () => client.invalidateQueries({ queryKey: profileKeys.profile(userId) }),
  });
}

export function useUpdateProfile() {
  const userId = useUserId();
  const client = useQueryClient();
  // O peso atual vem junto com as metas.
  const refresh = () => Promise.all([
    client.invalidateQueries({ queryKey: profileKeys.profile(userId) }),
    client.invalidateQueries({ queryKey: profileKeys.goals(userId) }),
  ]);
  return useSingleMutation('update-profile', {
    mutationFn: (change: ProfileChange) => profileService.updateProfile(userId!, change),
    onSuccess: refresh,
    // O perfil pode ter sido gravado antes de o peso falhar. Sem esperar, para o erro aparecer logo.
    onError: () => { void refresh(); },
  });
}
