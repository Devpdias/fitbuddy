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

## Medidas caseiras

> IBGE. **Pesquisa de Orçamentos Familiares 2008-2009: Tabela de Medidas Referidas para os Alimentos Consumidos no Brasil**. Rio de Janeiro: IBGE, 2011.

- Endereço: <https://biblioteca.ibge.gov.br/visualizacao/livros/liv50000.pdf>
- Conferida em 31/12/2026.
- Ficam em `scripts/taco/servings.json`: 597 medidas de 295 alimentos, da mais usual para a menos usual. Os outros ficam só em gramas.
- Em "IBGE, POF 2008-2009, p. N", N é a página do arquivo PDF (1 a 545), a que se digita no leitor, e não o número impresso na folha.

### Regras

- Toda quantidade está em uma linha do IBGE para o mesmo alimento, com preparo compatível: cozido com cozido, cru com cru. Nada foi estimado.
- Cada linha do IBGE cita a referência de onde veio o peso. Quando ela é claramente outro alimento, a medida não entra: o cará usa o peso do aipim, e o bolo de coco, o do bolo branco. Item cru com peso do cozido também não entra, como o ovo cru.
- Colheres, conchas e escumadeiras são cheias, como no IBGE. Quando a referência é rasa, o rótulo diz.
- "Colher de servir" é a "colher de arroz/servir" do IBGE. O "copo" é o copo médio, de 240 ml.
- **Bebidas:** o IBGE dá a quantidade em gramas com o mesmo número dos mililitros (240 ml = 240 g). Usamos o número da tabela, sem corrigir pela densidade.

### Aproximações do próprio IBGE

Às vezes o IBGE usa o peso de um alimento ou preparo parecido. Por isso as medidas são aproximadas. Os casos que aceitamos:

- **Feijões:** a linha vale para "preto, mulatinho, roxo, rosinha, etc.", com o peso do feijão branco cozido.
- **Cortes bovinos:** bife e pedaço têm o mesmo peso em todos os cortes.
- **Peixes:** a linha é "peixe de mar", sem separar a espécie.
- **Frango, peixe e porco:** alguns itens grelhados, assados ou cozidos usam o peso do mesmo alimento em outro preparo pronto. O filé de frango grelhado, por exemplo, usa o do frito.
- **Óleos e azeites:** o peso é o de "óleo vegetal".
- **Biscoito recheado, wafer e pastel:** a linha vale para qualquer sabor ou recheio, com o peso do de chocolate ou de carne.

## Outros nomes

`scripts/taco/aliases.json` guarda nomes usados no Brasil que o nome da TACO não acha na busca, como aipim e macaxeira para mandioca. São escolha nossa, não vêm da TACO nem do IBGE.

## Gerar de novo

A planilha não fica no repositório. Baixe do endereço acima e rode:

```sh
npm run taco:import -- caminho/da/planilha.xlsx          # grava as duas migrations
npm run taco:import -- caminho/da/planilha.xlsx --check  # só compara
node --test 'scripts/taco/*.test.mjs'                    # testes do importador
```

As medidas e os outros nomes são editados nos arquivos JSON, e o importador gera a segunda migration. Outra planilha, com hash diferente, interrompe a importação. O `id` de cada alimento vem da fonte e do código, então é sempre o mesmo.
