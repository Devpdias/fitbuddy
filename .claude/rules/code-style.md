---
paths:
  - "app/**/*.{ts,tsx}"
  - "src/**/*.{ts,tsx}"
  - "tests/**/*.{ts,tsx}"
---

# Padrões de código

- TypeScript estrito, com `noUncheckedIndexedAccess`. Sem `any`, `@ts-ignore` ou `eslint-disable` para esconder erro.
- Identificadores em inglês; textos da interface e comentários em português. Comente o porquê, não o quê.
- Imports: pacotes, depois `@/`, depois relativos, separados por uma linha.
- Cores, espaços, raios, fontes e durações vêm de `src/theme/tokens.ts`. Texto usa `Txt`.
- Falhas chegam à tela como `AppError`, com a mensagem de `src/lib/errors.ts`.
- Toda tela com dados trata carregamento, vazio, erro com nova tentativa e sucesso.
- Controle interativo tem `accessibilityRole`, rótulo, estado e pelo menos 44 pontos.
- Sem dado falso, botão sem ação ou emoji no lugar de ilustração.
- Um arquivo, uma responsabilidade. Divida quando ela deixar de ser única.
