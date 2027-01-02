# Fórmulas de saúde

Código: `src/features/health/domain/formulas.ts`. Testes ao lado, com os números dos mockups.

São estimativas para adultos saudáveis. Não são diagnóstico nem prescrição. **Precisam da revisão de um profissional antes do lançamento.**

| Cálculo | Regra | Origem |
| --- | --- | --- |
| IMC | peso / altura² | mockup |
| Taxa basal | 10 × kg + 6,25 × cm − 5 × idade, +5 (masculino) ou −161 (feminino) | mockup, Mifflin-St Jeor |
| Gasto diário | taxa basal × 1,2 / 1,375 / 1,55 / 1,725 / 1,9 | mockup |
| Proteína | 1,8 (perder), 1,6 (manter), 2,0 (ganhar) g/kg | mockup |
| Gordura | 1 g/kg | mockup |
| Carboidrato | calorias que sobram / 4 | mockup |
| Meta calórica | gasto −300 (perder), 0 (manter), +250 (ganhar), arredondado a 50 | proposta |
| Água | 30 ml/kg, arredondado a 250 ml, entre 1 e 5 L | proposta |

"Criar hábitos" e "Cuidar da saúde" usam os valores de manutenção.

## Proteções acrescentadas

- **Piso calórico:** o maior entre 1.200 kcal e a taxa basal. O mockup usa 1.500 fixo, que pode passar do gasto de pessoas pequenas e sedentárias.
- **Sem déficit abaixo de IMC 18,5**, mesmo que o objetivo escolhido seja perder peso.
- **Teto de 30% das calorias** para proteína e para gordura na sugestão. Sem isso, pesos altos com poucas calorias deixariam quase nada para carboidrato. Não altera o exemplo do mockup.
- **Idade mínima de 13 anos**, conferida no cadastro, antes de criar a conta, no primeiro passo do onboarding e no banco.

## Dos 13 aos 17 anos

As fórmulas acima valem só para adultos.

- **Sem estimativa de calorias.** O banco recusa uma estimativa nessa idade.
- **Calorias e macros só com plano de profissional.** O app recomenda verificar com um nutricionista quantas calorias consumir por dia e oferece o campo para informar o valor. Para salvar, a pessoa confirma que um nutricionista ou médico definiu o plano.
- **Mínimo de 1.200 kcal, o mesmo do app inteiro.** Ele não foi pensado para essa idade e pode ser pouco para um adolescente. O valor próprio precisa vir de um nutricionista e entra em dois lugares: `private.teen_calorie_floor()`, por uma migration nova, e `TEEN_CALORIE_FLOOR`.
- **Metas antigas sem confirmação** ficam guardadas, mas o app não as usa.
- **Sem o objetivo de perder peso**, também recusado no banco.
- **Altura e peso opcionais.** Sexo biológico não é perguntado, porque nada o usa ainda.
- **Água:** 1,75 L por dia como ponto de partida, ajustável. Valor proposto, a revisar com um profissional.
- **Treinos:** a mesma sugestão por nível de atividade dos adultos.
- **Aos 18 anos:** a pessoa volta ao onboarding para completar os dados. Plano, buddy, identidade de gênero, altura e preferências alimentares são mantidos.

## Plano próprio

As quatro metas (energia, proteína, carboidratos e gorduras) são editáveis separadamente. Quem tem 18 anos ou mais e usa o próprio plano pode deixar sexo, altura e peso em branco; sem os três, o app não oferece estimativa. Se as calorias dos macros (4, 4 e 9 kcal por grama) ficarem mais de 10% longe da meta de energia, o app avisa e deixa salvar. Adultos também podem pedir para ajustar carboidratos e gorduras.

O banco confere apenas faixas gerais (1.200 a 4.500 kcal, por exemplo). O piso pela taxa basal é aplicado no app e só na estimativa. O plano da pessoa segue as faixas gerais.
