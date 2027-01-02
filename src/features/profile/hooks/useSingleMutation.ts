import { useMutation, useQueryClient, type MutateOptions, type UseMutationOptions } from '@tanstack/react-query';

type Options<V> = Omit<UseMutationOptions<void, Error, V>, 'mutationKey'>;

/** Ignora um novo envio enquanto o anterior não termina, mesmo antes de o botão aparecer bloqueado. */
export function useSingleMutation<V>(key: string, options: Options<V>) {
  const client = useQueryClient();
  const mutationKey = ['single', key];
  const mutation = useMutation<void, Error, V>({ ...options, mutationKey });
  const mutate = (variables: V, callbacks?: MutateOptions<void, Error, V>) => {
    if (client.isMutating({ mutationKey }) === 0) mutation.mutate(variables, callbacks);
  };
  return { mutate, error: mutation.error, isPending: mutation.isPending };
}
