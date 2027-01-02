# Contratos de API

O que o app usa no Supabase hoje. Fontes: `supabase/migrations` e `src/types/database.ts`. Não chame nada que não esteja nelas.

## Tabelas

Toda tabela tem RLS. Cada pessoa só vê as próprias linhas, e o visitante não vê nenhuma.

| Tabela | O app pode |
| --- | --- |
| `profiles` | Ler. Atualizar nome, nascimento, sexo, identidade de gênero, altura, atividade, objetivo e fuso |
| `user_preferences` | Ler. Atualizar mostrar calorias, sons, menos movimento, dicas e preferências alimentares |
| `user_consents` | Ler |
| `user_goals`, `water_goals` | Ler. Gravação só por RPC |
| `body_measurements` | Ler, criar, editar e apagar |
| `mascots` | Ler (catálogo comum) |
| `user_mascots` | Ler. Troca do principal só por RPC |

## RPCs

| Função | Efeito | Service |
| --- | --- | --- |
| `complete_onboarding` | Grava perfil, aceite, metas, peso e mascote numa transação. Pode ser repetida | `onboardingService.complete` |
| `save_goals` | Grava as metas do dia, com origem `suggested`, `manual` ou `plan` | `profileService.saveGoals` |
| `set_primary_mascot` | Troca o mascote principal, se estiver liberado | Ainda sem service |

Os tipos gerados não dizem quais parâmetros aceitam nulo. Use `nullable`, de `src/lib/rpc.ts`.

## Autenticação

Supabase Auth com e-mail e senha, fluxo PKCE. Os links voltam para `/confirmar` e `/nova-senha`, e `authService` troca o código pela sessão. Sair vale só para o aparelho.

## Erros

O service converte as falhas do Supabase em `AppError`. Resposta fora do formato esperado sai como erro do Zod e vira `unknown` quando a tela usa `toAppError`. Erros próprios do banco:

| Mensagem do banco | Código no app |
| --- | --- |
| `birth_date_out_of_range` | `birth_date` |
| `teen_notice_required` | `teen_notice` |
| `mascot_locked` | `mascot_locked` |
| `goal_not_allowed`, `estimate_not_allowed`, `adult_data_required`, `invalid_timezone` | `invalid_data` |

Erro novo no banco entra em `src/lib/errors.ts` na mesma entrega.

## Contrato novo

Antes de implementar, combine e registre: nome da função, parâmetros com tipo e nulidade, retorno, erros, quem pode chamar e se pode ser repetida. Regra com valor (XP, moeda, preço) é decidida no banco.
