# Guia de desenvolvimento

Instalação e comandos estão no [README](../README.md#como-rodar). Aqui fica a rotina.

## Antes de começar

1. `git status -sb` e `git fetch`. Não misture trabalhos na mesma árvore.
2. Branch com o prefixo certo: `feat/`, `fix/`, `style/`, `refactor/`, `docs/`, `test/` ou `chore/`.
3. Leia o mockup em `design/telas/` e a fase em [planejamento.md](planejamento.md).

## Durante

| Mudou | Rode |
| --- | --- |
| Um arquivo TypeScript | `npx jest --findRelatedTests <arquivo>` |
| Várias camadas | `npm run check` |
| `supabase/` | `npm run db:reset`, `npm run db:test`, `npm run db:types`, `npm run db:isolation` |
| Interface | `npm run web:local` para ver, e um aparelho antes de concluir |

O banco local precisa do Docker. Os e-mails de teste ficam em `http://localhost:54324`.

## Dependências

Registre o problema, a alternativa sem ela e o impacto. Pacote nativo entra com `npx expo install`, que escolhe a versão do SDK. Onde `api.expo.dev` estiver bloqueado, compare com `node_modules/expo/bundledNativeModules.json`.

## Commits

- Conventional Commits em inglês, curtos: `feat: add water log`.
- Um assunto por commit, sem alteração alheia, sem segredo e sem coautoria de IA.
- Revise com `git diff --cached` antes.
- Push e pull request só com autorização do responsável.

## Ambientes

`.env.local` guarda a URL e a chave publicável, e não é versionado. Toda variável `EXPO_PUBLIC_*` fica visível no app instalado. Os perfis de build estão em `eas.json`, e o CI, em `.github/workflows/ci.yml`.

## Com a equipe de agentes

Veja [AGENT_WORKFLOW.md](AGENT_WORKFLOW.md).
