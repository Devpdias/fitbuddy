# Fase 2B, parte 2: diário e Início. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Registrar, editar, trocar, repetir e excluir alimentos nas 4 refeições, com os totais do dia em todas as telas.

**Architecture:** Funções do banco gravam os itens com cópia dos nutrientes; os totais são sempre somados na leitura. No app, funções puras calculam prévia e progresso, e hooks do TanStack Query invalidam o dia e o histórico juntos.

**Tech Stack:** Expo SDK 58, Expo Router, TypeScript, TanStack Query, zod, Supabase, Jest, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-31-fase-2b-diario-design.md`

**Depende de:** `2026-12-31-fase-2b-1-catalogo.md` na `main`.

## Global Constraints

- Branch `feat/food-diary`, a partir da `main`. Não editar migrations existentes.
- Funções públicas só repassam para `private`, com `search_path = ''` e execução só para `authenticated`.
- Nutriente ausente nunca vira zero. Só a tela arredonda.
- Avisos com texto e ícone. Sem culpa, sem compensação e sem sugerir comida para fechar números.
- Nada de foto, código de barras, favoritos, XP, moedas ou "Em breve".
- Reusar componentes e cores existentes. Alvo de toque mínimo de 44.
- Textos em português; commits em inglês, Conventional Commits, no nome do autor do projeto, sem coautoria.
- Cada tarefa: teste primeiro, ver falhar, implementar, ver passar.

## Review Focus

1. Tocar duas vezes em "Adicionar", ou reenviar após queda da rede, grava um item só (tarefas 1 e 4).
2. App aberto de um dia para o outro, ou celular em outro fuso, registra no dia certo (tarefas 2 e 3).
3. Item sem proteína informada não faz o total parecer completo (tarefas 2 e 3).
4. Mudar a meta hoje não muda a meta mostrada em dias passados (tarefa 1).
5. Alimento próprio excluído continua no histórico e pode ser repetido (tarefa 1).

---

### Task 1: Refeições no banco

**Files:**
- Create: `supabase/migrations/20270102120000_meals.sql`, `supabase/tests/refeicoes.test.sql`
- Modify: `scripts/check-isolation.mjs`, `src/types/database.ts` (gerado)

**Interfaces produzidas:**

```
meals(id uuid, user_id, eaten_on date, type 'breakfast'|'lunch'|'snack'|'dinner', created_at)
  unique (user_id, eaten_on, type), unique (id, user_id)
meal_items(id uuid, meal_id, user_id, food_id, quantity numeric(6,1), name, preparation, base_unit, food_source,
           kcal, protein_g, carbs_g, fat_g, origin 'search'|'custom'|'photo'|'repeat', created_at, updated_at)
  -- nutrientes por 100; chave estrangeira (meal_id, user_id) para meals (id, user_id)
  -- food_id não pode usar on delete restrict: excluir a conta apaga em cascata alimentos e refeições

add_meal_items(p_date date, p_type text, p_items jsonb) returns void   -- [{id, food_id, quantity, origin}]
update_meal_item(p_id uuid, p_quantity numeric, p_food_id uuid default null) returns void
delete_meal_item(p_id uuid) returns void
diary_days(p_from date, p_to date)      -- uma linha por dia do intervalo
recent_foods(p_limit int default 20)    -- mesmo formato de search_foods, com servings por position, label
```

`diary_days` devolve `day, item_count, kcal, protein_g, carbs_g, fat_g, missing_kcal, missing_protein, missing_carbs, missing_fat, goal_kcal, goal_protein_g, goal_carbs_g, goal_fat_g`. `missing_*` conta itens sem aquele dado. A soma ignora nulos e não arredonda.

| Regra | Resultado |
| --- | --- |
| Data depois de hoje, no fuso do perfil, ou há mais de 1 ano | `invalid_date` (22023) |
| Quantidade fora de 1 a 5.000 | `invalid_quantity` (22023) |
| Lista vazia ou com mais de 30 itens | `invalid_items` (22023) |
| Mesmo ID enviado de novo pela mesma pessoa | ignorado, sem erro |
| ID que já é de outra pessoa | `invalid_items`, sem gravar nada |
| Alimento de outra pessoa | `food_not_found` |
| Alimento próprio arquivado | aceito só com `origin = 'repeat'` |
| Um item inválido na lista | nenhum é gravado |
| Mudar só a quantidade | mantém a cópia, mesmo se o catálogo mudou |
| Trocar o alimento | copia tudo de novo e mantém ID e refeição |
| Excluir o último item | apaga a refeição |
| Excluir item que não existe | sem erro |
| Intervalo de `diary_days` com mais de 92 dias | `invalid_date` |
| Dia antes da primeira meta, ou meta sem calorias | `goal_*` nulos |

- [ ] **Step 1:** Escrever `refeicoes.test.sql` com um caso por linha da tabela e para os itens 1, 4 e 5 do Review Focus. Caso de soma: 150 g de um alimento com 100 kcal e 10 g de proteína, mais 50 g de outro com 200 kcal e proteína nula, resulta em 250 kcal, 15 g e `missing_protein = 1`.
- [ ] **Step 2:** Rodar `npm run db:test`. Esperado: falhas.
- [ ] **Step 3:** Escrever a migration. Leitura por RLS com `(select auth.uid()) = user_id`; escrita só pelas funções. Índices em `meals (user_id, eaten_on desc)`, `meal_items (meal_id)`, `meal_items (food_id)` e `meal_items (user_id, created_at desc)`.
- [ ] **Step 4:** Em `check-isolation.mjs`, A registra uma refeição; B não lê, não altera e não exclui; anônimo não acessa.
- [ ] **Step 5:** Rodar `npx supabase db reset`, `npm run db:test`, `npm run db:types`, `npm run db:isolation`. Esperado: passam. Commit `feat: add meals and diary totals`.

### Task 2: Cálculos, service e hooks

**Files:**
- Create: `src/features/nutrition/domain/{nutrients,progress,meals}.ts`, `src/features/nutrition/services/diaryService.ts`, `src/features/nutrition/hooks/useDiary.ts`, `src/lib/useToday.ts`, `src/features/profile/hooks/useSyncTimezone.ts`
- Modify: `src/lib/dates.ts`, `src/lib/errors.ts`, `src/features/profile/services/profileService.ts`, `src/features/profile/hooks/useProfile.ts`, `app/_layout.tsx`
- Test: `src/features/nutrition/domain/{nutrients,progress}.test.ts`, `src/lib/dates.test.ts`, `tests/diary-service.test.ts`, `tests/today.test.tsx`

**Interfaces produzidas:**

```ts
type MealType = 'breakfast' | 'lunch' | 'snack' | 'dinner';
MEALS: { type: MealType; slug: 'cafe-da-manha' | 'almoco' | 'cafe-da-tarde' | 'jantar'; label: string; to: string }[]
  // to: 'ao café da manhã', 'ao almoço', 'ao café da tarde', 'ao jantar'
type MealItem = { id: string; foodId: string; quantity: number; name: string; preparation: string | null;
  baseUnit: 'g' | 'ml'; source: FoodSource; per100: Nutrients };
type Meal = { id: string; date: IsoDate; type: MealType; items: MealItem[] };
type Missing = { kcal: number; proteinG: number; carbsG: number; fatG: number };
type DaySummary = { date: IsoDate; itemCount: number; total: Nutrients; missing: Missing; goals: EnergyGoals | null };

nutrientsFor(per100: Nutrients, quantity: number): Nutrients
sumNutrients(items: MealItem[]): { total: Nutrients; missing: Missing }
goalProgress(consumed: number, goal: number, unit: 'kcal' | 'g'): { ratio: number; status: 'below' | 'reached' | 'over'; text: string }
missingText(missing: Missing, showCalories: boolean): string | null
addDays(date: IsoDate, n: number): IsoDate
useToday(): IsoDate                      // atualiza à meia-noite e quando o app volta à frente
useSyncTimezone(): void                  // só com perfil carregado e fuso diferente do celular
diaryService: { days(from, to): Promise<DaySummary[]>; meals(from, to): Promise<Meal[]>; recentFoods(): Promise<Food[]>;
  add(date, type, items: { id; foodId; quantity; origin }[]); update(id, quantity, foodId?); remove(id) }
useDays(from, to); useDayMeals(date); useRecentMeals(); useRecentFoods()
useAddItems(); useUpdateItem(); useRemoveItem()
useShowCalories(): boolean; useSetShowCalories()
```

`sumNutrients` de uma lista sem nenhum valor conhecido devolve nulo naquele nutriente; lista vazia devolve zero. `useRecentMeals` traz as refeições dos últimos 30 dias, até 20.

Erros novos: `invalid_date` vira "Só dá para registrar até hoje. Confira o dia."; `invalid_quantity`, "Digite uma quantidade entre 1 e 5.000."

- [ ] **Step 1:** Testes do domínio:

```ts
expect(goalProgress(72, 112, 'g')).toEqual({ ratio: 72 / 112, status: 'below', text: 'Faltam 40 g' });
expect(goalProgress(111.6, 112, 'g').text).toBe('Meta alcançada');
expect(goalProgress(2120, 2000, 'kcal')).toEqual({ ratio: 1, status: 'over', text: '120 kcal acima da sua meta' });
expect(goalProgress(111, 112, 'g').text).toBe('Falta 1 g');
expect(goalProgress(0, 0, 'g').status).toBe('reached');
expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
```

- [ ] **Step 2:** Testes dos hooks: à meia-noite `useToday` muda; após `add`, `update` e `remove`, dia, histórico e recentes são buscados de novo; com fuso igual, o perfil não é gravado; com fuso diferente, é gravado uma vez e o dia é buscado de novo; falha ao gravar o fuso não bloqueia o app.
- [ ] **Step 3:** Rodar `npx jest nutrition dates diary-service today`. Esperado: falhas.
- [ ] **Step 4:** Implementar. Todas as chaves do diário começam com `['diary', userId]`, para uma única invalidação.
- [ ] **Step 5:** Rodar os mesmos testes. Esperado: passam. Commit `feat: add diary domain and data hooks`.

### Task 3: Alimentação e refeição

**Files:**
- Create: `app/diario/_layout.tsx`, `app/diario/refeicao.tsx`, `src/features/nutrition/components/{DayStrip,DayTotals,MealCard,MacroBar}.tsx`
- Modify: `app/(tabs)/alimentacao.tsx`, `app/_layout.tsx` (rota `diario` no grupo `home`), `src/ui/ProgressBar.tsx`, `src/ui/Icon.tsx`
- Test: `tests/diary-screens.test.tsx`

**Interfaces produzidas:**
- `ProgressBar` ganha `color?: string` e `over?: boolean` (marca no fim da barra).
- `DayTotals({ day, showCalories })`, `MacroBar({ label, value, goal, color })`, `DayStrip({ today, value, onChange })`, `MealCard({ type, meal, showCalories, onPress })`.
- Rota `/diario/refeicao?data=AAAA-MM-DD&tipo=almoco`. Parâmetro inválido volta para Alimentação.

- [ ] **Step 1:** Testes: a faixa mostra 7 dias terminando em hoje; trocar o dia troca os totais; refeição vazia mostra "Toque para adicionar"; com meta, aparece "Faltam 40 g"; sem meta, só o consumo; item sem proteína mostra "1 item sem informação de proteína"; com "Mostrar calorias" desligado, nenhum texto contém "kcal"; erro mostra "Tentar de novo"; não há foto nem "Em breve". Se o dia virar com hoje selecionado, a seleção passa ao novo dia; um dia passado escolhido continua selecionado.
- [ ] **Step 2:** Testes da refeição: lista itens e total; tocar no item abre a quantidade; excluir pede confirmação ("Tirar Arroz do almoço?") e chama `remove`; falha ao excluir mantém o item e mostra o erro; vazia oferece "Adicionar alimento".
- [ ] **Step 3:** Rodar `npx jest diary-screens`. Esperado: falhas.
- [ ] **Step 4:** Implementar conforme `Alimentacao` e `Almoco`, com as mudanças do desenho.
- [ ] **Step 5:** Rodar os testes. Esperado: passam. Commit `feat: show daily meals and totals`.

### Task 4: Adicionar, quantidade e criar alimento

**Files:**
- Create: `app/diario/{adicionar,quantidade,criar-alimento}.tsx`, `src/features/nutrition/components/{FoodRow,QuantityPicker,SourceNote}.tsx`, `src/features/nutrition/schemas.ts`, `src/features/nutrition/selectionStore.ts`
- Modify: `src/lib/format.ts`, `src/features/nutrition/hooks/useFoods.ts`
- Test: `tests/add-food.test.tsx`, `tests/food-service.test.ts`, `src/features/nutrition/schemas.test.ts`

**Interfaces produzidas:**
- `parseDecimal(text: string): number | null` em `format.ts` ("65,5" vira 65.5; vazio ou inválido, nulo).
- `selectionStore`: `{ food: Food | null; editing: MealItem | null; select(food); edit(item); clear() }`, limpo ao sair da conta. Evita passar o alimento inteiro pela rota.
- `useFoodSearch` passa a dizer quando os resultados são de um texto anterior, também depois de limpar e digitar de novo. A tela não os mostra como se fossem do texto atual.
- `SourceNote({ source })`: "Fonte: TACO, NEPA/UNICAMP", "Fonte: USDA FoodData Central" ou "Criado por você".

- [ ] **Step 1:** Testes de adicionar: sem texto, mostra Recentes e Refeições; com 2 letras, os resultados com o preparo; sem resultado, "Esse eu ainda não conheço" e "Criar alimento" com o texto buscado; erro de rede não aparece como "sem resultado"; enquanto a busca nova carrega, inclusive depois de limpar e digitar outro texto, os resultados do texto anterior vêm marcados como antigos; repetir refeição envia todos os itens com `origin: 'repeat'` e IDs novos.
- [ ] **Step 2:** Testes de quantidade: começa na primeira medida, ou em 100; escolher "1 concha" muda gramas e nutrientes; digitar "65,5" recalcula; vazio desabilita o botão; dois toques seguidos em "Adicionar ao jantar" enviam o mesmo ID uma vez; após falha, tentar de novo usa o mesmo ID; ao editar, o botão é "Salvar", e "Trocar alimento" volta à busca e chama `update` com o novo alimento e o mesmo item.
- [ ] **Step 3:** Testes de criar: nome, porção e energia obrigatórios; macros vazios vão nulos; "Salvar e adicionar" leva à quantidade com a porção informada; alimento próprio nos resultados pode ser editado e excluído, com confirmação.
- [ ] **Step 4:** Rodar `npx jest add-food nutrition/schemas`. Esperado: falhas.
- [ ] **Step 5:** Implementar. ID do item com `randomUUID` do `expo-crypto`, criado uma vez por abertura da tela.
- [ ] **Step 6:** Rodar os testes. Esperado: passam. Commit `feat: add foods to meals`.

### Task 5: Macros, Histórico, Início e preferência

**Files:**
- Create: `app/diario/{macros,historico}.tsx`, `src/features/nutrition/domain/history.ts`
- Modify: `app/(tabs)/inicio.tsx`, `app/perfil/index.tsx`, `src/features/profile/components/GoalsCard.tsx`
- Test: `src/features/nutrition/domain/history.test.ts`, `tests/home.test.tsx`, `tests/diary-history.test.tsx`

**Interfaces produzidas:**
- `averageCalories(days: DaySummary[], today: IsoDate): number | null`: ignora hoje e dias sem itens; sem dias, nulo.
- `GoalsCard` ganha `day?: DaySummary` e `showCalories: boolean`; sem `day`, continua como hoje.

- [ ] **Step 1:** Testes: média de 2.000 e 2.400, mais hoje com 500 e um dia vazio, é 2.200; dia sem registro aparece como "Sem registro", e não 0 kcal; o Histórico não avança além da semana atual e cada dia mostra a meta que valia nele; tocar em um dia abre aquele dia em Alimentação.
- [ ] **Step 2:** Testes do Início: dia vazio diz "Seu dia começa quando você quiser"; com consumo, mostra calorias, macros e as 4 refeições; sem meta de calorias, consumo, água e treinos; tocar em uma refeição abre a rota certa; desligar "Mostrar calorias" no perfil esconde no Início. Percentuais em Macros somam 100, ou não aparecem se faltar dado.
- [ ] **Step 3:** Rodar `npx jest home diary-history nutrition/domain`. Esperado: falhas.
- [ ] **Step 4:** Implementar. No perfil, acrescentar "Mostrar calorias" e a citação "Dados nutricionais: TACO, 4ª edição, NEPA/UNICAMP, e USDA FoodData Central".
- [ ] **Step 5:** Rodar `npm run check`. Esperado: passa. Commit `feat: show daily intake on home and history`.

### Task 6: Verificação final e documentos

**Files:** Modify: `README.md`, `docs/decisoes.md`, `docs/planejamento.md`

- [ ] **Step 1:** Rodar em paralelo `npm run check`, `npm run db:test` e `npm run db:isolation`. Esperado: passam.
- [ ] **Step 2:** Percorrer no navegador, com o Supabase local: (a) adulto registra as 4 refeições, edita, troca, repete e exclui, conferindo os totais em Alimentação, Macros, Histórico e Início; (b) 15 anos sem meta de calorias; (c) alimento próprio sem macros; (d) meta mudada hoje e dia de ontem intacto; (e) calorias escondidas. Comparar as telas com o protótipo.
- [ ] **Step 3:** Marcar os itens da 2B no README, trocar as imagens da fase 2 pelas reais, registrar as decisões e atualizar as seções 10 e 12 do planejamento. Commit `docs: document food diary`.

## Depois da implementação

Antes, conferir no projeto hospedado que `pg_trgm` e `unaccent` não estão instaladas ou estão no esquema `extensions`: em outro esquema, a busca falha.

Aplicar as migrations no Supabase de São Paulo com `npx supabase db push`, depois das pendentes das fases 1 e 2A, só com autorização.
