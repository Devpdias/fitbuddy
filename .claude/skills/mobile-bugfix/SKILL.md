---
name: mobile-bugfix
description: Use quando algo no app mobile falha, trava, mostra dado errado ou parou de funcionar, ou quando um teste quebra sem causa conhecida.
argument-hint: "[sintoma]"
---

# Correção de bug

Sintoma: $ARGUMENTS

## 1. Reproduzir

Registre passos, esperado e obtido. `qa-engineer` escreve o teste que falha pelo motivo certo; nesta etapa, entregar com o teste falhando é o esperado. Se não der para reproduzir, diga o que falta e não aplique correção por palpite.

## 2. Achar a causa

1. Siga o dado da tela ao banco e ache o primeiro ponto em que ele fica errado.
2. Veja o que mudou: `git log -p -- <arquivo>`.
3. Escreva a causa em uma frase, com arquivo e linha, e a evidência.
4. Com várias hipóteses plausíveis e independentes, use um agente para cada uma. Com Agent Teams, peça que tentem derrubar as hipóteses uns dos outros.

## 3. Corrigir

O dono do arquivo faz a menor correção na causa, não no sintoma. Procure o mesmo erro em código parecido e relate; só corrija ali se for o mesmo bug.

## 4. Validar

1. O teste da etapa 1 passa.
2. `npm run check`, e os testes de banco se `supabase/` mudou.
3. `code-reviewer` revisa. `security-auditor` entra se o bug toca sessão, dados ou permissões.

## Concluído quando

- A causa está explicada, não só o sintoma removido.
- O teste falhou antes e passou depois, com as duas saídas.
- Nenhum CRITICAL ou HIGH está aberto.
- Se o comportamento mudou, o `technical-writer` atualizou a documentação.
