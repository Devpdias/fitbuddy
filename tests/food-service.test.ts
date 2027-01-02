import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import { createElement, type PropsWithChildren } from 'react';

import { useSessionStore } from '@/features/auth/sessionStore';
import type { NewFood } from '@/features/nutrition/domain/types';
import { useArchiveFood, useFoodSearch, useSaveFood } from '@/features/nutrition/hooks/useFoods';
import { foodService } from '@/features/nutrition/services/foodService';
import { supabase } from '@/lib/supabase';

jest.mock('@/lib/supabase', () => ({ supabase: { rpc: jest.fn() } }));

const rpc = jest.mocked(supabase.rpc);
const answer = (data: unknown, error: unknown = null) => rpc.mockResolvedValue({ data, error } as never);

const row = {
  id: 'f1', name: 'Aguardente', preparation: null, base_unit: 'ml', kcal: 216,
  protein_g: null, carbs_g: null, fat_g: null, source: 'taco', servings: [{ label: '1 dose', amount: 50 }],
};
const newFood: NewFood = {
  id: 'f2', name: 'Barrinha', servingAmount: 30, baseUnit: 'g', kcal: 150, proteinG: null, carbsG: 0, fatG: null,
};

beforeEach(() => {
  jest.clearAllMocks();
  answer([row]);
});

describe('foodService', () => {
  it('busca e mantém nulo o nutriente sem informação', async () => {
    expect(await foodService.search('aguardente')).toEqual([{
      id: 'f1', name: 'Aguardente', preparation: null, baseUnit: 'ml',
      per100: { kcal: 216, proteinG: null, carbsG: null, fatG: null },
      source: 'taco', servings: [{ label: '1 dose', amount: 50 }],
    }]);
    expect(rpc).toHaveBeenCalledWith('search_foods', { p_query: 'aguardente' });
  });

  it.each([
    ['nada', null],
    ['um item sem nutriente', [{ ...row, kcal: undefined }]],
    ['uma fonte desconhecida', [{ ...row, source: 'outra' }]],
  ])('resposta com %s gera erro, e não lista vazia', async (_, data) => {
    answer(data);
    await expect(foodService.search('aguardente')).rejects.toThrow();
  });

  it('salva o alimento, com os macros vazios como nulos', async () => {
    answer(null);
    await foodService.save(newFood);
    expect(rpc).toHaveBeenCalledWith('save_food', {
      p_id: 'f2', p_name: 'Barrinha', p_serving_amount: 30, p_base_unit: 'g', p_kcal: 150,
      p_protein_g: null, p_carbs_g: 0, p_fat_g: null,
    });
  });

  it('arquiva pelo ID', async () => {
    answer(null);
    await foodService.archive('f2');
    expect(rpc).toHaveBeenCalledWith('archive_food', { p_id: 'f2' });
  });

  it.each([
    ['invalid_food', () => foodService.save(newFood), 'Confira a porção e os valores. Algum número está fora do esperado.'],
    ['food_not_found', () => foodService.archive('f2'), 'Não encontrei esse alimento. Busque de novo.'],
  ])('o erro %s vira uma mensagem própria', async (message, call, text) => {
    answer(null, { code: '22023', message });
    await expect(call()).rejects.toMatchObject({ code: message, message: text });
  });

  it('erro na busca chega traduzido', async () => {
    answer(null, { message: 'TypeError: Network request failed' });
    await expect(foodService.search('arroz')).rejects.toMatchObject({ code: 'network' });
  });
});

describe('hooks', () => {
  let client: QueryClient;
  const wrapper = ({ children }: PropsWithChildren) => createElement(QueryClientProvider, { client }, children);
  const wait = (ms: number) => act(() => jest.advanceTimersByTimeAsync(ms));
  /** Passa a espera da busca e entrega a resposta à tela. */
  const settle = async () => {
    await wait(300);
    await wait(1);
  };
  const searched = () => rpc.mock.calls.map(([, params]) => (params as { p_query: string }).p_query);
  const search = (initialProps = '') =>
    renderHook((query: string) => useFoodSearch(query), { initialProps, wrapper });

  beforeEach(() => {
    jest.useFakeTimers();
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { gcTime: Infinity } } });
    useSessionStore.setState({ ready: true, session: { user: { id: 'u1' } } as never });
  });
  afterEach(() => {
    client.clear();
    jest.useRealTimers();
  });

  it('digitar 5 letras seguidas faz uma só busca, depois de 300 ms', async () => {
    const { rerender, result } = await search();
    for (const text of ['a', 'ar', 'arr', 'arro', 'arroz']) {
      await rerender(text);
      await wait(100);
    }
    await wait(199);
    expect(rpc).not.toHaveBeenCalled();
    await wait(1);
    expect(searched()).toEqual(['arroz']);
    await wait(1);
    expect(result.current.data).toHaveLength(1);
    expect(client.getQueryCache().find({ queryKey: ['foods', 'u1', 'search', 'arroz'] })).toBeDefined();
  });

  it('não busca com menos de 2 letras, sem contar os espaços das pontas', async () => {
    const { rerender } = await search();
    await rerender('  a  ');
    await wait(300);
    expect(rpc).not.toHaveBeenCalled();
    await rerender(' pa ');
    await wait(300);
    expect(searched()).toEqual(['pa']);
  });

  it('mantém o resultado anterior enquanto o próximo carrega', async () => {
    const { rerender, result } = await search('arroz');
    await settle();
    rpc.mockReturnValue(new Promise(() => {}) as never);
    await rerender('feijao');
    await wait(300);
    expect(searched()).toEqual(['arroz', 'feijao']);
    expect(result.current.data?.[0]?.id).toBe('f1');
  });

  it('esconde o resultado assim que o texto fica com menos de 2 letras', async () => {
    const { rerender, result } = await search('arroz');
    await settle();
    expect(result.current.data).toHaveLength(1);
    await rerender('a');
    expect(result.current.data).toBeUndefined();
    await wait(300);
    expect(result.current.data).toBeUndefined();
  });

  it.each([
    ['salvar', useSaveFood, newFood],
    ['arquivar', useArchiveFood, 'f2'],
  ])('%s um alimento invalida só as buscas da própria pessoa', async (_, useHook, variables) => {
    client.setQueryData(['foods', 'u1', 'search', 'arroz'], []);
    client.setQueryData(['foods', 'u2', 'search', 'arroz'], []);
    answer(null);
    const { result } = await renderHook(() => (useHook as typeof useArchiveFood)(), { wrapper });
    await act(() => result.current.mutateAsync(variables as string));
    expect(client.getQueryState(['foods', 'u1', 'search', 'arroz'])?.isInvalidated).toBe(true);
    expect(client.getQueryState(['foods', 'u2', 'search', 'arroz'])?.isInvalidated).toBe(false);
  });
});
