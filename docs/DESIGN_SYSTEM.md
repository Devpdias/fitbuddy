# Design System

A referência oficial é `design/`: abra `design/index.html` no navegador. Os arquivos `DS-*` de `design/telas/` definem fundamentos, componentes, mascotes, medalhas e movimento. No código, os valores estão em `src/theme/tokens.ts`, que é a única fonte de cores e medidas.

## Identidade

Kawaii, pastel, flat e minimalista. Cartões arredondados, sombra curta e sólida nos botões, mascotes ilustrados. Nunca emoji no lugar de ilustração, nunca tela genérica.

## Tokens

| Grupo | Valores |
| --- | --- |
| Verdes | `green` #91B85B, `greenDark` #64883C, `greenLight` #B7D18A |
| Ação e texto verde | `greenAction` #587A33, `greenText` #446326 |
| Fundos | `background` #FFFCF4, `cream` #FFF8E9 |
| Destaque | `yellow` #F5C65B, `water` #8CC8E6 |
| Texto | `text` #55452F, `textSoft` #6B5C44 |
| Linha e erro | `line` #E9E3D5, `error` #A8412C |
| Espaços | `xs` 4, `sm` 8, `md` 12, `lg` 16, `xl` 20, `xxl` 28, `huge` 44 |
| Raios | `field` 18, `item` 24, `card` 28, `sheet` 32, `button` 36 |
| Fontes | Fredoka nos títulos, Nunito no resto |
| Movimento (ms) | `press` 100, `screen` 260, `sheet` 300, `buddy` 600, `progress` 800 |
| Toque | `hitSize` 44 |

A lista completa está no arquivo. Os verdes claros são para preenchimento; texto e botões usam `greenText` e `greenAction`, mais escuros.

## Componentes de `src/ui`

| Uso | Componentes |
| --- | --- |
| Estrutura | `Screen`, `Header`, `ListRow` |
| Texto e ícone | `Txt`, `Icon` |
| Ação | `Button`, `IconButton` |
| Formulário | `Field`, `FormField`, `InlineError`, `Checkbox`, `SwitchRow`, `ChoiceTile`, `ChoiceCard`, `Stepper`, `NumberStepper`, `SliderCard` |
| Retorno | `Message`, `Bubble`, `ProgressBar` |

Os mascotes usam `Mascot`, em `src/features/mascots`.

## Para cada tela

1. Ache o mockup e anote componentes, medidas, textos e movimento.
2. Reaproveite `src/ui`. Componente novo só se for usado em mais de um lugar.
3. Cubra carregamento, vazio, erro e sucesso. O mockup nem sempre mostra todos.
4. Confira em 320 e 390 pontos de largura e com fonte ampliada.
5. Respeite a preferência de menos movimento.
6. Divergência do mockup é registrada em [decisoes.md](decisoes.md), com o motivo.

Textos: acolhedores, curtos, sem culpa, sem pressão e sem incentivo a restrição ou excesso.
