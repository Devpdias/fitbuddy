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
| 1 | [Fundação](#fase-1-fundação) | 🟡 |
| 2 | [Conta, onboarding e perfil](#fase-2-conta-onboarding-e-perfil) | 🟡 |
| 3 | [Início](#fase-3-início) | 🟡 |
| 4 | [Alimentação](#fase-4-alimentação) | 🟡 |
| 5 | [Foto com IA](#fase-5-foto-com-ia) | ⬜ |
| 6 | [Treinos](#fase-6-treinos) | ⬜ |
| 7 | [Água](#fase-7-água) | ⬜ |
| 8 | [Estatísticas e calculadoras](#fase-8-estatísticas-e-calculadoras) | ⬜ |
| 9 | [Gamificação](#fase-9-gamificação) | ⬜ |
| 10 | [Buddies e loja](#fase-10-buddies-e-loja) | ⬜ |
| 11 | [Recursos adicionais](#fase-11-recursos-adicionais) | ⬜ |
| 12 | [Auditoria final e lançamento](#fase-12-auditoria-final-e-lançamento) | ⬜ |

**Como atualizar:** marque o item com `[x]` no mesmo pull request que o entrega. A fase vira 🟡 no primeiro item feito e ✅ quando todos estiverem marcados.

Até 01/01/2027 o projeto usava outra numeração, de 1 a 8. A [correspondência](docs/planejamento.md#8-fases) está no planejamento. As imagens das fases 4 a 10 são do protótipo e podem ser trocadas pelas reais conforme cada fase ficar pronta.

### Fase 1: Fundação

A base técnica: projeto Expo, Design System, banco com RLS, ambientes e verificações automáticas.

- [x] Navegação, tema e componentes do Design System
- [x] Supabase com migrations versionadas e RLS em todas as tabelas
- [x] Isolamento entre usuários testado no banco local
- [x] Verificações automáticas em cada pull request
- [x] App de teste separado do oficial, com perfis de build
- [ ] Migrations aplicadas no Supabase de São Paulo
- [ ] Endereços de retorno e regra de senha configurados no painel
- [ ] Conta Expo ligada ao projeto e primeiro build de teste
- [ ] App aberto em um Android real
- [ ] Serviço de e-mail para pessoas fora da equipe

### Fase 2: Conta, onboarding e perfil

A pessoa cria a conta, conta um pouco sobre si, informa o próprio plano ou recebe metas sugeridas e escolhe seu buddy. As telas abaixo são do app real.

<p align="center">
  <img src="docs/imagens/app-boas-vindas.png" width="150" alt="Tela de boas-vindas">
  <img src="docs/imagens/app-cadastro.png" width="150" alt="Criar conta">
  <img src="docs/imagens/app-metas.png" width="150" alt="Escolha entre o próprio plano e a estimativa">
  <img src="docs/imagens/app-buddy.png" width="150" alt="Escolha do buddy">
  <img src="docs/imagens/app-inicio.png" width="150" alt="Início atual, com as metas">
</p>

- [x] Criar conta, confirmar e-mail, entrar e recuperar a senha
- [x] Onboarding em 5 passos, com metas sugeridas
- [x] Opção "Já tenho um plano" no onboarding
- [x] As 4 metas editáveis: calorias, proteínas, carboidratos e gorduras
- [x] Perfil básico: ver dados, ajustar metas e objetivo, sair da conta
- [x] Idade mínima de 13 anos e aviso com aceite obrigatório para menores de 18
- [x] Dos 13 aos 17 anos, estimativa própria da idade, mínimo por pessoa e confirmação do profissional para outro valor
- [x] Aviso de estimativa e recomendação de nutricionista em todas as idades
- [x] Confirmar a senha no cadastro
- [x] Sexo, altura e peso opcionais para quem usa o próprio plano
- [x] Editar dados, trocar de buddy e trocar a senha
- [x] Preferências e privacidade
- [x] Excluir a conta pelo app
- [ ] Estimativa e mínimo dos 13 aos 17 anos revisados por nutricionista
- [ ] Notificações, junto com os primeiros lembretes
- [ ] Termos de uso e Política de privacidade
- [ ] Cadastro e link do e-mail testados em celular real

### Fase 3: Início

O centro do app. Mostra só o que já tem dados reais e ganha um cartão a cada módulo entregue.

- [x] Saudação, buddy principal e metas
- [ ] Cabeçalho com perfil, nível e mensagem do buddy
- [ ] Resumo do dia, com carregamento, vazio e erro
- [ ] Ações rápidas, conforme cada módulo fica pronto

### Fase 4: Alimentação

A pessoa registra o que comeu e vê quanto falta para as próprias metas.

<p align="center">
  <img src="docs/imagens/prototipo-alimentacao.png" width="170" alt="Refeições do dia">
  <img src="docs/imagens/prototipo-quantidade.png" width="170" alt="Escolha da quantidade">
  <img src="docs/imagens/prototipo-inicio.png" width="170" alt="Início com o consumo do dia">
</p>

- [x] Base TACO importada e conferida
- [ ] Busca com preparo e medidas caseiras
- [ ] Alimento próprio
- [ ] Registrar, editar, trocar e excluir nas 4 refeições, em lanches e em refeições próprias
- [ ] Avisos de quanto falta e de meta ultrapassada
- [ ] Histórico e Início com dados reais
- [ ] Refeições favoritas e repetir refeição

### Fase 5: Foto com IA

A pessoa fotografa o prato, a IA sugere os alimentos e ela confere antes de salvar. Em espera até a escolha da IA.

- [x] Pesquisar opções open source
- [ ] Testar as opções e escolher a IA
- [ ] Identificar os alimentos e estimar os gramas
- [ ] Corrigir com o lápis antes de confirmar
- [ ] Consentimento, limite diário e descarte da foto
- [ ] Medir os acertos com pratos brasileiros

### Fase 6: Treinos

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
- [ ] Recordes pessoais e comparação de cargas

### Fase 7: Água

Um toque registra o copo. O Pipo reage e lembra de beber água, sem pressão.

<p align="center">
  <img src="docs/imagens/prototipo-agua.png" width="170" alt="Registro de água com o Pipo">
</p>

- [ ] Registrar e desfazer
- [ ] Histórico e meta
- [ ] Lembretes que pausam ao bater a meta
- [ ] Reações do Pipo

### Fase 8: Estatísticas e calculadoras

Calculadoras explicadas e gráficos que mostram a tendência, não só o número do dia.

<p align="center">
  <img src="docs/imagens/prototipo-evolucao.png" width="170" alt="Gráficos de evolução">
</p>

- [ ] 7 calculadoras
- [ ] Registro de peso e medidas
- [ ] Gráficos por semana, mês e ano
- [ ] IMC por idade para quem tem de 13 a 17 anos
- [ ] Relatório em PDF e baixar os próprios dados

### Fase 9: Gamificação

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

### Fase 10: Buddies e loja

As moedas compram roupas e acessórios. A amizade com cada buddy cresce com o uso.

<p align="center">
  <img src="docs/imagens/prototipo-buddies.png" width="170" alt="Turma de buddies">
  <img src="docs/imagens/prototipo-loja.png" width="170" alt="Loja de acessórios">
</p>

- [ ] Tela dos buddies, troca do principal e amizade
- [ ] Loja e compra com moedas
- [ ] Guarda-roupa
- [ ] Artes que faltam, como roupas em outras poses

### Fase 11: Recursos adicionais

- [ ] Calendário de hábitos e sequência flexível, sem punir o descanso
- [ ] Planejamento de refeições
- [ ] Central de notificações
- [ ] Uso sem internet, com envio posterior
- [ ] Leitura de código de barras
- [ ] Avaliar o assistente de IA
- [ ] Preparar a integração com Apple Health e Health Connect

### Fase 12: Auditoria final e lançamento

- [ ] Auditoria de segurança, banco, desempenho e código
- [ ] Biometria e revisão de acessibilidade
- [ ] Revisão das fórmulas e metas por um profissional de saúde
- [ ] Regra de autorização do responsável, dos 13 aos 17 anos, confirmada com um advogado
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

## Ambientes e builds

| Ambiente | Banco | App |
| --- | --- | --- |
| Local | Supabase no Docker, ou o projeto do `.env.local` | Expo Go ou `npm run web:local` |
| Teste (`preview`) | O definido no ambiente `preview` do EAS | "FitBuddy Teste", instalado ao lado do oficial |
| Produção (`production`) | O definido no ambiente `production` do EAS | "FitBuddy" |

O app de teste usa os links `fitbuddy-teste://`. Cadastre `EXPO_PUBLIC_SUPABASE_URL` e `EXPO_PUBLIC_SUPABASE_KEY` em cada ambiente do EAS, sempre com a chave publicável. Antes do primeiro build, entre na conta Expo e rode `npx eas-cli init`, que liga o projeto à conta. Como a configuração é dinâmica, o comando pode pedir para copiar o `projectId` para o `app.json`.

```sh
npx eas-cli build --profile preview --platform android   # APK para testar
npx eas-cli build --profile production                   # versão para as lojas
```

Cada pull request roda os tipos, o lint, os testes, o empacotamento e as regras do banco em `.github/workflows/ci.yml`.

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

No protótipo, os dados (João Vitor, calorias, preços em moedas) são exemplos e cada tela guarda só o próprio estado. O reconhecimento de comida por foto entra na fase 5. As calculadoras de saúde precisam da revisão de um profissional antes de um lançamento.
