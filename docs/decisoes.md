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
| 2A | Experiência completa a partir dos 13 anos, no lugar do modo adolescente da fase 1 | Decisão do time. Continuam fora a estimativa de calorias e o objetivo de emagrecer, que valem só para adultos |
| 2A | Um único `complete_onboarding` e um único `save_goals` para todas as idades | A idade só muda o que é opcional e o que é recusado. Substitui as funções separadas da fase 1 |
| 2A | Aviso para menores de 18 anos com aceite obrigatório, gravado em `user_consents` como `teen_notice` | O banco não conclui o onboarding sem ele. A validade do aceite do próprio menor precisa ser confirmada com advogado |
| 2A | Metas guardam a origem: `suggested`, `manual` ou `plan` | Um plano da pessoa não é trocado pela estimativa nem limitado pelo piso calculado |
| 2A | Um número inválido continua à vista e vale nulo, mesmo ao sair do campo | Bloqueia o botão de salvar, em vez de trocar o número sozinho e gravar um valor diferente do que a pessoa digitou |
| 2B | O catálogo de alimentos fica no banco, com a busca no servidor | Dentro do app a busca seria mais rápida, mas o servidor não conferiria os cálculos |
| 2B | Leite e outros itens sem valores na TACO vêm do USDA, com a fonte em cada item | Só com a TACO, a pessoa teria de cadastrar o próprio leite |
| 2B | `Tr` (traço) e `NA` (não aplicável) da TACO viram 0; o que não tem informação fica nulo | Traço e não aplicável são quantidade desprezível ou nenhuma. Um dado ausente não pode virar zero |

## Desde 02/01/2027, com a numeração nova das fases

| Fase | Decisão | Motivo |
| --- | --- | --- |
| 1 | App de teste com nome, pacote e links próprios, definidos em `app.config.ts` | Pode ser instalado ao lado do oficial, e o link do e-mail abre o app certo |
| 1 | O app recusa também a `service_role` no formato antigo | Só a chave `sb_secret_` era barrada |
| 1 | Os alertas do `npm audit` ficam sem correção forçada | Em 02/01/2027, nenhum dos pacotes com falha entra no app: são usados por testes e ferramentas, ou por uma parte do `react-native-svg` que não importamos. A correção sugerida voltaria o Expo para a versão 52. Rever a cada atualização do SDK |
| 2 | Dos 13 aos 17 anos, metas de calorias só com a confirmação de que um profissional definiu o plano, e com piso próprio | Decisão de 01/01/2027, que substitui a de 30/12/2026. O valor do piso precisa da revisão de um nutricionista |
| 2 | Dos 13 aos 17 anos, o app estima as calorias e o mínimo de cada pessoa por sexo, idade, altura e peso, e deixa editar | Decisão de 02/01/2027, no lugar de não estimar nessa idade. Usa a equação oficial da faixa etária, sem déficit. Editar pede a confirmação do profissional |
| 2 | O aviso de que as calorias são estimadas e devem ser confirmadas com um nutricionista fica visível em todas as idades | Decisão de 02/01/2027. O cálculo varia de pessoa para pessoa |
| 2 | Sexo, altura e peso são opcionais para quem usa o próprio plano | Só a estimativa precisa deles |
| 2 | A data de nascimento não muda depois do onboarding | Trocar a data contornaria as proteções por idade |
| 2 | Excluir a conta pede a senha, conferida no banco, no lugar da confirmação por e-mail do mockup | Ainda não há serviço de e-mail para pessoas de fora da equipe, e a senha impede que um aparelho aberto apague a conta |
| 2 | Medidas do corpo além do peso ficam para a fase 8 | Dependem do histórico e dos gráficos |
| 2 | Preferências sem efeito ainda, como sons e notificações, não aparecem | Não mostrar botão sem função |
