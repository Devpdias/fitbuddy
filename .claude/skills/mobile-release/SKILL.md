---
name: mobile-release
description: Use quando o pedido é preparar versão, build Android ou iOS, distribuição de teste ou publicação nas lojas do app mobile.
argument-hint: "[versão e canal]"
---

# Versão

Alvo: $ARGUMENTS

Preparar é livre. Cada ação externa (push, tag, build na nuvem, envio às lojas, banco remoto) precisa de autorização própria do usuário, com o comando e o efeito à vista. Autorizar o build não autoriza o envio.

## 1. Conferir a prontidão

1. Árvore limpa e branch certa. `npm ci` e `npm run check`.
2. Testes de banco no Supabase local.
3. Auditoria do `security-auditor` e regressão do `qa-engineer` sobre o que mudou desde a última versão.
4. Pendências de lançamento na fase 8 do README: textos legais, revisão de saúde, e-mail de produção, testes em aparelhos reais.

Um CRITICAL ou HIGH aberto interrompe a versão.

## 2. Preparar

`devops-release-engineer`:

1. Compara versões nativas com `node_modules/expo/bundledNativeModules.json`.
2. Ajusta `version`, `android.versionCode` e `ios.buildNumber`.
3. Confere `eas.json`. Hoje o arquivo não existe: a primeira versão inclui criá-lo, com perfis de desenvolvimento, teste e produção.
4. Valida com `npx expo config --type public` e revisa permissões nativas e variáveis públicas.

`technical-writer` escreve as notas da versão.

## 3. Pedir autorização e executar

Apresente, uma ação por vez: comando, conta e ambiente, efeito, como desfazer. Execute só o que foi autorizado.

## 4. Verificar

Instale o build num aparelho real e percorra cadastro, login, onboarding e o que mudou. Sem aparelho, a versão fica "gerada, não verificada".

## Concluído quando

- Cada item tem evidência ou está declarado como pendência.
- O relatório traz versão, commit, perfil, link do build e plano de reversão.
- Nenhuma ação externa foi feita sem autorização.
