# FitBuddy

Aplicativo mobile de alimentação, treinos, água e evolução pessoal, com mascotes que acompanham o usuário. A ideia é ensinar bons hábitos no ritmo de cada pessoa, sem culpa.

React Native, Expo SDK 58, TypeScript e Supabase. Android e iOS.

<p align="center">
  <img src="docs/imagens/prototipo-inicio.png" width="190" alt="Início: meta do dia, trilha, água e treino">
  <img src="docs/imagens/prototipo-alimentacao.png" width="190" alt="Alimentação: refeições do dia">
  <img src="docs/imagens/prototipo-treinos.png" width="190" alt="Treinos: treino do dia e rotinas">
  <img src="docs/imagens/prototipo-conquistas.png" width="190" alt="Conquistas: nível, desafios e medalhas">
</p>

<p align="center"><em>Protótipo: é assim que o app vai ficar. O que já funciona está na <a href="#trilha-do-projeto">trilha do projeto</a>.</em></p>

## Conheça os buddies

| <img src="assets/mascots/miau-pulo.png" height="110" alt="Miau, um gato laranja"> | <img src="assets/mascots/nino-feliz.svg" height="110" alt="Nino, um coelho"> | <img src="assets/mascots/pipo-feliz.svg" height="110" alt="Pipo, um sapo"> | <img src="assets/mascots/balu-feliz.svg" height="110" alt="Balu, um urso"> |
| :---: | :---: | :---: | :---: |
| **Miau**<br>Treinador | **Nino**<br>Nutricionista | **Pipo**<br>Hidratação | **Balu**<br>Campeão, libera no nível 8 |

## Trilha do projeto

✅ feito · 🟡 em andamento · ⬜ a fazer

| Fase | Entrega | Situação |
| :---: | --- | :---: |
| 1 | [Conta e onboarding](#fase-1-conta-e-onboarding) | 🟡 |
| 2 | [Alimentação e Início](#fase-2-alimentação-e-início) | ⬜ |
| 3 | [Água](#fase-3-água) | ⬜ |
| 4 | [Treinos](#fase-4-treinos) | ⬜ |
| 5 | [Gamificação](#fase-5-gamificação) | ⬜ |
| 6 | [Buddies e loja](#fase-6-buddies-e-loja) | ⬜ |
| 7 | [Saúde e evolução](#fase-7-saúde-e-evolução) | ⬜ |
| 8 | [Lançamento](#fase-8-lançamento) | ⬜ |

**Como atualizar:** marque o item com `[x]` no mesmo pull request que o entrega. A fase vira 🟡 no primeiro item feito e ✅ quando todos estiverem marcados.

A fase 1 mostra telas do app real. As imagens das fases 2 a 7 são do protótipo e podem ser trocadas pelas reais conforme cada fase ficar pronta.

### Fase 1: Conta e onboarding

A pessoa cria a conta, conta um pouco sobre si, informa o próprio plano ou recebe metas sugeridas e escolhe seu buddy. Dos 13 aos 17 anos, a experiência é a mesma, sem estimativa de calorias nem objetivo de emagrecer.

<p align="center">
  <img src="docs/imagens/app-boas-vindas.png" width="150" alt="Tela de boas-vindas">
  <img src="docs/imagens/app-cadastro.png" width="150" alt="Criar conta">
  <img src="docs/imagens/app-metas.png" width="150" alt="Escolha entre o próprio plano e a estimativa">
  <img src="docs/imagens/app-buddy.png" width="150" alt="Escolha do buddy">
  <img src="docs/imagens/app-inicio.png" width="150" alt="Início atual, com as metas">
</p>


- [x] Navegação, tema e componentes do Design System
- [x] Criar conta, confirmar e-mail, entrar e recuperar a senha
- [x] Onboarding em 5 passos, com metas sugeridas
- [x] Perfil básico: ver dados, ajustar metas e objetivo, sair da conta
- [x] Modo adolescente e idade mínima de 13 anos
- [x] Isolamento entre usuários testado no banco local
- [ ] Migrations das fases 1 e 2A aplicadas no Supabase de São Paulo
- [ ] Endereços de retorno e regra de senha configurados no painel
- [ ] Cadastro e link do e-mail testados em celular real

### Fase 2: Alimentação e Início

A pessoa registra a refeição pela busca ou por uma foto, que a IA analisa e ela confere antes de salvar. O Início passa a mostrar o consumo do dia.

<p align="center">
  <img src="docs/imagens/prototipo-alimentacao.png" width="170" alt="Refeições do dia">
  <img src="docs/imagens/prototipo-quantidade.png" width="170" alt="Escolha da quantidade">
  <img src="docs/imagens/prototipo-inicio.png" width="170" alt="Início com o consumo do dia">
</p>

**2A. Ajustar a base**

- [x] Experiência completa dos 13 aos 17 anos, com os cuidados definidos
- [x] As 4 metas editáveis: calorias, proteínas, carboidratos e gorduras
- [x] Opção "Já tenho um plano" no onboarding
- [x] Aviso com aceite obrigatório para menores de 18 anos

**2B. Diário**

- [x] Base TACO importada e conferida
- [ ] Busca com preparo e medidas caseiras
- [ ] Alimento próprio
- [ ] Registrar, editar, trocar e excluir nas 4 refeições
- [ ] Avisos de quanto falta e de meta ultrapassada
- [ ] Histórico e Início com dados reais

**2C. Foto com IA (em espera até escolher a IA)**

- [x] Pesquisar opções open source
- [ ] Testar as opções e escolher a IA
- [ ] Identificar os alimentos e estimar os gramas
- [ ] Corrigir com o lápis antes de confirmar
- [ ] Consentimento, limite diário e descarte da foto
- [ ] Medir os acertos com pratos brasileiros

### Fase 3: Água

Um toque registra o copo. O Pipo reage e lembra de beber água, sem pressão.

<p align="center">
  <img src="docs/imagens/prototipo-agua.png" width="170" alt="Registro de água com o Pipo">
</p>

- [ ] Registrar e desfazer
- [ ] Histórico e meta
- [ ] Lembretes que pausam ao bater a meta
- [ ] Reações do Pipo

### Fase 4: Treinos

A pessoa monta a rotina, registra cada série com repetições e carga e descansa com o cronômetro.

<p align="center">
  <img src="docs/imagens/prototipo-treinos.png" width="170" alt="Treino do dia e rotinas">
  <img src="docs/imagens/prototipo-series.png" width="170" alt="Registro de séries">
</p>

- [ ] Definir como adicionar exercícios à rotina e registrar uma caminhada
- [ ] Catálogo de exercícios
- [ ] Criar e editar rotinas
- [ ] Séries, cargas e descanso
- [ ] Retomar um treino interrompido sem perder nada
- [ ] Calendário e histórico

### Fase 5: Gamificação

Cada registro rende XP e moedas. A trilha do dia, os desafios e as medalhas premiam a constância.

<p align="center">
  <img src="docs/imagens/prototipo-conquistas.png" width="170" alt="Nível, desafios e medalhas">
  <img src="docs/imagens/prototipo-medalhas.png" width="170" alt="Coleção de medalhas">
</p>

- [ ] Definir o que acontece depois do nível 10
- [ ] XP, níveis e carteira de moedas
- [ ] Trilha do dia, incluindo o dia de descanso
- [ ] Desafios diários e semanais, sem incentivar restrição ou excesso
- [ ] Medalhas
- [ ] Testes que garantem que nenhum prêmio é pago duas vezes

### Fase 6: Buddies e loja

As moedas compram roupas e acessórios. A amizade com cada buddy cresce com o uso.

<p align="center">
  <img src="docs/imagens/prototipo-buddies.png" width="170" alt="Turma de buddies">
  <img src="docs/imagens/prototipo-loja.png" width="170" alt="Loja de acessórios">
</p>

- [ ] Tela dos buddies, troca do principal e amizade
- [ ] Loja e compra com moedas
- [ ] Guarda-roupa
- [ ] Artes que faltam, como roupas em outras poses

### Fase 7: Saúde e evolução

Calculadoras explicadas e gráficos que mostram a tendência, não só o número do dia.

<p align="center">
  <img src="docs/imagens/prototipo-evolucao.png" width="170" alt="Gráficos de evolução">
</p>

- [ ] 7 calculadoras
- [ ] Registro de peso e medidas
- [ ] Gráficos por semana, mês e ano
- [ ] IMC por idade para quem tem de 13 a 17 anos

### Fase 8: Lançamento

- [ ] Uso sem internet, com envio posterior
- [ ] Leitura de código de barras
- [ ] Baixar os dados e excluir a conta
- [ ] Biometria e revisão de acessibilidade
- [ ] Termos de uso e Política de privacidade
- [ ] Revisão das fórmulas e metas por um profissional de saúde
- [ ] Regra de autorização do responsável, dos 13 aos 17 anos, confirmada com um advogado
- [ ] Serviço de e-mail para produção
- [ ] Testes completos em Android e iOS reais
- [ ] Publicação nas lojas

Os detalhes técnicos de cada fase estão no [planejamento](docs/planejamento.md).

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
| `docs/imagens/` | Imagens deste README |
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

No protótipo, os dados (João Vitor, calorias, preços em moedas) são exemplos e cada tela guarda só o próprio estado. O reconhecimento de comida por foto entra na fase 2C. As calculadoras de saúde precisam da revisão de um profissional antes de um lançamento.
