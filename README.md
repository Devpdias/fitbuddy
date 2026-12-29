# FitBuddy

Aplicativo mobile de alimentação, treinos, água e evolução pessoal, com mascotes que acompanham o usuário.

React Native, Expo SDK 58, TypeScript e Supabase. Android e iOS.

## Situação

Fase 1 de 8: conta, onboarding, metas sugeridas e perfil básico. As abas Alimentação, Treinos e Conquistas ainda mostram um aviso.

## Como rodar

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha a URL e a chave publicável do Supabase.
3. `npm start` e abra no celular ou emulador.

Com o Docker aberto, `npm run db:start` sobe um Supabase local e imprime a URL e a chave. Os e-mails de teste ficam em `http://localhost:54324`.

## Comandos

| Comando | O que faz |
| --- | --- |
| `npm run check` | Tipos, lint e testes |
| `npm run db:test` | Testes de RLS e funções no banco local |
| `npm run db:isolation` | Isolamento entre dois usuários pela API local |
| `npm run web:local` | Versão web ligada ao Supabase local |
| `npm run db:reset` | Recria o banco local com as migrations |
| `npm run db:types` | Atualiza `src/types/database.ts` |

## Pastas

| Caminho | Conteúdo |
| --- | --- |
| `app/` | Rotas |
| `src/features/` | Funcionalidades: telas usam hooks, hooks usam services |
| `src/ui/`, `src/theme/` | Componentes e tokens do Design System |
| `supabase/` | Migrations e testes de banco |
| `docs/` | [Planejamento](docs/planejamento.md), [fórmulas](docs/formulas.md) e [decisões](docs/decisoes.md) |
| `design/` | Protótipo de referência. Abra `design/index.html` no navegador |

## Como ver o protótipo

Abra `design/index.html` no navegador, sem instalar nada. As fontes vêm do Google Fonts, então a primeira abertura pede internet. Para percorrer o app desde o começo, abra `design/telas/Main.dc.html`.

| Caminho | Conteúdo |
| --- | --- |
| `design/index.html` | Galeria com todas as telas, por área |
| `design/telas/` | Uma tela por arquivo. Os arquivos `DS-*` são o Design System |
| `design/telas/support.js` | Motor pequeno que desenha as telas no navegador |
| `design/assets/` | Mascotes, medalhas, comidas e itens da loja |
| `design/canvas.json` | Posição e nome das telas no canvas de design |

No protótipo, os dados (João Vitor, calorias, preços em moedas) são exemplos e cada tela guarda só o próprio estado. O reconhecimento de comida por foto é uma proposta futura. As calculadoras de saúde precisam da revisão de um profissional antes de um lançamento.
