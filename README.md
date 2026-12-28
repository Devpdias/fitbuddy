# FitBuddy

Aplicativo mobile de alimentação, treinos, água e evolução pessoal, com mascotes que acompanham o usuário.

Por enquanto o repositório tem só o design: um protótipo navegável, sem backend, banco de dados ou login real.

## Como ver o protótipo

Baixe o repositório e abra `design/index.html` no navegador. Não precisa instalar nada. As fontes vêm do Google Fonts, então a primeira abertura pede internet.

Para percorrer o app desde o começo, abra `design/telas/Main.dc.html`.

## O que tem em cada pasta

| Caminho | Conteúdo |
| --- | --- |
| `design/index.html` | Galeria com todas as telas, por área |
| `design/telas/` | Uma tela por arquivo. Os arquivos `DS-*` são o Design System |
| `design/telas/support.js` | Motor pequeno que desenha as telas no navegador |
| `design/assets/` | Mascotes, medalhas, comidas e itens da loja |
| `design/canvas.json` | Posição e nome das telas no canvas de design |

## Bom saber

- Os dados (João Vitor, calorias, preços em moedas) são exemplos.
- Cada tela guarda só o próprio estado. A água somada em uma tela não aparece nas outras.
- O reconhecimento de comida por foto é uma proposta futura.
- As calculadoras de saúde precisam da revisão de um profissional antes de um lançamento.
