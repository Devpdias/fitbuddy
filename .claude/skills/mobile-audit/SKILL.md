---
name: mobile-audit
description: Use quando o pedido é auditar, avaliar a saúde ou revisar por completo o app mobile ou uma área dele, sem alterar código.
argument-hint: "[área ou 'completa']"
---

# Auditoria

Escopo: $ARGUMENTS (vazio = app inteiro)

Nada é corrigido durante a auditoria.

## 1. Linha de base

Registre branch, commit e data. Rode `npm run check` e, com Docker, `npm run db:reset`, `npm run db:test` e `npm run db:isolation`. Guarde as saídas.

## 2. Análises em paralelo

| Agente | Foco |
| --- | --- |
| mobile-architect | Camadas, acoplamento, dívida, divergência do planejamento |
| security-auditor | Lista completa de `docs/SECURITY_GUIDE.md` |
| code-reviewer | Bugs, duplicação, código sem uso |
| qa-engineer | Lacunas de teste e testes que não verificam nada |
| performance-engineer | Renderização, bundle, rede, consultas |
| accessibility-specialist | Telas do escopo |
| ui-ux-designer | Fidelidade aos mockups |
| database-specialist | Esquema, índices, integridade |
| devops-release-engineer | Configuração, dependências, prontidão para build |

Numa área pequena, escolha só os relevantes e diga quais ficaram de fora. Peça a todos que não editem arquivos.

## 3. Consolidar

1. Junte os achados repetidos e confira no código todo CRITICAL e HIGH antes de relatar.
2. Ordene por gravidade, com arquivo, impacto, correção, dono e esforço.

## Concluído quando

- Cada achado alto foi confirmado por você no código.
- O relatório separa fato medido, análise estática e não verificado.
- `git status` mostra que nenhum arquivo mudou.
- Há um plano de correção em ordem. Corrigir depende do pedido do usuário.
