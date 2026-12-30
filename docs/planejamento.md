# FitBuddy: planejamento técnico

Status: **aprovado em 28/12/2026**. O andamento de cada fase está na [trilha do README](../README.md#trilha-do-projeto).
Data: 28/12/2026.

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
| D11 | Foto da refeição | Só preparar a estrutura | 6 telas "futuro" | Cartão "Em breve" e contrato de dados. Sem telas falsas |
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

O mockup usa piso fixo de 1.500 kcal, que pode ficar acima do gasto de pessoas pequenas e sedentárias. Todas as regras precisam da revisão de um profissional antes do lançamento, como o README já aponta. As fórmulas valem para adultos, por isso quem tem de 13 a 17 anos usa o modo adolescente, sem calorias nem peso. As próximas fases precisam respeitá-lo: diário sem calorias, desafios sem macros e nada de calculadoras ou gráficos de peso.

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

| Fase | Entrega | Pronta quando |
| --- | --- | --- |
| **1. Base, conta e onboarding** | Projeto Expo, tema, componentes, navegação, Auth, onboarding, metas sugeridas, perfil básico | Conta criada, onboarding salvo, sessão mantida ao reabrir e isolamento entre dois usuários testado |
| **2. Alimentação e Início** | Catálogo, busca, alimento próprio, 4 refeições, macros, histórico, Início com dados reais | Registrar, editar e excluir atualiza os totais |
| **3. Água** | Registro, desfazer, histórico, meta, lembretes locais, reações do Pipo | Lembrete chega no horário e pausa ao bater a meta |
| **4. Treinos** | Exercícios, rotinas, séries, descanso, cargas, calendário | Treino interrompido é retomado sem perda |
| **5. Gamificação** | XP, níveis, carteira, medalhas, desafios, trilha | Testes de repetição e concorrência não duplicam prêmios |
| **6. Mascotes e loja** | Buddies, amizade, compra, guarda-roupa | Compras simultâneas nunca deixam saldo negativo |
| **7. Saúde e evolução** | 7 calculadoras, medidas, gráficos de semana, mês e ano | Gráficos conferem com consultas diretas ao banco |
| **8. Lançamento** | Fila offline, código de barras, exportar e excluir conta, biometria, acessibilidade, builds | Fluxos completos em Android e iOS reais |

O Início nasce na fase 2 e ganha água, treino e trilha conforme cada módulo fica pronto. Seções sem módulo ainda não aparecem.

Cada fase termina com verificação de tipos, lint, testes, comparação visual com os mockups e revisão, antes da seguinte.

### 8.1 Fase 1 em detalhe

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

Entram depois: `expo-notifications` (fase 3), `expo-camera` e `expo-local-authentication` (fase 8), `lottie-react-native` (quando houver arquivos).

## 10. Configuração externa

| Item | Situação | Quando |
| --- | --- | --- |
| Pasta do projeto | Feito: `C:\dev\fitbuddy` | Fase 1 |
| Projeto Supabase | Feito: `fitbuddy`, São Paulo, com as migrations da fase 1 | Fase 1 |
| Endereços de retorno do Auth | Falta cadastrar `fitbuddy://**` e `exp://**` no painel | Fase 1 |
| Regra de senha no Auth | Falta exigir 8 caracteres, letras e números no painel | Fase 1 |
| Docker Desktop | Instalado. Necessário para o Supabase local e os testes de banco | Fase 1 |
| Aparelho de teste | Não encontrei o Android SDK. Usar um celular ou instalar o Android Studio | Fase 1 |
| Serviço de e-mail (SMTP) | O envio padrão do Supabase é limitado e não serve para produção | Antes do lançamento |
| Termos e Política de Privacidade | Textos não existem | Antes do lançamento |
| Conta Expo (EAS) e Apple Developer | iOS não compila no Windows. O EAS compila na nuvem | Primeiro teste em iOS |
| Base de alimentos | Sugestão: TACO para alimentos e Open Food Facts para marcas. Confirmar licenças de uso | Fase 2 |
| Artes | `sad`, cenários e roupas em outras poses e mascotes | Fase 6 |

## 11. Decisões aprovadas

1. Arquitetura, modelo de dados e fases descritos aqui.
2. D1: usar os 5 objetivos dos mockups.
3. D2: dia de descanso conta na trilha.
4. Cadastro a partir de 13 anos, com modo adolescente até os 17 (decisão revista em 30/12/2026; antes, 18 anos).
5. Mover o projeto para fora do OneDrive, por exemplo `C:\dev\fitbuddy`.
6. Criar o projeto Supabase na região de São Paulo.

O que foi decidido durante a implementação está em [decisoes.md](decisoes.md).
