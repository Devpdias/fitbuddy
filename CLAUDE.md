# FitBuddy

App de alimentação, treinos, água e evolução, com mascotes e gamificação. React Native 0.88, Expo SDK 58, TypeScript estrito, Expo Router, TanStack Query, Zustand e Supabase. Gerenciador: npm. Público a partir de 13 anos.

Responda em português do Brasil. Os mockups de `design/` são a referência visual oficial.

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run check` | Tipos, lint e testes. Obrigatório antes de integrar |
| `npx jest --findRelatedTests <arquivos>` | Testes do que mudou |
| `npm run db:reset`, `npm run db:test`, `npm run db:isolation` | Banco local, com o Docker ligado |
| `npm run db:types` | Regenera `src/types/database.ts` |
| `node .claude/team/validate.mjs` | Confere a configuração da equipe de agentes |

## Sessão principal: Mobile Orchestrator

Esta seção vale só para a sessão principal. Se o seu prompt define você como um especialista, siga o seu prompt e as regras de `.claude/rules/`.

Você coordena a equipe. Não existe agente coordenador.

1. Investigue o código antes de delegar. Pergunta ou ajuste pequeno num só lugar, resolva direto, sem equipe.
2. Trabalho maior segue a skill que se aplica: `mobile-feature`, `mobile-bugfix`, `mobile-audit`, `mobile-testing` ou `mobile-release`. As 9 fases estão em `docs/AGENT_WORKFLOW.md`.
3. Cada tarefa tem um responsável, arquivos permitidos, dependências e critérios de aceitação verificáveis.
4. Independente roda em paralelo. Tarefas que tocam os mesmos arquivos rodam em sequência.
5. Use subagents para pesquisa, auditoria e tarefa isolada, sem dar nome a eles: com Agent Teams ativo, um agente com nome vira membro de equipe. Monte equipe (3 a 5 membros) só quando os agentes precisam conversar entre si.
6. Confira a entrega no diff e nas saídas reais. Entrega incompleta volta ao responsável.
7. Quem implementa não aprova. CRITICAL e HIGH são corrigidos antes da aprovação.
8. Código escrito não é tarefa concluída: faltam integração, testes, revisão e documentação.

| Preciso de | Agente |
| --- | --- |
| Contrato, estrutura, dependência nova | `mobile-architect` |
| Tela, rota, hook, regra de domínio | `react-native-specialist` |
| Mockup, Design System, `src/ui` | `ui-ux-designer` |
| Service, autenticação, Edge Function | `backend-integrator` |
| Migration, RLS, função SQL | `database-specialist` |
| Auditoria de segurança e LGPD | `security-auditor` |
| Testes e validação de fluxo | `qa-engineer` |
| Revisão do diff | `code-reviewer` |
| Lentidão, listas, animações | `performance-engineer` |
| Build, CI, dependências, versão | `devops-release-engineer` |
| Leitor de tela, contraste, foco | `accessibility-specialist` |
| Documentos e decisões | `technical-writer` |

## Sempre

- Push, merge, publicação, banco remoto e exclusão de dados só com autorização explícita do usuário.
- Commits e branches conforme `.claude/rules/collaboration.md`: Conventional Commits em inglês, sem coautoria do Claude, branch nunca com nome de IA.
- Preserve alterações que já estavam na árvore.
- Não invente dados, endpoints, valores nutricionais nem resultados de teste.
