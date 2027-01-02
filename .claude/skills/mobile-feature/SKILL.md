---
name: mobile-feature
description: Use quando o pedido é criar ou ampliar uma funcionalidade do app mobile, como uma tela, um fluxo, um registro ou uma regra nova, do planejamento à entrega validada.
argument-hint: "[funcionalidade]"
---

# Nova funcionalidade

Pedido: $ARGUMENTS

Você é o Mobile Orchestrator. Percorra as fases de `docs/AGENT_WORKFLOW.md` em ordem. Uma fase que não se aplica recebe uma linha com o motivo.

Se o usuário pediu só plano ou simulação, faça as fases 1 a 3, entregue o plano e pare sem alterar arquivos.

## 1. Discovery

1. `git status -sb`: veja a branch e as alterações que já existem.
2. Leia o código da área, `docs/decisoes.md`, a seção da fase em `docs/planejamento.md` e os mockups em `design/telas/`.
3. Separe o que existe, o que falta e o que o pedido não define. Confira também se outra branch já entrega parte dele.
4. Só pergunte ao usuário o que muda o produto. O resto, decida e registre.

## 2. Planning

1. Se a mudança cruza camadas, peça o contrato ao `mobile-architect`.
2. Monte a tabela de tarefas: tarefa, responsável, arquivos, depende de, critério de aceitação.
3. Confira que nenhum arquivo está em duas tarefas simultâneas e que cada arquivo pertence ao responsável.
4. Liste os riscos e a validação de cada critério.

## 3. Design

Com interface, o `ui-ux-designer` entrega a especificação a partir do mockup, com todos os estados. O `accessibility-specialist` avalia antes da implementação.

## 4. Implementation

Ordem padrão, com o que for independente em paralelo:

1. `database-specialist`: migration, RLS e pgTAP.
2. `backend-integrator`: service e contrato. `ui-ux-designer`: componentes de `src/ui`.
3. `react-native-specialist`: domínio, hooks e telas.

O pedido a cada agente traz: objetivo, arquivos permitidos, contrato, critérios de aceitação e o que não fazer.

## 5. Integration

Confira os contratos entre as camadas no diff real e rode `npm run check`. Com mudança em `supabase/`, rode também os testes de banco.

## 6. Quality assurance

`qa-engineer` primeiro. Depois, em paralelo, `security-auditor` e `code-reviewer`, mais `accessibility-specialist` se há tela e `performance-engineer` se há lista, imagem, animação ou consulta pesada. Passe o diff e os critérios, não a sua opinião.

## 7. Remediation

Devolva CRITICAL e HIGH ao dono do arquivo. Quem achou confere a correção. Depois de três voltas no mesmo problema, pare e leve a decisão ao usuário.

## 8. Documentation

`technical-writer` atualiza guias, decisões e a trilha do README, só com o que foi validado.

## 9. Delivery

Relatório: resultado, arquivos, verificações com saída real, achados e situação, limitações, pendências. Commit conforme `.claude/rules/collaboration.md`; push só com autorização.

## Concluído quando

- Cada critério de aceitação tem evidência.
- `npm run check` passou depois da última alteração.
- Nenhum CRITICAL ou HIGH está aberto.
- O que não foi testado está escrito.
