# Arquitetura

Retrato do que existe. O plano completo e os motivos estão em [planejamento.md](planejamento.md) e [decisoes.md](decisoes.md).

## Camadas

```
app/ (rota) → hook da feature → service → Supabase
     |              |
  src/ui       domain (funções puras)
```

| Camada | Pode usar | Não pode |
| --- | --- | --- |
| `app/` | Componentes, hooks, `src/ui` | Supabase, cálculo de regra |
| `src/features/*/hooks` | Services, TanStack Query, stores | Cliente Supabase |
| `src/features/*/services` | `@/lib/supabase`, Zod, `toAppError` | React |
| `src/features/*/domain` | TypeScript puro | React, Supabase |
| `src/ui` | `src/theme`, React Native | Regra de negócio, dados |
| `src/lib` | Infraestrutura compartilhada | Importar telas |

O ESLint impede importar `@/lib/supabase` fora de `services`.

Exceção que existe hoje: as telas de conta e o último passo do onboarding chamam o service direto, para ações de uma vez só. Tela que lê ou guarda dado em cache usa hook.

## Features

`auth`, `onboarding`, `profile`, `health` e `mascots`. Uma feature nova segue as mesmas pastas: `components/`, `hooks/`, `services/`, `domain/`. Crie só as que usar.

## Navegação

- `app/_layout.tsx` decide a fase (`signedOut`, `onboarding`, `home`) e protege os grupos com `Stack.Protected`.
- `app/index.tsx` é a entrada única. `confirmar`, `nova-senha` e `legal/[doc]` ficam sempre acessíveis, porque chegam por link.
- A navegação continua montada enquanto o perfil carrega. Desmontar perde o código dos links de e-mail.
- Rotas tipadas ligadas em `app.json`.

## Estado

| Dado | Onde |
| --- | --- |
| Perfil, metas, mascotes | TanStack Query, com o id do usuário na chave |
| Sessão | `sessionStore`, alimentado por `useSessionListener` |
| Rascunho do onboarding | `onboardingStore`, só em memória |
| Token da sessão | AsyncStorage cifrado, com a chave no SecureStore |

Trocar de conta limpa o cache e os stores.

## Erros

Services convertem as falhas do Supabase em `AppError` (`src/lib/errors.ts`), com código e mensagem prontos para a tela. Uma resposta fora do formato sai como erro do Zod, e a tela a converte com `toAppError`. As consultas tentam de novo só em falha de rede; as mutações, nunca.

## Banco

Tabelas com RLS, escrita sensível por RPC, função pública repassando para o esquema `private`. Contratos em [API_CONTRACTS.md](API_CONTRACTS.md).
