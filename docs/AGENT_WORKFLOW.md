# Equipe de agentes

Como a equipe de engenharia do Claude Code trabalha neste repositório.

## Estrutura

| Caminho | Conteúdo |
| --- | --- |
| `CLAUDE.md` | Papel da sessão principal, o Mobile Orchestrator |
| `.claude/agents/` | Os 12 especialistas |
| `.claude/skills/` | Os 5 fluxos de trabalho |
| `.claude/rules/` | Regras que valem para todos |
| `.claude/team/ownership.json` | Dono de cada arquivo |
| `.claude/hooks/` | Verificações automáticas |
| `.claude/settings.json` | Agent Teams, permissões e hooks |

A sessão principal coordena. Não há agente coordenador, para ninguém disputar o controle.

## Como iniciar

1. `npm install`, para os hooks terem ESLint, TypeScript e Jest.
2. `node .claude/team/validate.mjs`.
3. Abra `claude` na raiz do projeto e aceite a confiança na pasta. Sem isso os hooks do projeto não rodam.
4. Faça o pedido ou chame uma skill:

```
/mobile-feature registro de água com desfazer e meta do dia
/mobile-bugfix a meta de água volta ao valor antigo depois de salvar
/mobile-audit onboarding
```

Para uma equipe que conversa entre si, peça com todas as letras:

```
Monte uma equipe com database-specialist, backend-integrator e react-native-specialist
para o registro de água. Combinem o contrato antes de escrever código.
```

## Subagents ou Agent Teams

| | Subagents | Agent Teams |
| --- | --- | --- |
| Quando | Pesquisa, auditoria, tarefa isolada | Trabalho simultâneo que depende de conversa |
| Comunicação | Devolvem o resultado à sessão principal | Trocam mensagens e dividem uma lista de tarefas |
| Custo | Menor | Cada membro é uma sessão completa |
| Onde funciona | Em qualquer sessão | Só em sessão interativa, não com `claude -p` |

Com Agent Teams ativo, um agente que recebe nome vira membro de equipe. Subagents comuns são chamados sem nome.

## Fases

| Fase | O que acontece | Só avança quando |
| --- | --- | --- |
| 1. Discovery | Ler código, decisões, plano e mockups | Está claro o que existe e o que falta |
| 2. Planning | Contrato, tarefas, responsáveis, riscos, critérios | Nenhum arquivo está em duas tarefas simultâneas |
| 3. Design | Especificação a partir do mockup, com todos os estados | Os critérios visuais estão escritos |
| 4. Implementation | Banco, depois services e UI, depois telas | Cada dono entregou com verificações |
| 5. Integration | Conferir contratos no diff real | `npm run check` passa |
| 6. Quality assurance | QA, depois segurança e revisão, e os demais se couber | Há um veredito de cada validador |
| 7. Remediation | O dono corrige, quem achou confere | Nenhum CRITICAL ou HIGH aberto |
| 8. Documentation | Guias, decisões e trilha | Os documentos refletem o que foi validado |
| 9. Delivery | Relatório final | Limites e pendências estão escritos |

Fase que não se aplica recebe uma linha com o motivo. Depois de três voltas no mesmo problema, o orquestrador para e leva a decisão ao usuário.

## Tarefas

Toda delegação traz:

```
Objetivo:
Arquivos permitidos:
Depende de:
Contrato:
Critérios de aceitação:
Não fazer:
```

O agente responde no formato de `.claude/rules/collaboration.md`. O orquestrador confere no diff, não só no relato.

## Conflitos

- O mapa de donos é aplicado por hook: o especialista que tenta editar um arquivo alheio recebe uma recusa com o nome do dono.
- Só a sessão principal usa comandos que alteram o git.
- Duas frentes que precisam tocar a mesma área ao mesmo tempo usam worktrees **fora** da pasta do projeto: `git worktree add ../fitbuddy-<tarefa> -b feat/<tarefa>`, seguido de `npm ci`. Abra uma sessão do Claude Code dentro de cada worktree: a validação automática olha só a pasta da sessão. Dentro do projeto, o Jest e o ESLint leriam o código duas vezes. Evite `isolation: worktree`, que cria a pasta dentro de `.claude/` e parte da branch padrão, não da atual.
- Discordância entre agentes: cada um apresenta a evidência, o orquestrador decide. Se muda o produto, decide o usuário.

## Hooks

| Momento | Arquivo | Efeito |
| --- | --- | --- |
| Antes de editar | `guard-files.mjs` | Recusa segredo, `.env`, arquivo gerado, migration já na `main` e arquivo de outro dono |
| Antes de um comando | `guard-bash.mjs` | Recusa coautoria de IA, push forçado e segredo no commit. Pede aprovação para push, merge e ações externas |
| Antes de um conector | `guard-external.mjs` | Pede aprovação para alterar Supabase, Vercel ou Expo |
| Depois de editar | `lint-file.mjs` | ESLint com correção, só no arquivo |
| Fim de tarefa, de subagent ou da resposta | `quality-gate.mjs` | Tipos, lint e testes relacionados ao que mudou |

Não há ciclo infinito: o mesmo estado do código é avaliado uma vez, uma parada já continuada por hook não é barrada de novo e uma tarefa é barrada no máximo duas vezes. Depois disso, o hook avisa que a validação ainda falha.

O projeto não usa Prettier. A formatação é a do ESLint, para não reformatar o código existente nem acrescentar dependência.

## Limites conhecidos

- Agent Teams é experimental. Retomar uma sessão não traz os membros de volta, e o estado das tarefas pode atrasar.
- Agent Teams, hooks e a lista de comandos liberados dependem da confiança na pasta. Em sessões hospedadas na nuvem ela pode não valer: nesse caso os agentes, as skills, as regras e os bloqueios de leitura funcionam, e o resto precisa ser seguido pelo texto. O registro de depuração mostra `Ignoring "CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS"`.
- Os hooks evitam enganos, não má-fé. Um script que grava arquivos ou um comando montado dentro de outro passa por eles.
- O campo `tools` limita ferramentas, mas `Bash` permite escrever. Por isso o hook do terminal também vigia os especialistas.
- A validação automática não cobre o banco. Mudança em `supabase/` exige os comandos de banco, com Docker.
- Teste em aparelho real, leitor de tela e publicação dependem de uma pessoa.

## Como acrescentar uma especialidade

1. Confirme que nenhum agente atual cobre o trabalho.
2. Crie o arquivo em `.claude/agents/`, com as mesmas seções dos outros, e só as ferramentas necessárias.
3. Defina os arquivos dele em `.claude/team/ownership.json`, antes das regras mais gerais. Se ele só relata, inclua-o em `readOnly`.
4. Se ele edita código, acrescente o nome ao `matcher` de `SubagentStop` em `.claude/settings.json`.
5. Inclua-o na tabela do `CLAUDE.md` e nas skills que o usam.
6. Rode `node .claude/team/validate.mjs --cli` e `node .claude/team/test-hooks.mjs`.

Para usar a equipe em outro projeto mobile, copie `.claude/` e `CLAUDE.md`, ajuste `ownership.json`, as regras e os trechos sobre a stack, e valide.
