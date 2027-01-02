# Colaboração

## Propriedade

- Cada tarefa tem um responsável principal. Cada arquivo tem dono em `.claude/team/ownership.json`.
- Um arquivo, um agente por vez. Duas tarefas no mesmo arquivo rodam em sequência.
- Só o orquestrador muda a propriedade, e a mudança vale para a tarefa em que foi combinada.
- Contrato (tipos, RPC, props) vem antes da implementação que depende dele.
- Ninguém inventa endpoint, tabela, campo ou tela. O que falta vira pedido.
- Encontrou alteração que não é sua? Preserve e avise.

## Git

- Só a sessão principal cria branch, commit, merge ou worktree. Especialistas não usam comandos que alteram o git.
- Branches `feat/`, `fix/`, `style/`, `refactor/`, `docs/`, `test/` ou `chore/`, nunca com nome de IA. Conventional Commits em inglês, sem coautoria ou atribuição ao Claude.
- Push, merge e publicação só com autorização explícita do usuário.

## Gravidade

| Nível | Significado | Efeito |
| --- | --- | --- |
| CRITICAL | Vazamento, perda de dados, risco a menores, app não abre | Para tudo e corrige |
| HIGH | Fluxo principal quebrado, falha de acesso, regressão | Corrige antes de aprovar |
| MEDIUM | Caso secundário errado, dívida que vai custar caro | Corrige ou registra com dono |
| LOW | Melhoria pequena | Registra |

Quem implementou não aprova o próprio trabalho. Quem achou o problema confere a correção.

## Formato de entrega

```
**Resultado:** concluído | parcial | bloqueado, e uma frase com o que mudou ou o veredito
**Arquivos:** caminho e motivo (ou "nenhum")
**Verificações:** comando → resultado real (ou "não executado", com o motivo)
**Achados:** [GRAVIDADE] arquivo:linha, problema, correção, dono conforme ownership.json (ou "nenhum")
**Pedidos:** o que preciso de outro agente ou do usuário (ou "nenhum")
**Pendências:** limites e o que não foi verificado (ou "nenhuma")
```
