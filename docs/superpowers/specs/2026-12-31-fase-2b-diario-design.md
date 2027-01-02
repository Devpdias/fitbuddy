# Fase 2B: diário alimentar. Desenho

Aprovado em 31/12/2026. Detalha a seção 12 do [planejamento](../../planejamento.md) e vale sobre ela onde houver diferença.

## Intenção

A pessoa registra o que comeu e vê quanto falta para as próprias metas. O app acompanha um plano que já é dela; não prescreve dieta. O registro manual também será o caminho de apoio quando a foto (2C) falhar.

**Pronta quando:** registrar, editar, trocar e excluir atualiza os totais em Alimentação, Macros, Histórico e Início.

**Fora:** foto, código de barras, marcas, favoritos, XP, moedas, água, treino, modo sem conexão. Nada disso aparece como "Em breve".

**Não pode acontecer:** dado ausente virar zero em silêncio; mudança no catálogo ou na meta alterar dias passados; mensagem que culpe, mande compensar ou sugira comida para fechar números.

## Caminhos considerados

| Decisão | Escolha | Descartado e por quê |
| --- | --- | --- |
| Onde fica o catálogo | No banco, com busca no servidor | Dentro do app: busca mais rápida, mas o servidor não conferiria os cálculos |
| Leite e outros itens sem valores na TACO | Completar com o USDA, com a fonte em cada item | Só TACO: a pessoa teria de cadastrar o próprio leite |
| Entrega | Dois PRs: catálogo, depois diário | Um só: difícil de revisar |

## Catálogo

Fonte: planilha oficial da TACO, 4ª edição, [NEPA/UNICAMP](https://nepa.unicamp.br/publicacoes/tabela-taco-excel/), 597 alimentos, baixada em 31/12/2026.
SHA-256: `a66b8ec528daeabc63bc2b015fc9bd8c6d76b941c2fc0ed93a4311d449302d14`.

| Na planilha | No banco |
| --- | --- |
| Número | Arredondado: 1 casa em kcal, 2 nos macros |
| `Tr` (traço) e `NA` (não aplicável) | 0 |
| Negativo muito pequeno (4 carboidratos calculados por diferença) | 0. Abaixo de −0,1, a importação falha |
| `*` (em reavaliação): códigos 450, 457, 458 e 591 | Não entram. Três ganham um item do USDA; o coco verde fica de fora |
| Em branco: só os macros da aguardente (472) | Nulo, "sem informação" |

Complemento: [USDA FoodData Central, SR Legacy](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_json_2018-04.zip), conferido em 31/12/2026. Valores por 100 g:

| No lugar de | FDC ID | Nome no app | kcal | Proteína | Carboidrato | Gordura |
| --- | --- | --- | --- | --- | --- | --- |
| 458 | 172217 | Leite, de vaca, integral | 61 | 3,15 | 4,78 | 3,27 |
| 457 | 173432 | Leite, de vaca, desnatado | 35 | 3,37 | 4,86 | 0,18 |
| 450 | 171285 | Iogurte, de frutas, com baixo teor de gordura | 102 | 4,37 | 19,00 | 1,08 |

O USDA não tem iogurte comum de abacaxi, por isso o nome genérico. Também não tem coco verde: só o maduro, que é outro alimento e já está na TACO. Usar um pelo outro daria um valor errado.

- O preparo sai do nome para um campo próprio.
- A TACO e o USDA usam 100 g, inclusive em bebidas. `ml` só existe em alimentos próprios.
- Medidas caseiras: cerca de 80 alimentos comuns, com a fonte registrada em cada uma. Fonte: [Tabela de Medidas Referidas, IBGE, POF 2008-2009](https://biblioteca.ibge.gov.br/visualizacao/livros/liv50000.pdf). Os demais ficam em gramas.
- Busca sem acento e sem diferença de maiúsculas, por nome, preparo e outros nomes ("aipim" encontra mandioca).
- A TACO exige citação. A fonte aparece no detalhe da quantidade e em uma linha do perfil, até a tela "Sobre" existir.

## Alimento próprio

A pessoa informa nome, porção, unidade (g ou ml) e calorias. Os macros são opcionais e, vazios, ficam nulos. O servidor converte para 100. Só ela vê. Editar não muda registros antigos; excluir arquiva.

## Diário

- Quatro refeições por dia: café da manhã, almoço, café da tarde e jantar.
- Cada item copia nome, preparo, unidade, fonte e nutrientes por 100. Mudar a quantidade usa a cópia; trocar o alimento gera outra.
- O app envia alimento e quantidade. O servidor calcula, valida e confere o dono.
- O ID do item nasce quando a tela abre. Tocar duas vezes ou reenviar não duplica.
- Dias passados podem ser alterados, até um ano atrás. Dias futuros não.
- "Hoje" segue o fuso do perfil. Se o celular mudou de fuso, o app atualiza o perfil ao abrir.
- A soma usa valores sem arredondar; só a tela arredonda.
- Com item sem informação, o total vem com "1 item sem informação de proteína".

## Telas

| Tela | Protótipo | O que muda |
| --- | --- | --- |
| Alimentação | `Alimentacao` | Sai o cartão da foto. Entra o acesso ao Histórico |
| Refeição | `Almoco` | Quantidade em gramas ou medida, e não em multiplicador. Cada mudança é salva na hora, sem o botão "Salvar" |
| Adicionar | `AdicionarAlimento`, `BuscaAlimento`, `BuscaVazia` | Abas Recentes e Refeições (repetir uma anterior). Saem Foto, Código, Favoritos e os filtros |
| Quantidade | `Quantidade` | Mostra a fonte. Também serve para editar |
| Criar alimento | `CriarAlimento` | Igual |
| Macros | `MacrosDia` | Sai a sugestão de comida do Nino |
| Histórico | `HistoricoAlimentar` | Semana a semana. A média ignora hoje e dias sem registro |
| Início | `Inicio`, `InicioNovoDia` | Só consumo, metas e refeições. Trilha, água, treino, nível e atalhos entram com seus módulos |

`DetalhesNutri` não será feita: fibras, sódio e saturadas não estão no nosso catálogo. Depois de adicionar, o app volta à refeição, sem a tela de prêmio.

## Metas e avisos

- Vale a meta vigente no dia. Antes da primeira meta, ou sem meta de calorias, aparece só o consumo.
- Abaixo: "Faltam 40 g". Diferença que arredonda para zero: "Meta alcançada". Acima: barra cheia com marca e "120 kcal acima da sua meta". Texto e ícone, nunca só cor.
- "Mostrar calorias", no perfil, esconde calorias no Início e no diário, em qualquer idade. Os macros continuam.
