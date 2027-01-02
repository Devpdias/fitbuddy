---
name: mobile-testing
description: Use quando o pedido é planejar, escrever ou executar testes do app mobile, medir lacunas de cobertura ou validar um fluxo antes de integrar.
argument-hint: "[fluxo ou arquivos]"
---

# Testes

Alvo: $ARGUMENTS

## 1. Planejar

`qa-engineer` lê o código e `docs/TESTING_STRATEGY.md` e lista os casos: caminho feliz, limites, erro do servidor, sem rede, vazio, 13 a 17 anos quando houver saúde, e acesso de outro usuário quando houver dados. Cada caso recebe o nível mais barato que o prova.

## 2. Escrever

- Domínio, service e componente: `qa-engineer`.
- RLS e funções: `database-specialist` escreve, `qa-engineer` revisa.
- Confirme que o teste novo falha quando o comportamento quebra, e mostre essa falha.

## 3. Executar

| Momento | Comando |
| --- | --- |
| Durante a escrita | `npx jest <arquivo>` |
| Mudança localizada | `npx jest --findRelatedTests <arquivos>` |
| Integração | `npm run check` |
| Banco (Docker ligado) | `npm run db:reset`, `npm run db:test`, `npm run db:isolation` |

Depois de uma falha, repita só o que falhou até passar e então rode o conjunto uma vez.

## 4. Tratar falhas

Falha de código volta ao dono do arquivo. Falha do teste volta ao `qa-engineer`, com a explicação. Teste instável é bug: ache a causa, não repita até passar.

## Concluído quando

- Cada caso planejado tem teste ou lacuna declarada.
- As saídas reais estão no relatório.
- O que exige aparelho ou E2E está listado como não executado.
