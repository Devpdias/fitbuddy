# Fontes dos alimentos

O catálogo tem 596 alimentos: 593 da TACO e 3 do USDA. Os valores são por 100 g, inclusive em bebidas.

## TACO

> NEPA – Núcleo de Estudos e Pesquisas em Alimentação. **Tabela Brasileira de Composição de Alimentos (TACO)**. 4. ed. rev. e ampl. Campinas: NEPA/UNICAMP, 2011.

- Endereço: <https://nepa.unicamp.br/publicacoes/tabela-taco-excel/>
- Baixada em 31/12/2026, com 597 alimentos. Usamos só a primeira aba.
- SHA-256: `a66b8ec528daeabc63bc2b015fc9bd8c6d76b941c2fc0ed93a4311d449302d14`

### Regras de conversão

| Na planilha | No banco |
| --- | --- |
| Número | Arredondado: 1 casa em kcal, 2 nos macros |
| `Tr` (traço) e `NA` (não aplicável) | 0 |
| Negativo muito pequeno: carboidrato de 288, 322, 337 e 400, calculado por diferença | 0. Abaixo de −0,1, a importação falha |
| `*` (em reavaliação): 450, 457, 458 e 591 | Não entra |
| Em branco: só os macros da aguardente (472) | Nulo, "sem informação" |

Nos nomes:

- O preparo sai do fim do nome para um campo próprio: "Arroz, integral, cozido" vira "Arroz, integral" e "cozido". O tempo depois da barra sai: "cozido/10minutos" vira "cozido".
- Saem os espaços sobrando, o trema ("Lingüiça" vira "Linguiça") e os números de nota de rodapé ("Cana, aguardente ¹").
- O código 540 aparece só como "L" na primeira aba. Usamos "Feijoada", o nome do mesmo código na segunda aba.
- Fora isso, a grafia é a da TACO.

## USDA

> U.S. Department of Agriculture, Agricultural Research Service. **FoodData Central, SR Legacy**, abril de 2018.

- Endereço: <https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip>
- Conferido em 31/12/2026.

Cobre três dos quatro itens que a TACO está reavaliando:

| No lugar de | FDC ID | Descrição original | Nome no app | kcal | Proteína | Carboidrato | Gordura |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 458 | 172217 | Milk, whole, 3.25% milkfat, without added vitamin A and vitamin D | Leite, de vaca, integral | 61 | 3,15 | 4,78 | 3,27 |
| 457 | 173432 | Milk, nonfat, fluid, without added vitamin A and vitamin D (fat free or skim) | Leite, de vaca, desnatado | 35 | 3,37 | 4,86 | 0,18 |
| 450 | 171285 | Yogurt, fruit, low fat, 10 grams protein per 8 ounce | Iogurte, de frutas, com baixo teor de gordura | 102 | 4,37 | 19,00 | 1,08 |

- **Iogurte:** o USDA não tem o de abacaxi da TACO, por isso o nome genérico.
- **Coco verde (591):** ficou de fora. O USDA só tem o coco maduro, que é outro alimento e já está na TACO. Usar um pelo outro daria um valor errado.

## Gerar de novo

A planilha não fica no repositório. Baixe do endereço acima e rode:

```sh
npm run taco:import -- caminho/da/planilha.xlsx          # grava a migration
npm run taco:import -- caminho/da/planilha.xlsx --check  # só compara
node --test 'scripts/taco/*.test.mjs'                    # testes do importador
```

Outra planilha, com hash diferente, interrompe a importação. O `id` de cada alimento vem da fonte e do código, então é sempre o mesmo.
