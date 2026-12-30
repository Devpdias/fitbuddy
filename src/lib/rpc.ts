/** Os tipos gerados não dizem quais parâmetros de uma função do banco aceitam nulo. */
export const nullable = <T>(value: T | null | undefined) => (value ?? null) as T;
