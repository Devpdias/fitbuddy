import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useUserId } from '@/features/auth/sessionStore';

import { foodService } from '../services/foodService';

export const foodKeys = {
  all: (userId: string | null) => ['foods', userId] as const,
  search: (userId: string | null, query: string) => [...foodKeys.all(userId), 'search', query] as const,
};

export function useFoodSearch(query: string) {
  const userId = useUserId();
  const text = query.trim();
  const [settled, setSettled] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), 300);
    return () => clearTimeout(timer);
  }, [text]);
  // Com o texto curto demais, o resultado some na hora, sem esperar os 300 ms.
  const term = text.length >= 2 && settled.length >= 2 ? settled : '';

  return useQuery({
    queryKey: foodKeys.search(userId, term),
    queryFn: () => foodService.search(term),
    enabled: term !== '' && userId !== null,
    placeholderData: term !== '' ? keepPreviousData : undefined,
  });
}

export function useSaveFood() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: foodService.save,
    onSuccess: () => client.invalidateQueries({ queryKey: foodKeys.all(userId) }),
  });
}

export function useArchiveFood() {
  const userId = useUserId();
  const client = useQueryClient();
  return useMutation({
    mutationFn: foodService.archive,
    onSuccess: () => client.invalidateQueries({ queryKey: foodKeys.all(userId) }),
  });
}
