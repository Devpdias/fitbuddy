# Decisões técnicas

| Fase | Decisão | Motivo |
| --- | --- | --- |
| 1 | Funções públicas do banco apenas repassam para o esquema `private` | O código com privilégio elevado fica fora da API |
| 1 | `onboarded_at`, metas e mascotes não têm escrita direta pelo app | Só o servidor marca o onboarding, define a data da meta e libera mascotes |
| 1 | Onboarding salvo em uma única transação, repetível | Se a resposta se perder na rede, tentar de novo não duplica nada |
| 1 | Sessão cifrada no AsyncStorage, com a chave no SecureStore | O tamanho da sessão passa do indicado para o SecureStore |
| 1 | `expo-crypto` ligado à interface Web Crypto | Sem isso o PKCE usaria números previsíveis e o método `plain` |
| 1 | Rascunho do onboarding só na memória | São dados de saúde e o fluxo é curto |
| 1 | Balu aparece no passo 5, mas bloqueado | O mockup deixa escolhê-lo ali e, em outra tela, diz que ele libera no nível 8 |
| 1 | Mesma mensagem para e-mail inexistente e senha errada | Não revela quem tem conta |
| 1 | Aceite gravado com a versão `rascunho-2026-12` | Os textos legais não existem; a versão final exigirá novo aceite |
| 1 | `app/index.tsx` é a entrada única e espera o guarda abrir a rota | Redirecionar antes disso é ignorado pelo Expo Router e deixa a tela em branco |
| 1 | A navegação fica montada enquanto o perfil carrega | Desmontar fazia os links de e-mail perderem o código, que só vale uma vez |
| 1 | A data de nascimento é pedida no cadastro e não vai no pedido de criação da conta | Menores de 13 anos não deixam nome nem e-mail no servidor. Ela fica na memória para preencher o onboarding |
| 1 | "Sair da conta" no primeiro passo do onboarding | Sem isso, quem entrou com a conta errada não tinha como voltar |
| 1 | Uso a partir de 13 anos, com modo adolescente até os 17 | A proposta é educativa, mas as fórmulas são para adultos e contar calorias pode fazer mal nessa idade |
| 1 | Funções separadas no banco para o modo adolescente | Cada caminho recusa a idade do outro, e o app não consegue gravar peso ou calorias de adolescentes |
| 1 | Quem faz 18 anos refaz o onboarding | Reaproveita as telas e a função, que já podia ser repetida |
