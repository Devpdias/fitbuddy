# Arquitetura

- Direção única: tela (`app/`) → hook da feature → service → Supabase. `domain/` é puro: sem React e sem Supabase.
- Só `services/` importa `@/lib/supabase`. O ESLint recusa o resto.
- Dado do servidor vive no TanStack Query. Zustand guarda só estado do aparelho.
- XP, moedas, prêmios, preços e liberações são decididos no banco. O app nunca envia esses valores.
- Código novo fica na feature a que pertence. `src/ui` recebe só componentes usados por mais de uma feature.
- Siga o padrão que já existe no arquivo vizinho. Refatoração só quando a tarefa pede.
- Dependência nova precisa de problema, alternativa sem ela, tamanho e compatibilidade com o SDK do Expo, e do aceite do `mobile-architect`.
- Antes de contrariar uma decisão de `docs/decisoes.md`, leve o motivo ao usuário.

Detalhes: `docs/ARCHITECTURE.md`.
