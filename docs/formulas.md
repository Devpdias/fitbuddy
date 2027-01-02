# Fórmulas de saúde

Código: `src/features/health/domain/formulas.ts`. Testes ao lado, com os números dos mockups.

São estimativas para pessoas saudáveis. Não são diagnóstico nem prescrição. **Precisam da revisão de um profissional antes do lançamento.**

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

## Aviso de estimativa

Em qualquer idade, as telas com calorias mostram que o valor é estimado, pode variar de pessoa para pessoa e deve ser confirmado com um nutricionista. Decisão de 02/01/2027.

## Proteções acrescentadas

- **Piso calórico:** o maior entre 1.200 kcal e a taxa basal. O mockup usa 1.500 fixo, que pode passar do gasto de pessoas pequenas e sedentárias.
- **Sem déficit abaixo de IMC 18,5**, mesmo que o objetivo escolhido seja perder peso.
- **Teto de 30% das calorias** para proteína e para gordura na sugestão. Sem isso, pesos altos com poucas calorias deixariam quase nada para carboidrato. Não altera o exemplo do mockup.
- **Idade mínima de 13 anos**, conferida no cadastro, antes de criar a conta, no primeiro passo do onboarding e no banco.

## Dos 13 aos 17 anos

As fórmulas acima valem só para adultos. Nessa idade o app usa o gasto energético estimado (EER) das *Dietary Reference Intakes for Energy* (2023), das National Academies, também publicado pela [Health Canada](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/equations-estimate-energy-requirement.html). As equações foram conferidas nas duas fontes em 02/01/2027: [resumo das National Academies](https://www.nationalacademies.org/read/26818/chapter/2), tabela S-2.

Resultado em kcal por dia, com idade em anos, altura em cm e peso em kg:

| Sexo | Categoria | Equação |
| --- | --- | --- |
| Masculino | Inativo | −447,51 + 3,68 × idade + 13,01 × altura + 13,15 × peso |
| Masculino | Pouco ativo | 19,12 + 3,68 × idade + 8,62 × altura + 20,28 × peso |
| Masculino | Ativo | −388,19 + 3,68 × idade + 12,66 × altura + 20,46 × peso |
| Masculino | Muito ativo | −671,75 + 3,68 × idade + 15,38 × altura + 23,25 × peso |
| Feminino | Inativo | 55,59 − 22,25 × idade + 8,43 × altura + 17,07 × peso |
| Feminino | Pouco ativo | −297,54 − 22,25 × idade + 12,77 × altura + 14,73 × peso |
| Feminino | Ativo | −189,55 − 22,25 × idade + 11,74 × altura + 18,34 × peso |
| Feminino | Muito ativo | −709,59 − 22,25 × idade + 18,22 × altura + 14,25 × peso |

Soma-se o custo do crescimento: aos 13 anos, 25 (masculino) ou 30 (feminino); dos 14 aos 17, 20.

- **Meta sugerida:** o gasto da categoria da pessoa, arredondado a 50, sem déficit nem acréscimo por objetivo. "Pouco" usa a categoria inativa, "Médio" a pouco ativa e "Bastante" a ativa. Essa correspondência é proposta nossa, a revisar com um profissional.
- **Mínimo por pessoa:** o gasto da categoria inativa, arredondado para baixo a 50, nunca menor que 1.200 kcal. Vale para a estimativa e para o plano próprio. Um plano médico com menos que isso é recusado. O app calcula em `personalCalorieFloor` e o banco repete em `private.teen_calorie_floor`.
- **Sem sexo, altura ou peso** não há estimativa, e o mínimo volta a ser 1.200 kcal, que não foi pensado para essa idade.
- **Macros sugeridos:** 20% de proteína, 30% de gordura e o resto de carboidrato. Ficam dentro das [faixas de 4 a 18 anos](https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients-dietary-reference-intakes-tables-2005.html): 10 a 30%, 25 a 35% e 45 a 65%. A escolha dentro da faixa é proposta nossa.
- **Confirmação do profissional:** a estimativa sem mudança não pede. Mudar calorias ou macros, ou usar um plano próprio, pede a confirmação de que um nutricionista ou médico definiu o plano.
- **Metas antigas sem confirmação** ficam guardadas, mas o app não as usa.
- **Sem o objetivo de perder peso**, também recusado no banco.
- **Sexo, altura e peso opcionais.** Servem só para a estimativa.
- **Água:** 1,75 L por dia como ponto de partida, ajustável. Valor proposto, a revisar com um profissional.
- **Treinos:** a mesma sugestão por nível de atividade dos adultos.
- **Aos 18 anos:** a pessoa volta ao onboarding para completar os dados. Plano, buddy, identidade de gênero, altura e preferências alimentares são mantidos.

## Plano próprio

As quatro metas (energia, proteína, carboidratos e gorduras) são editáveis separadamente. Quem tem 18 anos ou mais e usa o próprio plano pode deixar sexo, altura e peso em branco; sem os três, o app não oferece estimativa. Se as calorias dos macros (4, 4 e 9 kcal por grama) ficarem mais de 10% longe da meta de energia, o app avisa e deixa salvar. Adultos também podem pedir para ajustar carboidratos e gorduras.

O banco confere apenas faixas gerais (1.200 a 4.500 kcal, por exemplo). O piso pela taxa basal é aplicado no app e só na estimativa. O plano da pessoa segue as faixas gerais.
