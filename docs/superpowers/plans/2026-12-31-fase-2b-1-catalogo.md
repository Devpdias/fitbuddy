# Fase 2B, parte 1: catálogo de alimentos. Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ter no banco os alimentos da TACO, com busca, medidas caseiras e alimentos próprios.

**Architecture:** Uma migration cria as tabelas e funções. Um script lê a planilha oficial e gera uma segunda migration só com dados. O app acessa tudo por um service com validação zod.

**Tech Stack:** Supabase (PostgreSQL 17, pgTAP, `pg_trgm`, `unaccent`), Node, TypeScript, zod, Jest.

**Spec:** `docs/superpowers/specs/2026-12-31-fase-2b-diario-design.md`

## Global Constraints

- Branch `feat/food-catalog`, a partir da `main`. Não editar migrations existentes.
- Funções públicas só repassam para `private`, com `search_path = ''` e execução só para `authenticated`.
- Nutriente ausente é nulo. Nunca zero.
- Sem dependências novas no app. A leitura do XLSX é só do script.
- Textos em português; commits em inglês, Conventional Commits, no nome do autor do projeto, sem coautoria.
- Cada tarefa: teste primeiro, ver falhar, implementar, ver passar.

## Review Focus

1. Buscar "pao frances", "PÃO" ou "frango grelhado" encontra o item, mesmo com vírgulas no nome original (tarefa 1).
2. Buscar "%" ou "_" não devolve o catálogo inteiro (tarefa 1).
3. Alimento próprio com porção de 30 g e 150 kcal vira 500 kcal por 100 g, e macros vazios continuam vazios (tarefa 1).
4. Óleo aparece com 0 g de proteína; aguardente, "sem informação" (tarefa 2).
5. Uma planilha diferente da registrada interrompe a importação (tarefa 2).

---

### Task 1: Tabelas, busca e alimento próprio

**Files:**
- Create: `supabase/migrations/20261231120000_food_catalog.sql`, `supabase/tests/alimentos.test.sql`
- Modify: `scripts/check-isolation.mjs`, `src/types/database.ts` (gerado)

**Interfaces produzidas:**

```
foods(id uuid, name text, preparation text?, category text?, base_unit 'g'|'ml',
      kcal numeric(6,1)?, protein_g/carbs_g/fat_g numeric(5,2)?,
      source 'taco'|'usda'|'user', source_code text?, is_common boolean, owner_id uuid?, archived_at?, created_at, updated_at)
  unique (source, source_code); check ((source = 'user') = (owner_id is not null))
food_aliases(food_id, alias), chave (food_id, alias)
food_servings(id uuid, food_id, label text, amount numeric(6,1) > 0, source text), único (food_id, label)

search_foods(p_query text, p_limit int default 30)
save_food(p_id uuid, p_name text, p_serving_amount numeric, p_base_unit text, p_kcal numeric,
          p_protein_g numeric default null, p_carbs_g numeric default null, p_fat_g numeric default null) returns void
archive_food(p_id uuid) returns void
private.normalize_text(text) returns text   -- minúsculas, sem acento, pontuação vira espaço
```

`search_foods` devolve `id, name, preparation, base_unit, kcal, protein_g, carbs_g, fat_g, source, servings jsonb` (`[{label, amount}]`).

| Regra | Resultado |
| --- | --- |
| Busca com menos de 2 letras ou números após normalizar | lista vazia |
| Várias palavras | todas precisam aparecer em nome, preparo ou outro nome, em qualquer ordem |
| Ordem | 1. todas as palavras da busca aparecem completas; 2. alimento comum (`is_common`) ou próprio; 3. nome que começa com a busca; 4. semelhança; 5. nome |
| "s" no fim de palavra com 3 letras ou mais | ignorado na busca |
| Busca com mais de 100 caracteres | só os 100 primeiros contam |
| `p_limit` | entre 1 e 50 |
| Visibilidade | catálogo e alimentos próprios; arquivados não aparecem na busca |
| Porção | maior que 0, até 5.000 |
| Por 100, após converter | kcal de 0 a 900; cada macro de 0 a 100 em g e de 0 a 150 em ml; senão `invalid_food` (22023) |
| Nome sem nenhuma letra ou número, ou com mais de 120 caracteres | `invalid_food` (22023) |
| `save_food` ou `archive_food` com ID do catálogo ou de outra pessoa | `food_not_found` (22023) |
| Escrita direta nas três tabelas | negada (42501) |

- [x] **Step 1:** Escrever `alimentos.test.sql` com alimentos de teste inseridos no próprio arquivo, usando `source_code` com prefixo `teste-`, e um caso para cada linha da tabela e para os itens 1 a 3 do Review Focus. Exemplos de asserções:

```sql
select is((select name from search_foods('pao frances') limit 1), 'Pão, trigo, francês', 'busca sem acento');
select is((select count(*)::int from search_foods('%%')), 0, 'curinga nao lista tudo');
select results_eq($$select kcal, protein_g from foods where name = 'Granola da Ana'$$,
  $$values (500.0, null::numeric)$$, 'porcao vira 100 g e macro vazio fica nulo');
```

- [x] **Step 2:** Rodar `npm run db:start` e `npm run db:test`. Esperado: falha em `alimentos.test.sql`.
- [x] **Step 3:** Escrever a migration. Extensões em `extensions`. Uma coluna `search_text` em `foods`, mantida por triggers em `foods` e `food_aliases`, com índice GIN de trigramas; não conceder leitura dela ao app. Políticas de leitura: `owner_id is null or owner_id = (select auth.uid())`; as tabelas filhas seguem o alimento.
- [x] **Step 4:** Em `check-isolation.mjs`, A cria um alimento e o teste confere: A lê; B não lê, não edita e não acha na busca; anônimo não lê nem busca.
- [x] **Step 5:** Rodar `npx supabase db reset`, `npm run db:test`, `npm run db:types`, `npm run db:isolation`. Esperado: tudo passa.
- [x] **Step 6:** Commit `feat: add food catalog tables and search`.

### Task 2: Importar a TACO

**Files:**
- Create: `scripts/taco/read-xlsx.mjs`, `scripts/taco/parse.mjs`, `scripts/taco/import.mjs`, `scripts/taco/usda.json`, `scripts/taco/parse.test.mjs`, `docs/fontes-alimentos.md`
- Create (gerado): `supabase/migrations/20261231130000_food_catalog_data.sql`
- Modify: `package.json`, `.gitignore` (`scripts/taco/*.xlsx`), `supabase/tests/alimentos.test.sql`

**Interfaces produzidas:**
- `readRows(path): Record<string, string>[]`: a primeira aba, com uma chave por letra de coluna. Usar `fflate` como dependência de desenvolvimento.
- `parseValue(cell: string | undefined): number | null | 'review'`
- `splitPreparation(description: string): { name: string, preparation: string | null }`
- `parseFoods(rows): { code, name, preparation, category, kcal, proteinG, carbsG, fatG }[]`
- `npm run taco:import -- <planilha>` gera a migration; com `--check`, compara a migration existente e falha se houver diferença.

Colunas: A código, B descrição, D kcal, F proteína, G lipídeos, I carboidrato. Linha de categoria: só A preenchida. Cabeçalhos repetidos e a legenda no fim são ignorados.

Preparo: o último trecho após vírgula, se começar por `cru`, `crua`, `cozido`, `cozida`, `grelhado`, `grelhada`, `frito`, `frita`, `assado`, `assada`, `refogado`, `refogada` ou `torrado`, `torrada`. Um sufixo com barra, como em `cozido/10minutos`, é removido. Corrigir espaços duplos e trema ("Lingüiça" vira "Linguiça").

`usda.json`: os 3 itens da tabela do desenho, cada um com `fdcId`, nome em português, descrição original, valores por 100 g e `replaces` (código TACO). O código 591, coco verde, fica de fora. `source_code` é o FDC ID.

- [x] **Step 1:** Testes com `node --test`: `parseValue('Tr')`, `('NA')` e `('-0.0266')` são 0; `(undefined)` e `(' ')` são nulos; `('*')` é `'review'`; `('-1')` lança erro; `splitPreparation('Frango, peito, sem pele, grelhado')` é `{ name: 'Frango, peito, sem pele', preparation: 'grelhado' }`; `'Ovo, de galinha, inteiro, cozido/10minutos'` tem preparo `cozido`; `'Café, infusão 10%'` tem preparo nulo.
- [x] **Step 2:** Rodar `node --test 'scripts/taco/*.test.mjs'`. Esperado: falhas.
- [x] **Step 3:** Implementar. O script confere o SHA-256 do desenho antes de ler e falha se não houver exatamente 597 alimentos, 4 em reavaliação e só o código 472 com macros nulos.
- [x] **Step 4:** Gerar a migration e acrescentar ao pgTAP: 593 itens `taco` e 3 `usda`; `leite integral` encontra o FDC 172217 (61 kcal); valores destes códigos:

| Código | Alimento | kcal | Proteína | Carboidrato | Gordura |
| --- | --- | --- | --- | --- | --- |
| 1 | Arroz, integral, cozido | 123,5 | 2,59 | 25,81 | 1,00 |
| 53 | Pão, trigo, francês | 299,8 | 7,95 | 58,65 | 3,10 |
| 182 | Banana, prata, crua | 98,2 | 1,27 | 25,96 | 0,07 (0,065 arredondado) |
| 260 | Azeite, de oliva | 884,0 | 0 | 0 | 100 |
| 410 | Frango, peito, sem pele, grelhado | 159,2 | 32,03 | 0 | 2,48 |
| 472 | Cana, aguardente | 215,7 | nulo | nulo | nulo |

  Arredondar com `Math.round(x * 10 ** n + 1e-9) / 10 ** n`, para 0,065 dar 0,07.
- [x] **Step 5:** Escrever `docs/fontes-alimentos.md`: citação da TACO, endereço, data, hash, regras de conversão, os 3 itens do USDA e por que o coco verde ficou de fora.
- [x] **Step 6:** Rodar os testes, `npx supabase db reset` e `npm run db:test`. Esperado: passam. Commit `feat: import TACO food composition table`.

### Task 3: Medidas caseiras e outros nomes

**Files:**
- Create: `scripts/taco/servings.json`, `scripts/taco/aliases.json`
- Create (gerado): `supabase/migrations/20261231140000_food_servings_data.sql`
- Modify: `scripts/taco/import.mjs`, `scripts/taco/parse.test.mjs`, `supabase/tests/alimentos.test.sql`, `docs/fontes-alimentos.md`

**Interfaces produzidas:**
- `servings.json`: `[{ source, code, label, amount, reference }]`, com `reference` no formato "IBGE, POF 2008-2009, p. N".
- `aliases.json`: `[{ source, code, aliases: string[] }]`.

- [x] **Step 1:** Testes: todo par `source` e `code` existe no catálogo; `amount` entre 1 e 1.000; `reference` preenchida; nenhum rótulo repetido no mesmo alimento; pelo menos 80 alimentos com medida. No pgTAP: `aipim` e `macaxeira` encontram Mandioca; `peito de frango` encontra o código 410, já que "de" é ignorado na busca.
- [x] **Step 2:** Rodar. Esperado: falhas.
- [x] **Step 3:** Ajustar `search_foods`, ainda na migration da tarefa 1, para ignorar `de`, `da`, `do`, `com`, `e`. Preencher os arquivos a partir da [tabela do IBGE](https://biblioteca.ibge.gov.br/visualizacao/livros/liv50000.pdf) (545 páginas; `pdftotext -layout` extrai o texto), cobrindo primeiro arroz, feijão, pães, ovos, leite, café, frutas, carnes, massas, tubérculos, saladas, queijos e óleos. Alimento sem correspondência clara fica só em gramas.
- [ ] **Step 4:** Uma pessoa confere 10 medidas sorteadas contra a fonte. Em aberto: um revisor automático conferiu 10 de 10, mas falta a conferência de uma pessoa.
- [x] **Step 5:** Rodar tudo da tarefa 2. Esperado: passa. Commit `feat: add household measures and food aliases`.

### Task 4: Service de alimentos

**Files:**
- Create: `src/features/nutrition/domain/types.ts`, `src/features/nutrition/services/foodService.ts`, `src/features/nutrition/hooks/useFoods.ts`
- Modify: `src/lib/errors.ts`
- Test: `tests/food-service.test.ts`

**Interfaces produzidas:**

```ts
type Nutrients = { kcal: number | null; proteinG: number | null; carbsG: number | null; fatG: number | null };
type FoodSource = 'taco' | 'usda' | 'user';
type Food = { id: string; name: string; preparation: string | null; baseUnit: 'g' | 'ml';
  per100: Nutrients; source: FoodSource; servings: { label: string; amount: number }[] };
type NewFood = { id: string; name: string; servingAmount: number; baseUnit: 'g' | 'ml' } & Nutrients & { kcal: number };
foodService: { search(query: string): Promise<Food[]>; save(food: NewFood): Promise<void>; archive(id: string): Promise<void> }
useFoodSearch(query: string)  // espera 300 ms, só busca com 2 letras ou mais, mantém o resultado anterior
useSaveFood(); useArchiveFood()
```

Erros novos: `invalid_food` vira "Confira a porção e os valores. Algum número está fora do esperado."; `food_not_found` vira "Não encontrei esse alimento. Busque de novo."

- [x] **Step 1:** Testes com `rpc` simulado: nulos continuam nulos; `save` envia `p_protein_g` nulo quando vazio; resposta fora do formato gera erro, e não lista vazia; digitar 5 letras seguidas faz uma só busca; erros viram as mensagens acima.
- [x] **Step 2:** Rodar `npx jest food-service`. Esperado: falhas.
- [x] **Step 3:** Implementar no padrão de `profileService`.
- [x] **Step 4:** Rodar em paralelo `npm run check`, `npm run db:test` e `npm run db:isolation`. Esperado: passam.
- [x] **Step 5:** Marcar no README "Base TACO importada e conferida". Registrar em `decisoes.md`: catálogo no banco, complemento do USDA, `Tr` e `NA` como zero. Commit `feat: add food service`.
