# FitBuddy: planejamento técnico

Status: **aprovado em 28/12/2026**. O andamento de cada fase está na [trilha do README](../README.md#trilha-do-projeto).
Data: 28/12/2026.

Desde 02/01/2027 as fases seguem a numeração do prompt mestre, de 0 a 12. Os números de fase citados nas outras seções deste documento são os antigos; a seção 8 traz a correspondência.

## 1. O que existe hoje

- Protótipo HTML navegável em `design/`, com cerca de 100 telas em 8 áreas, e um Design System (cores, tipografia, espaços, raios, componentes, mascotes, medalhas e movimento).
- Assets reais: Miau em 14 PNGs; Nino, Pipo e Balu em 8 SVGs cada; 10 medalhas e 4 versões bloqueadas; comidas e itens da loja em SVG.
- Não há código React Native, banco de dados nem repositório git. A conta Supabase conectada não tem projetos.

O protótipo é a referência de layout e também de regra de negócio: recompensas, fórmulas, limites e textos saem dele.

### 1.1 Diferenças entre o prompt e os mockups

| # | Tema | Prompt | Mockups | Proposta |
| --- | --- | --- | --- | --- |
| D1 | Objetivos | 3 | 5 (mais "Criar hábitos melhores" e "Cuidar da saúde") | Usar os 5. Os dois extras calculam como manutenção |
| D2 | Dia completo | Evitar excesso de exercício | A trilha diária exige treino, logo só fecha quem treina todo dia | Em dia sem treino programado, o quinto passo vira "Descanso" e já conta |
| D3 | Estado `sad` | Pedido | Não há arte. Existe "surpreso", que não está no prompt | Manter `sad` no tipo, exibindo "pensando" até a arte chegar. Incluir `surprised` |
| D4 | Lottie | Quando apropriado | Não há arquivos Lottie. O DS descreve saltos, giros e confete | Reanimated sobre as imagens. Instalar Lottie só quando houver arquivos |
| D5 | Roupas e acessórios | Personalização dos mascotes | Só o Miau tem roupa trocada, e só na pose calma. O encaixe dos acessórios também só foi definido nessa pose | Loja e guarda-roupa usam a pose calma do Miau. Outras poses e personagens dependem de novas artes |
| D6 | Cenários | Pedido | Sem tela nem arte | A tabela aceita o tipo `scenery`. A aba aparece quando houver arte |
| D7 | Desafios especiais | Pedido | Abas só de diários e semanais, mais um cartão de destaque "Desafio da consistência" | O especial ocupa o cartão de destaque |
| D8 | Preferências alimentares | No onboarding | Sem tela | Acrescentar ao passo 4, com os componentes existentes e opcional |
| D9 | Login Google e Apple | Não pedido | Botões no login | Omitir os botões até as credenciais existirem. Botão sem função seria simulação |
| D10 | Modo sem conexão | Não pedido | A tela promete guardar registros e enviar depois | IDs gerados no aparelho e escritas idempotentes desde a fase 2. Fila offline na fase 8 |
| D11 | Foto da refeição | Só preparar a estrutura | 6 telas "futuro" | Revisto em 30/12/2026: funcionalidade real na fase 2C, em espera até a escolha da IA |
| D12 | Nível de atividade | Nível e frequência separados | 3 níveis no onboarding, 5 na calculadora | Guardar os 5. Os 3 do onboarding equivalem a 1,2, 1,55 e 1,725 |

Também aparecem só nos mockups: código de barras, biometria, baixar meus dados, excluir conta, amizade com buddies e central de notificações. Estão distribuídos nas fases. "Apps de saúde", "Perfil visível para amigos" e receitas ficam fora da versão 1.

## 2. Arquitetura proposta

```
Tela (Expo Router)  ->  hook da feature (TanStack Query)  ->  service  ->  Supabase
      |                          |
 componentes de UI          domain (funções puras: cálculos e regras)
```

- **Telas** só compõem componentes e hooks.
- **Hooks** controlam cache, invalidação, carregamento e atualização otimista.
- **Services** são o único lugar que importa o cliente Supabase. Validam as respostas e convertem erros em `AppError`.
- **Domain** não depende de React nem de Supabase, por isso é testável isoladamente.
- **Zustand** guarda só estado do aparelho: rascunho do onboarding, treino em andamento, preferências de movimento e fila de comemorações. Dado do servidor nunca é copiado para lá.
- **Regras com valor** (XP, moedas, medalhas, compras) vivem em funções PostgreSQL. O app recebe o resultado e o anima.

Funções SQL são preferíveis a Edge Functions para recompensas porque o registro e o prêmio ficam na mesma transação. Edge Functions ficam para o que exige privilégio ou serviço externo: excluir conta, exportar dados e, no futuro, analisar fotos.

## 3. Estrutura de pastas

```
fitbuddy/
  app/                        rotas (arquivos finos)
    (auth)/                   abertura, apresentação, cadastro, login, recuperar senha
    (onboarding)/             5 passos
    (tabs)/                   index, alimentacao, treinos, conquistas
    perfil/  agua/  saude/  evolucao/  loja/  buddies/
  src/
    features/
      auth/ profile/ nutrition/ workouts/ hydration/
      health/ stats/ gamification/ mascots/ challenges/
        components/ hooks/ services/ domain/ schemas.ts types.ts
    ui/                       Button, Field, Card, ProgressBar, Ring, Sheet, Stepper...
    theme/                    tokens extraídos do DS-Fundamentos
    lib/                      supabase, queryClient, erros, datas, armazenamento seguro
    types/database.ts         gerado pelo Supabase
  assets/                     imagens usadas pelo app
  supabase/
    migrations/  functions/  tests/  seed.sql
  docs/                       planejamento, fórmulas, decisões
  design/                     protótipo, inalterado
```

## 4. Banco de dados

### 4.1 Tabelas

As tabelas de alimentação foram detalhadas na seção 12.3.

Em **negrito**, as que acrescentei à lista do prompt e o motivo.

| Área | Tabela | Conteúdo principal |
| --- | --- | --- |
| Usuário | `profiles` | nome, nascimento, sexo biológico, altura, atividade, objetivo, fuso horário, `onboarded_at` |
| | `user_goals` | kcal, proteína, carbo, gordura, treinos/semana, `valid_from`, origem (sugerida ou manual) |
| | **`user_preferences`** | mostrar calorias, sons, menos animações, preferências alimentares, lembretes |
| | **`user_consents`** | versão dos termos e data do aceite (LGPD) |
| Alimentação | `foods` | nutrientes por 100 g ou ml, categoria, código de barras, fonte, `owner_id` nulo = catálogo |
| | **`food_servings`** | "1 filé médio = 150 g". Necessária para a quantidade em unidades |
| | `meals` | data, tipo (4 valores), único por usuário + data + tipo |
| | `meal_items` | alimento, quantidade e cópia dos nutrientes no momento do registro |
| Treinos | `exercises` | grupo muscular, equipamento, instruções, `owner_id` nulo = catálogo |
| | `workouts` | rotina do usuário e dias da semana |
| | `workout_exercises` | ordem, séries, repetições ou segundos, carga, descanso |
| | `workout_logs` | início, fim, duração, sensação, estado |
| | **`workout_set_logs`** | cada série feita, com repetições e carga. Sem ela não há evolução de cargas |
| Água | `water_logs` | ml e horário |
| | `water_goals` | meta em ml e `valid_from` |
| Saúde | `body_measurements` | peso, cintura, quadril, peito, braço, coxa, data |
| | `health_metrics` | IMC, TMB, gasto e versão da fórmula |
| Gamificação | `user_xp` | XP total e nível |
| | **`xp_events`** | histórico de XP e chave de idempotência |
| | **`levels`**, **`reward_rules`** | nomes, XP e valores dos prêmios, ajustáveis sem publicar o app |
| | **`wallets`** | saldo, com `CHECK (balance >= 0)` |
| | `coins_transactions` | valor, motivo, referência. Só inserção |
| | `achievements`, `user_achievements` | critério, raridade, prêmio; progresso e data |
| Mascotes | `mascots`, `user_mascots` | catálogo; amizade e principal |
| | `mascot_items`, `user_mascot_items` | preço, nível exigido, posição; posse e uso |
| Desafios | `challenges`, `user_challenges` | tipo, critério, prêmio; período, progresso e conclusão |

### 4.2 Relacionamentos

```mermaid
erDiagram
  auth_users ||--|| profiles : possui
  profiles ||--o{ user_goals : define
  profiles ||--o{ water_goals : define
  profiles ||--o{ meals : registra
  meals ||--o{ meal_items : contem
  foods ||--o{ meal_items : referencia
  foods ||--o{ food_servings : tem
  profiles ||--o{ workouts : cria
  workouts ||--o{ workout_exercises : contem
  exercises ||--o{ workout_exercises : usa
  workouts ||--o{ workout_logs : gera
  workout_logs ||--o{ workout_set_logs : contem
  exercises ||--o{ workout_set_logs : usa
  profiles ||--o{ water_logs : registra
  profiles ||--o{ body_measurements : registra
  profiles ||--o{ health_metrics : calcula
  profiles ||--|| user_xp : acumula
  profiles ||--o{ xp_events : recebe
  profiles ||--|| wallets : possui
  wallets ||--o{ coins_transactions : movimenta
  achievements ||--o{ user_achievements : desbloqueia
  profiles ||--o{ user_achievements : conquista
  mascots ||--o{ user_mascots : libera
  profiles ||--o{ user_mascots : tem
  mascot_items ||--o{ user_mascot_items : compra
  profiles ||--o{ user_mascot_items : veste
  challenges ||--o{ user_challenges : gera
  profiles ||--o{ user_challenges : participa
```

### 4.3 Convenções

- Chaves primárias `uuid`. Nos registros do usuário, o ID nasce no aparelho, o que torna o reenvio seguro.
- `created_at` e `updated_at` em `timestamptz`, com trigger de atualização.
- Índices por `(user_id, data desc)` nos registros, em toda chave estrangeira, e trigramas no nome de `foods`.
- O dia do usuário é calculado com `profiles.timezone`, no servidor, e não em UTC.
- Metas têm `valid_from`: mudar a meta hoje não reescreve o resultado do mês passado.
- **Exclusão:** apagar o usuário remove em cascata seus dados. Alimento ou exercício já usado é arquivado, e o histórico permanece.

## 5. Autenticação

- Supabase Auth com e-mail e senha: mínimo de 8 caracteres com um número, como no mockup.
- O fluxo de recuperação usa PKCE e o link `fitbuddy://nova-senha`. O mockup não tem a tela de digitar a nova senha; ela será montada com os componentes existentes.
- A sessão fica cifrada no aparelho, com a chave no SecureStore. O SecureStore não é indicado para guardar a sessão inteira por causa do tamanho.
- Um trigger em `auth.users` cria perfil, carteira, XP e mascotes iniciais.
- Guardas de rota com três estados: sem sessão, sessão sem onboarding e completo.
- Sair da conta limpa o cache, os stores e os lembretes agendados.
- E-mail inexistente e senha errada mostram a mesma mensagem, para não revelar quem tem conta.

## 6. Segurança

- RLS ligada em todas as tabelas. Dados privados só com `(select auth.uid()) = user_id`; tabelas filhas verificam o dono do pai. Catálogos são somente leitura.
- XP, carteira, transações, medalhas e posse de itens não têm permissão de escrita para o app, apenas leitura.
- Registros que geram prêmio entram por funções como `log_meal`, `log_water`, `finish_workout` e `purchase_item`. **O app nunca envia valor de XP, moeda ou preço.**
- Cada prêmio tem chave única, por exemplo `meal:2026-12-28:lunch`. Apagar e registrar de novo, ou reenviar offline, não paga duas vezes.
- A compra bloqueia a linha da carteira, confere preço, nível, posse e saldo, e grava tudo em uma transação.
- Funções privilegiadas ficam em esquema privado, com `search_path` vazio e execução revogada de `public` e `anon`.
- O app leva apenas a URL e a chave publicável. A `service_role` existe só nas Edge Functions, que validam o JWT.
- Dados de saúde são sensíveis pela LGPD: consentimento registrado, exportação, exclusão da conta e nenhum dado pessoal nos logs.

**Limite conhecido:** o servidor impede inventar moedas, mas não prova que alguém bebeu a água que registrou. Os tetos diários limitam esse abuso.

## 7. Regras de negócio propostas

### 7.1 Fórmulas

| Cálculo | Regra | Origem |
| --- | --- | --- |
| IMC | peso / altura² | mockup |
| TMB | 10 × kg + 6,25 × cm − 5 × idade, +5 (masculino) ou −161 (feminino) | mockup (Mifflin-St Jeor) |
| Gasto diário | TMB × 1,2 / 1,375 / 1,55 / 1,725 / 1,9 | mockup |
| Proteína | 1,8 (perder), 1,6 (manter), 2,0 (ganhar) g/kg | mockup |
| Gordura | 1 g/kg | mockup |
| Carboidrato | calorias restantes / 4 | mockup |
| Meta calórica | gasto −300 (perder), 0 (manter), +250 (ganhar) | **proposta** |
| Água | 30 ml/kg, arredondado a 250 ml | **proposta**: dá os 2 L do mockup para 70 kg |
| Piso calórico | o maior entre 1.200 kcal e a TMB | **proposta** |

O mockup usa piso fixo de 1.500 kcal, que pode ficar acima do gasto de pessoas pequenas e sedentárias. Todas as regras precisam da revisão de um profissional antes do lançamento, como o README já aponta. As fórmulas valem para adultos, por isso não são aplicadas dos 13 aos 17 anos. Os cuidados dessa faixa estão na seção 12.7.

### 7.2 Recompensas

| Ação | XP | Moedas | Limite |
| --- | --- | --- | --- |
| Refeição registrada | 15 | 5 | 1 por tipo por dia |
| Treino concluído | 120 | 40 | 1 por dia |
| Meta de água | 20 | 0 | 1 por dia |
| Dia completo | 50 | 20 | 1 por dia |

Os valores vêm dos mockups; os limites são propostos. Para os níveis, proponho `200 + 100 × (nível − 1)` XP para avançar, que resulta nos 800 XP do nível 7 mostrados nas telas.

A medalha de trinta dias conta dias acumulados: pular um dia pausa a contagem, como diz o mockup. Já o Desafio da consistência pede 7 dias seguidos.

## 8. Fases

| Fase | Entrega | Numeração antiga | Pronta quando |
| --- | --- | --- | --- |
| **0. Auditoria** | Diagnóstico e planejamento | Não havia | Entregue em 01/01/2027 |
| **1. Fundação** | Projeto Expo, tema, componentes, navegação, RLS, ambientes, verificações automáticas | 1 | Um pull request só passa com tudo verde e o app abre em um Android real |
| **2. Conta e perfil** | Cadastro, onboarding, metas, perfil, preferências, privacidade, excluir conta | 1, 2A e parte da 8 | Contas de 15 e de 30 anos fazem o ciclo completo, da criação à exclusão |
| **3. Início** | Estrutura da tela com dados reais | 2 | Nenhum número da tela é fictício |
| **4. Alimentação** | Base TACO, busca, refeições, favoritos, histórico, metas | 2B | Registrar, editar e excluir atualiza os totais em todas as telas |
| **5. Foto com IA** | Câmera, análise, revisão e confirmação | 2C | Foto real vira refeição confirmada, e as falhas levam ao registro manual |
| **6. Treinos** | Exercícios, rotinas, séries, descanso, cargas, calendário, recordes | 4 | Treino interrompido é retomado sem perda |
| **7. Água** | Registro, desfazer, histórico, meta, lembretes locais, reações do Pipo | 3 | Lembrete chega no horário e pausa ao bater a meta |
| **8. Estatísticas** | Calculadoras, medidas, gráficos, relatórios | 7 | Gráficos conferem com consultas diretas ao banco |
| **9. Gamificação** | XP, níveis, carteira, medalhas, desafios, trilha | 5 | Testes de repetição e concorrência não duplicam prêmios |
| **10. Buddies e loja** | Amizade, compra, guarda-roupa | 6 | Compras simultâneas nunca deixam saldo negativo |
| **11. Adicionais** | Hábitos, planejamento de refeições, notificações, fila offline, código de barras, assistente | Parte da 8 | Cada recurso funciona de ponta a ponta |
| **12. Auditoria final** | Segurança, desempenho, acessibilidade, lojas | 8 | Fluxos completos em Android e iOS reais |

O Início cresce junto com os módulos. Seções sem módulo ainda não aparecem.

Cada fase termina com verificação de tipos, lint, testes, comparação visual com os mockups e revisão, antes da seguinte.

### 8.1 Fase 1 antiga em detalhe

1. Criar o projeto, iniciar o git e configurar TypeScript estrito, lint e testes.
2. Extrair os tokens, carregar Fredoka e Nunito e criar os componentes de base.
3. Migrations: `profiles`, `user_preferences`, `user_consents`, `user_goals`, `water_goals`, `body_measurements`, `mascots`, `user_mascots`, com RLS e trigger de criação.
4. Abertura, apresentação, cadastro, login, recuperação e nova senha.
5. Onboarding em 5 passos, salvo por uma única função transacional.
6. Funções de cálculo com testes, usadas nas metas sugeridas.
7. As 4 abas, perfil básico e saída da conta.

### 8.2 Testes

- **Unitários (Jest):** cálculos, datas, validações e conversões.
- **Componentes (React Native Testing Library):** formulários, erros e estados de carregamento.
- **Banco (pgTAP):** RLS com dois usuários, prêmios, idempotência e compras.
- **Integração:** services contra o Supabase local.

## 9. Dependências

Versões consultadas no npm em 28/12/2026. As nativas seguem o conjunto do Expo SDK 58, instalado com `npx expo install`.

| Pacote | Versão | Uso |
| --- | --- | --- |
| expo | 58.1.5 | base |
| react-native / react | 0.88.2 / 19.3.0 | base |
| typescript | 6.0.3 | linguagem |
| expo-router | 58.1.2 | navegação |
| react-native-reanimated / worklets | 4.7.1 / 0.13.3 | animação (há 4.9.0 no npm, mas o SDK fixa 4.7.1) |
| react-native-svg | 15.16.0 | ícones, anéis e gráficos, sem biblioteca de gráficos |
| expo-image | 58.0.19 | mascotes e ilustrações |
| @supabase/supabase-js | 2.121.0 | backend |
| @tanstack/react-query | 5.109.0 | dados e cache |
| zustand | 5.1.1 | estado local |
| react-hook-form / @hookform/resolvers / zod | 7.94.0 / 7.0.37 / 4.6.7 | formulários |
| expo-secure-store / async-storage | 58.0.4 / 2.2.0 | sessão |
| expo-font, expo-haptics, expo-linking | SDK 58 | fontes, vibração, links |
| jest-expo, @testing-library/react-native | 58.0.18 / a definir | testes |
| supabase (CLI) | 3.8.0 | migrations e ambiente local |

Entram depois: `expo-notifications` (fase 3), `expo-camera` (fase 2C), `expo-local-authentication` (fase 8), `lottie-react-native` (quando houver arquivos).

## 10. Configuração externa

| Item | Situação | Quando |
| --- | --- | --- |
| Pasta do projeto | Feito: `C:\dev\fitbuddy` | Fase 1 |
| Projeto Supabase | Feito: `fitbuddy`, São Paulo, com as migrations da fase 1 | Fase 1 |
| Endereços de retorno do Auth | Falta cadastrar `fitbuddy://**`, `fitbuddy-teste://**` e `exp://**` no painel | Fase 1 |
| Regra de senha no Auth | Falta exigir 8 caracteres, letras e números no painel | Fase 1 |
| Docker Desktop | Instalado. Necessário para o Supabase local e os testes de banco | Fase 1 |
| Aparelho de teste | Não encontrei o Android SDK. Usar um celular ou instalar o Android Studio | Fase 1 |
| Serviço de e-mail (SMTP) | O envio padrão do Supabase é limitado e não serve para produção | Antes do lançamento |
| Termos e Política de Privacidade | Textos não existem | Antes do lançamento |
| Conta Expo (EAS) e Apple Developer | iOS não compila no Windows. O EAS compila na nuvem | Primeiro teste em iOS |
| Base de alimentos | TACO, 4ª edição, com complemento do USDA e medidas do IBGE. Fontes conferidas no [desenho da 2B](superpowers/specs/2026-12-31-fase-2b-diario-design.md) | Fase 2B |
| IA para fotos | Em espera. Opções open source na seção 12.10 | Fase 2C |
| Artes | `sad`, cenários e roupas em outras poses e mascotes | Fase 6 |

## 11. Decisões aprovadas

1. Arquitetura, modelo de dados e fases descritos aqui.
2. D1: usar os 5 objetivos dos mockups.
3. D2: dia de descanso conta na trilha.
4. Cadastro a partir de 13 anos, com a experiência completa e os cuidados da seção 12.7 (decisão revista em 30/12/2026).
5. Mover o projeto para fora do OneDrive, por exemplo `C:\dev\fitbuddy`.
6. Criar o projeto Supabase na região de São Paulo.

O que foi decidido durante a implementação está em [decisoes.md](decisoes.md).

## 12. Alimentação, IA e faixas etárias (revisão de 30/12/2026)

Esta seção vale sobre as anteriores quando houver diferença. A referência visual oficial é o protótipo do Claude Design, em `design/`.

### 12.1 Princípios

- O FitBuddy acompanha um plano que já é da pessoa ou do profissional dela. Não prescreve dieta.
- A IA sugere e a pessoa confirma. Nada vindo de foto entra no diário sem confirmação.
- Calorias e macros sempre vêm do banco de alimentos, nunca da IA.
- As metas são referências. O app não pede para comer além da fome, nem para compensar um excesso.
- Dos 13 aos 17 anos a experiência é completa. Sempre que possível, a proteção vale para todas as idades.

### 12.2 O que muda no que já existe

| Hoje | Passa a ser | Onde mexer |
| --- | --- | --- |
| Modo adolescente sem calorias, macros, peso e medidas | Mesmas funcionalidades dos adultos, com os cuidados de 12.7 | Nova migration sobre `teen_mode`, onboarding, metas, perfil, Início e testes |
| Energia e proteína editáveis; carboidrato e gordura calculados | As 4 metas editáveis uma a uma | `GoalsEditor` e regras de metas |
| Meta só `suggested` ou `manual` | Acrescenta `plan`, para o plano de um profissional | `user_goals.source` |
| Onboarding sempre sugere metas | Escolha entre "Já tenho um plano" e "Quero uma estimativa" | Passo 4 do onboarding |
| Consentimento só de termos e privacidade | Acrescenta o aviso para menores na 2A e o envio de fotos na 2C | `user_consents` |
| Foto da refeição como "Em breve" | Sai da tela até a escolha da IA; depois, fase 2C | Edge Function e 6 telas do protótipo |

A migration `teen_mode` já está na `main` e não será editada. A nova migration a corrige.

### 12.3 Banco de dados

| Tabela | Conteúdo |
| --- | --- |
| `foods` | Nome, preparo, categoria, unidade base (g ou ml), kcal e macros por 100, fonte e código na fonte, `owner_id` (nulo = catálogo), `archived_at` |
| `food_aliases` | Outros nomes, como "aipim" e "macaxeira", para a busca e para a IA |
| `food_servings` | Medidas caseiras, como "1 concha = 100 g" |
| `meals` | Data e tipo. Uma por usuário, dia e tipo |
| `meal_items` | Alimento, quantidade, cópia do nome e dos nutrientes por 100, origem (`search`, `custom`, `photo`, `repeat`) |
| `photo_analyses` | Situação, sugestões da IA, itens confirmados e uso do serviço. Sem a imagem |

- Os totais do dia são somados a partir dos itens, e não guardados. Assim, editar ou excluir nunca deixa o total errado.
- Mudar a quantidade recalcula com a cópia guardada no item. Trocar o alimento gera uma nova cópia.
- Corrigir o catálogo não muda refeições antigas.
- As escritas passam por funções do banco. O app envia alimento e quantidade; o servidor calcula os nutrientes.
- Os IDs nascem no aparelho: reenviar não duplica.
- Dado nutricional ausente fica vazio e a tela avisa. Nunca vira zero.

### 12.4 Base TACO

1. Obter a planilha oficial da 4ª edição e registrar a origem.
2. Um script de importação valida e gera a migration, com conferência automática de valores contra a planilha.
3. O preparo (cru, cozido, grelhado, frito) fica em campo próprio e aparece na busca.
4. As medidas caseiras não vêm da TACO. Serão cadastradas à parte, com a fonte registrada.
5. A tela "Sobre" cita a TACO e o NEPA/UNICAMP.

A TACO permite a reprodução com citação da fonte, por isso a citação é obrigatória.

### 12.5 Foto da refeição

```
App: foto -> reduz e remove a localização -> Edge Function analyze-meal
  valida sessão, consentimento e limite diário
  -> IA recebe a foto e a lista de alimentos do catálogo
  -> servidor valida a resposta e calcula os nutrientes pelo banco
App: resultado -> correções -> "Confirmar refeição" -> grava tudo em uma transação
```

**Como ligar a IA à TACO**

| Caminho | Vantagem | Desvantagem |
| --- | --- | --- |
| **A. A IA escolhe dentro da nossa lista (proposto)** | Considera o preparo ao escolher; o servidor recusa item inexistente | Cada pedido leva a lista junto |
| B. A IA escreve o nome e o banco procura | Pedido menor | "Frango" pode cair em cru, frito ou grelhado |
| C. A IA calcula os nutrientes | Mais simples | Valores sem fonte. Descartado |

**Regras**

- Para cada item, a IA devolve alimento, preparo, gramas, alternativas e se há dúvida.
- Preparo incerto ou mais de um alimento provável aparece como "Confira", com as alternativas.
- Sem correspondência, o item fica sem nutrientes até a pessoa escolher ou cadastrar um alimento. O app não aproxima em silêncio.
- O lápis abre a edição: trocar o alimento, corrigir os gramas, ajustar os nutrientes ou remover. Tudo recalcula na hora.
- Ajustar os nutrientes cria um alimento pessoal. O catálogo não muda.
- Os gramas são sempre mostrados como estimativa. Em um [estudo com três modelos](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12513282/), o erro médio de peso ficou em torno de 36% nos dois melhores.
- Óleo, açúcar e molhos podem não aparecer na foto. A tela lembra de adicioná-los.
- A foto não é guardada pelo FitBuddy. As regras de retenção do provedor precisam constar na Política de privacidade.
- Falha, foto sem comida ou limite atingido levam ao registro manual, sem perder nada.
- O provedor fica atrás de uma interface, para poder ser trocado. A chave existe só na Edge Function.
- Antes de lançar, medir acertos com um conjunto de fotos de pratos brasileiros pesados.

### 12.6 Metas e avisos

| Situação | O que aparece |
| --- | --- |
| Abaixo | Barra parcial e "Faltam 40 g" |
| Na meta | Barra cheia e "Meta alcançada" |
| Acima | Barra cheia com marca de excesso e "120 kcal acima da sua meta" |

- O aviso usa texto e ícone, não só cor, e não usa bronca nem sugere compensar.
- Perto do fim do dia, o Nino não sugere comida para fechar números. O texto do protótipo "Um filé pequeno de frango ou dois ovos e meio resolvem" será trocado.
- Se as calorias dos macros não baterem com a meta de calorias, o app avisa e deixa salvar.
- Mudar a meta vale a partir do dia e não altera o histórico.
- "Mostrar calorias" pode ser desligado nas preferências, em qualquer idade.

### 12.7 Dos 13 aos 17 anos

Diário, foto, calorias, macros, treinos, peso, gráficos, buddies, desafios, medalhas e loja ficam disponíveis.

| Cuidado | Motivo |
| --- | --- |
| Metas do próprio plano ou estimativa com a equação oficial da idade, desde 02/01/2027 ([fórmulas](formulas.md)). Falta a revisão de um profissional | As fórmulas de adultos não servem para essa idade |
| O app não sugere déficit de calorias nem emagrecimento | Nessa fase, restringir sem acompanhamento traz risco |
| IMC por idade e sexo, não pelas faixas de adulto | A interpretação muda durante o crescimento |
| Sem publicidade, perfil público ou venda de dados | Proteção de dados |
| Aviso no cadastro, com aceite obrigatório de que o responsável está de acordo | Decisão do time. A exigência legal exata será confirmada com advogado (LGPD e Lei 15.211/2025) |

Provedores de IA têm regras próprias para produtos usados por menores, como avisar que é uma IA e declarar o cumprimento das leis de proteção. Elas entram na escolha do provedor.

### 12.8 Entregas da fase 2

| Parte | Entrega | Pronta quando |
| --- | --- | --- |
| **2A. Ajustar a base** | Experiência completa dos 13 aos 17, 4 metas editáveis, "Já tenho um plano" | Contas de 15 e de 30 anos salvam o próprio plano; contas existentes continuam funcionando |
| **2B. Diário** | TACO, busca, alimento próprio, 4 refeições, avisos de meta, histórico e Início | Registrar, editar, trocar e excluir atualiza os totais em todas as telas |
| **2C. Foto com IA (em espera)** | Edge Function, câmera, resultado, edição e confirmação | Foto real vira refeição confirmada; falhas e correções testadas |

A ordem importa: a foto depende do catálogo e do registro manual, que também é o caminho quando a IA falha.

### 12.9 Decidido em 30/12/2026

- **Menores de 18:** experiência completa, sem o app sugerir emagrecimento ou déficit de calorias.
- **Foto com IA:** em espera. O app não mostra câmera, botão nem "Em breve" até a escolha.
- **TACO:** será usada, com a fonte citada no app.
- **Aviso para menores:** no cadastro, com aceite obrigatório. Sem aceitar, a conta não é criada.
- **Nino:** continua "Nutricionista". É só o personagem e não prescreve dieta.

### 12.10 Pesquisa: reconhecimento de comida open source

"Open source" aqui significa código ou modelo sem custo de licença. **O processamento ainda custa**: é preciso um servidor com placa de vídeo, um serviço que hospede o modelo ou rodar no celular. As Edge Functions do Supabase não rodam esses modelos.

| Opção | O que é | Licença | Avaliação |
| --- | --- | --- | --- |
| [Qwen2.5-VL 7B e Qwen3.5 9B](https://www.mdpi.com/2072-6643/18/21/3582) | Modelos abertos de imagem. Foram os melhores entre 26 configurações abertas em um estudo de 2026: F1 de 0,68 para identificar e erro médio de cerca de 70 g por porção | Conferir por modelo | **Melhor candidato para testar** |
| [FoodMini-2B](https://github.com/AKMessi/foodmini-2b) | Modelo pequeno, próprio para comida, com a proposta de rodar no aparelho | Apache 2.0, segundo o projeto | Promissor. Resultados medidos só pelos autores |
| [Oja](https://github.com/sarworld/Oja) | App de calorias que aceita modelo local ou contratado | MIT | Referência de código |
| [OpenCalorieTracker](https://github.com/mastekator/OpenCalorieTracker) | App parecido, com provedor de IA trocável | AGPL-3.0 | Não copiar código: a licença pode obrigar a abrir o nosso |
| [Brazilian food images](https://data.mendeley.com/datasets/7n36jtcpv3) e [MyFood](https://arxiv.org/abs/2012.03087) | Fotos de comida brasileira: 20 e 9 classes | Conferir antes de usar | Úteis para medir acertos |

Nenhuma opção encontrada já usa a TACO ou resolve bem os gramas. A arquitetura de 12.5 serve para qualquer uma delas: a IA só identifica e estima, e a pessoa confirma.

**Próximo passo quando a decisão for retomada:** testar o Qwen, o FoodMini e um serviço pago com as mesmas 50 fotos de pratos brasileiros pesados, comparando acerto, tempo e custo.

### 12.11 Em aberto

1. Escolha da IA da fase 2C.
2. Validade do aceite do próprio menor e forma de autorização do responsável, com um advogado, antes do lançamento.
3. Revisão das metas e avisos por um nutricionista.
