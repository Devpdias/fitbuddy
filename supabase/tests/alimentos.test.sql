begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(128);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.local', '{"display_name":"Ana"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.local', '{"display_name":"Beto"}');

-- Catálogo importado, antes dos itens de teste
select results_eq($$select source, count(*)::int from foods where source <> 'user' group by source order by source$$,
  $$values ('taco', 593), ('usda', 3)$$, 'catalogo completo');
select is((select count(*)::int from foods where source = 'taco' and source_code in ('450', '457', '458', '591')), 0,
  'itens em reavaliacao ficam de fora');
select results_eq($$select source_code from foods
  where source <> 'user' and num_nulls(kcal, protein_g, carbs_g, fat_g) > 0$$,
  $$values ('472')$$, 'so a aguardente tem dado ausente');
select results_eq($$select source_code::int, name, preparation, kcal, protein_g, carbs_g, fat_g from foods
  where source = 'taco' and source_code in ('1', '53', '182', '260', '410', '472', '540') order by 1$$,
  $$values
    (1, 'Arroz, integral', 'cozido', 123.5, 2.59, 25.81, 1.00),
    (53, 'Pão, trigo, francês', null, 299.8, 7.95, 58.65, 3.10),
    (182, 'Banana, prata', 'crua', 98.2, 1.27, 25.96, 0.07),
    (260, 'Azeite, de oliva, extra virgem', null, 884.0, 0, 0, 100),
    (410, 'Frango, peito, sem pele', 'grelhado', 159.2, 32.03, 0, 2.48),
    (472, 'Cana, aguardente', null, 215.7, null, null, null),
    (540, 'Feijoada', null, 116.9, 8.67, 11.64, 6.48)$$, 'valores da TACO');
select results_eq($$select source_code, name, category, kcal, protein_g, carbs_g, fat_g from foods
  where source = 'usda' order by 1$$,
  $$values
    ('171285', 'Iogurte, de frutas, com baixo teor de gordura', 'Leite e derivados', 102.0, 4.37, 19.00, 1.08),
    ('172217', 'Leite, de vaca, integral', 'Leite e derivados', 61.0, 3.15, 4.78, 3.27),
    ('173432', 'Leite, de vaca, desnatado', 'Leite e derivados', 35.0, 3.37, 4.86, 0.18)$$, 'valores do USDA');

-- Medidas caseiras e outros nomes importados
select cmp_ok((select count(distinct food_id)::int from food_servings), '>=', 80, 'pelo menos 80 alimentos com medida');
select is((select count(*)::int from food_servings where source !~ '^IBGE, POF 2008-2009, p\. \d+$'), 0, 'toda medida cita a pagina do IBGE');
select is((select array_agg(a.alias) from food_aliases a join foods f on f.id = a.food_id
  where not exists (
    select 1 from regexp_split_to_table(private.normalize_text(a.alias), ' ') w
    where w not in ('de', 'da', 'do', 'com', 'e')
      and strpos(concat_ws('|', private.normalize_text(f.name), private.normalize_text(f.preparation)), w) = 0
  )), null, 'nenhum outro nome repete o que o nome ja acha');

-- Nomes com "zimbro", "quixaba" e "quixote" não existem no catálogo real: as contagens valem com ele carregado.
insert into foods (id, name, preparation, base_unit, kcal, protein_g, carbs_g, fat_g, source, source_code, archived_at) values
  ('00000000-0000-0000-0001-000000000001', 'Pão, trigo, francês', null, 'g', 299.8, 7.95, 58.65, 3.1, 'taco', 'teste-1', null),
  ('00000000-0000-0000-0001-000000000002', 'Frango, zimbro, sem pele', 'grelhado', 'g', 159.2, 32.03, 0, 2.48, 'taco', 'teste-2', null),
  ('00000000-0000-0000-0001-000000000003', 'Quixaba, aguardente', null, 'g', 215.7, null, null, null, 'usda', 'teste-3', null),
  ('00000000-0000-0000-0001-000000000004', 'Quixaba arquivada', null, 'g', 10, 0, 0, 0, 'taco', 'teste-4', now()),
  ('00000000-0000-0000-0001-000000000005', 'Zimbro abacate amora', null, 'g', 10, 0, 0, 0, 'taco', 'teste-5', null),
  ('00000000-0000-0000-0001-000000000006', 'Zimbro puro', null, 'g', 10, 0, 0, 0, 'taco', 'teste-6', null),
  ('00000000-0000-0000-0001-000000000007', 'Doce xy zimbro', null, 'g', 10, 0, 0, 0, 'taco', 'teste-7', null),
  ('00000000-0000-0000-0001-000000000008', 'Doce ab zimbro', null, 'g', 10, 0, 0, 0, 'taco', 'teste-8', null),
  ('00000000-0000-0000-0001-000000000009', 'Da do quixaba', null, 'g', 10, 0, 0, 0, 'taco', 'teste-9', null),
  ('00000000-0000-0000-0001-000000000010', 'Quixotesco', null, 'g', 10, 0, 0, 0, 'taco', 'teste-10', null),
  ('00000000-0000-0000-0001-000000000011', 'Amora com quixotes', null, 'g', 10, 0, 0, 0, 'taco', 'teste-11', null);
insert into foods (name, base_unit, kcal, source, source_code)
  select 'Quixabinha ' || n, 'g', 10, 'taco', 'teste-lote-' || n from generate_series(1, 60) n;
insert into food_aliases (food_id, alias) values
  ('00000000-0000-0000-0001-000000000003', 'Zurrapa Sertão'), ('00000000-0000-0000-0001-000000000003', 'Zurrapinha');
insert into food_servings (food_id, label, amount, source) values
  ('00000000-0000-0000-0001-000000000002', 'filé médio', 150, 'teste'),
  ('00000000-0000-0000-0001-000000000002', 'fatia', 40.5, 'teste');

-- Regras das tabelas
select is(private.normalize_text('  PÃO, de-Açúcar 10%_(ü)  '), 'pao de acucar 10 u', 'normaliza acento, caixa e pontuacao');
select is(private.normalize_text(U&'Pa\0303o'), 'pao', 'normaliza acento decomposto');
select throws_ok($$insert into foods (name, base_unit, source, source_code) values ('Repetido', 'g', 'taco', 'teste-1')$$,
  '23505', null, 'codigo unico por fonte');
select throws_ok($$insert into foods (name, base_unit, source) values ('Sem dono', 'g', 'user')$$,
  '23514', null, 'alimento proprio exige dono');
select throws_ok($$insert into foods (name, base_unit, source, owner_id)
  values ('Com dono', 'g', 'taco', '00000000-0000-0000-0000-00000000000a')$$, '23514', null, 'catalogo nao tem dono');
select throws_ok($$insert into food_servings (food_id, label, amount, source)
  values ('00000000-0000-0000-0001-000000000001', 'unidade', 0, 'teste')$$, '23514', null, 'medida precisa ser positiva');
select throws_ok($$insert into food_servings (food_id, label, amount, source)
  values ('00000000-0000-0000-0001-000000000002', 'fatia', 30, 'teste')$$, '23505', null, 'medida nao se repete no alimento');

create function pg_temp.found(p_query text) returns text[] language sql as $$
  select array(select name from public.search_foods(p_query))
$$;
create function pg_temp.save(
  p_amount numeric, p_kcal numeric, p_protein numeric default null, p_unit text default 'g', p_name text default 'Quixaba da Ana',
  p_id uuid default '00000000-0000-0000-0002-000000000002'
) returns void language sql as $$
  select public.save_food(p_id, p_name, p_amount, p_unit, p_kcal, p_protein)
$$;
create function pg_temp.first_food(p_query text) returns text language sql as $$
  select concat_ws(' ', f.source_code, f.name, f.preparation) from public.search_foods(p_query, 1) join public.foods f using (id)
$$;
grant execute on function pg_temp.found, pg_temp.save, pg_temp.first_food to authenticated;

-- Ana: busca
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

-- O que a pessoa costuma comer vem primeiro no catálogo real.
select is(pg_temp.first_food(v.query), v.food, 'primeiro resultado de ' || v.query)
from (values
  ('leite', '172217 Leite, de vaca, integral'),
  ('cafe', '471 Café, infusão 10%'),
  ('frango', '410 Frango, peito, sem pele grelhado'),
  ('frango grelhado', '410 Frango, peito, sem pele grelhado'),
  ('ovo', '488 Ovo, de galinha, inteiro cozido'),
  ('ovos', '488 Ovo, de galinha, inteiro cozido'),
  ('aipim', '129 Mandioca cozida'),
  ('pao', '53 Pão, trigo, francês'),
  ('feijao', '561 Feijão, carioca cozido'),
  ('azeite', '260 Azeite, de oliva, extra virgem'),
  ('arroz', '3 Arroz, tipo 1 cozido'),
  ('ata', '246 Pinha crua')
) v (query, food);
select matches(pg_temp.first_food('maçã'), '^\d+ Maçã, .* crua$', 'primeiro resultado de maçã');
select matches(pg_temp.first_food(q), '^(179|182) Banana, (nanica|prata) crua$', 'primeiro resultado de ' || q)
from unnest(array['banana', 'bananas']) q;
select is((select name from search_foods('pao frances') limit 1), 'Pão, trigo, francês', 'busca sem acento');
select is((select name from search_foods('PÃO FRANCÊS') limit 1), 'Pão, trigo, francês', 'busca com maiusculas e acento');
select ok('Pão, trigo, francês' = any (array(select name from search_foods('PÃO', 50))), 'busca por uma palavra');
select results_eq($$select f.source_code, s.kcal from search_foods('leite integral', 1) s join foods f using (id)$$,
  $$values ('172217', 61.0)$$, 'leite integral traz primeiro o item do USDA');
select is((select array_agg(distinct f.source_code::int) from search_foods('aipim', 50) s join foods f using (id) where f.name = 'Mandioca'),
  array[129, 130, 132], 'aipim encontra mandioca');
select is((select array_agg(distinct f.source_code::int) from search_foods('macaxeira', 50) s join foods f using (id)),
  array[129, 130, 132], 'macaxeira encontra mandioca');
select is((select array_agg(distinct f.source_code::int) from search_foods('filé mignon') s join foods f using (id)),
  array[357, 358], 'file mignon encontra a grafia da TACO');
select ok('410' = any (array(select f.source_code from search_foods('peito de frango') s join foods f using (id))),
  'peito de frango encontra o codigo 410');
select is((select servings from search_foods('feijão carioca cozido', 1)),
  '[{"label": "1 concha média", "amount": 140}, {"label": "1 colher de servir", "amount": 35}, {"label": "1 colher de sopa", "amount": 17}]'::jsonb,
  'medidas na ordem de uso, e nao da quantidade');
select is(pg_temp.found('zimbro frango grelhado'), array['Frango, zimbro, sem pele'], 'palavras em qualquer ordem, no nome e no preparo');
select is(pg_temp.found('frango zimbro cozido'), '{}', 'todas as palavras precisam aparecer');
select is(pg_temp.found('zurrapa sertao'), array['Quixaba, aguardente'], 'busca por outro nome');
select is(pg_temp.found('zurrapinha quixaba'), array['Quixaba, aguardente'], 'junta outro nome e nome');
select is(pg_temp.found('frango de zimbro com pele e grelhado'), array['Frango, zimbro, sem pele'], 'ignora de, com e e');
select is(pg_temp.found('frango da zimbro do grelhado'), array['Frango, zimbro, sem pele'], 'ignora da e do');
select is(pg_temp.found('de com zimbrada'), '{}', 'palavra que falta continua contando');
select is((select name from search_foods('da do') limit 1), 'Da do quixaba', 'busca so com palavras ignoradas');
select is((select count(*)::int from search_foods('%%')), 0, 'curinga nao lista tudo');
select is((select count(*)::int from search_foods('__')), 0, 'sublinhado nao lista tudo');
select is((select count(*)::int from search_foods('\%')), 0, 'barra nao lista tudo');
select is(pg_temp.found('zim%puro'), array['Zimbro puro'], 'curinga no meio so separa palavras');
select is(pg_temp.found('q'), '{}', 'uma letra nao busca');
select is(pg_temp.found(' q. '), '{}', 'pontuacao nao conta como letra');
select is(pg_temp.found(''), '{}', 'busca vazia nao lista nada');
select is(pg_temp.found(null), '{}', 'busca nula nao lista nada');
select ok(cardinality(pg_temp.found('qu')) > 0, 'duas letras ja buscam');
select is(pg_temp.found('zimbro'),
  array['Zimbro puro', 'Zimbro abacate amora', 'Doce ab zimbro', 'Doce xy zimbro', 'Frango, zimbro, sem pele'],
  'ordem: comeco do nome, semelhanca, nome');
select is(pg_temp.found('zimbros'), pg_temp.found('zimbro'), 'ignora o s final da busca');
select is(pg_temp.found('quixotes'), array['Amora com quixotes', 'Quixotesco'], 'palavra completa vem antes de pedaco de palavra');
select is(pg_temp.found('quixote'), array['Amora com quixotes', 'Quixotesco'], 'plural no nome conta como palavra completa');
select ok(cardinality(pg_temp.found('os')) > 0, 'palavra de duas letras mantem o s');
select is(pg_temp.found(rpad('zimbro puro', 100) || 'inexistente'), array['Zimbro puro'], 'so os primeiros 100 caracteres contam');
select is(pg_temp.found(rpad('zimbro puro', 89) || 'inexistente'), '{}', 'ate 100 caracteres, tudo conta');
select is((select count(*)::int from search_foods('quixabinha')), 30, 'limite padrao');
select is((select count(*)::int from search_foods('quixabinha', null)), 30, 'limite nulo usa o padrao');
select is((select count(*)::int from search_foods('quixabinha', 500)), 50, 'limite maximo');
select is((select count(*)::int from search_foods('quixabinha', 0)), 1, 'limite minimo');
select is(pg_temp.found('quixaba arquivada'), '{}', 'item arquivado do catalogo nao aparece');
select results_eq($$select id, name, preparation, base_unit, kcal, protein_g, carbs_g, fat_g, source, servings
  from search_foods('frango zimbro')$$,
  $$values ('00000000-0000-0000-0001-000000000002'::uuid, 'Frango, zimbro, sem pele', 'grelhado', 'g',
    159.2, 32.03, 0::numeric, 2.48, 'taco',
    '[{"label":"fatia","amount":40.5},{"label":"filé médio","amount":150}]'::jsonb)$$, 'devolve nutrientes e medidas');
select results_eq($$select protein_g, carbs_g, fat_g, servings from search_foods('quixaba aguardente')$$,
  $$values (null::numeric, null::numeric, null::numeric, '[]'::jsonb)$$, 'dado ausente fica nulo e sem medidas vem lista vazia');

-- Ana: alimento próprio
select lives_ok($$select save_food('00000000-0000-0000-0002-000000000001', '  Granola da Ana ', 30, 'g', 150)$$, 'cria alimento proprio');
select results_eq($$select kcal, protein_g from foods where name = 'Granola da Ana'$$,
  $$values (500.0, null::numeric)$$, 'porcao vira 100 g e macro vazio fica nulo');
select is((select num_nonnulls(carbs_g, fat_g) from foods where name = 'Granola da Ana'), 0, 'os outros macros vazios tambem');
select is(pg_temp.found('granola ana'), array['Granola da Ana'], 'ana acha o proprio alimento');
select lives_ok($$select save_food('00000000-0000-0000-0002-000000000001', 'Quixaba caseira', 50, 'ml', 40, 1, 2.5, 0)$$, 'edita com o mesmo id');
select lives_ok($$select save_food('00000000-0000-0000-0002-000000000001', 'Quixaba caseira', 50, 'ml', 40, 1, 2.5, 0)$$, 'repetir e seguro');
select results_eq($$select name, base_unit, kcal, protein_g, carbs_g, fat_g, source, owner_id from foods
  where id = '00000000-0000-0000-0002-000000000001'$$,
  $$values ('Quixaba caseira', 'ml', 80.0, 2.00, 5.00, 0.00, 'user', '00000000-0000-0000-0000-00000000000a'::uuid)$$, 'edicao gravada');
select is(pg_temp.found('granola ana'), '{}', 'nome antigo sai da busca');
select is(pg_temp.found('quixaba caseira'), array['Quixaba caseira'], 'nome novo entra na busca');

select throws_ok('select pg_temp.save(0, 10)', '22023', 'invalid_food', 'recusa porcao zero');
select throws_ok('select pg_temp.save(-1, 10)', '22023', 'invalid_food', 'recusa porcao negativa');
select throws_ok('select pg_temp.save(5000.1, 10)', '22023', 'invalid_food', 'recusa porcao acima de 5000');
select throws_ok('select pg_temp.save(null, 10)', '22023', 'invalid_food', 'porcao e obrigatoria');
select throws_ok('select pg_temp.save(100, null)', '22023', 'invalid_food', 'calorias sao obrigatorias');
select throws_ok('select pg_temp.save(100, -1)', '22023', 'invalid_food', 'recusa calorias negativas');
select throws_ok('select pg_temp.save(100, 900.1)', '22023', 'invalid_food', 'recusa mais de 900 kcal por 100');
select throws_ok('select pg_temp.save(10, 100)', '22023', 'invalid_food', 'o limite vale depois de converter');
select throws_ok($$select pg_temp.save(100, 'NaN')$$, '22023', 'invalid_food', 'recusa o que nao e numero');
select throws_ok('select pg_temp.save(100, 10, 100.1)', '22023', 'invalid_food', 'recusa macro acima de 100 em g');
select throws_ok('select pg_temp.save(100, 10, -0.1)', '22023', 'invalid_food', 'recusa macro negativo');
select throws_ok($$select pg_temp.save(100, 10, 150.1, 'ml')$$, '22023', 'invalid_food', 'recusa macro acima de 150 em ml');
select throws_ok($$select save_food('00000000-0000-0000-0002-000000000002', 'Quixaba', 100, 'g', 10, 1, 101, 1)$$,
  '22023', 'invalid_food', 'o limite vale para carboidrato');
select throws_ok($$select save_food('00000000-0000-0000-0002-000000000002', 'Quixaba', 100, 'g', 10, 1, 1, 101)$$,
  '22023', 'invalid_food', 'o limite vale para gordura');
select throws_ok($$select pg_temp.save(100, 10, 1, 'kg')$$, '22023', 'invalid_food', 'recusa outra unidade');
select throws_ok($$select pg_temp.save(100, 10, 1, 'g', '  ')$$, '22023', 'invalid_food', 'recusa nome vazio');
select throws_ok($$select pg_temp.save(100, 10, 1, 'g', '!!!')$$, '22023', 'invalid_food', 'recusa nome so com pontuacao');
select throws_ok($$select pg_temp.save(100, 10, 1, 'g', E'\t\n')$$, '22023', 'invalid_food', 'recusa nome so com tab e quebra de linha');
select throws_ok($$select pg_temp.save(100, 10, 1, 'g', repeat('a', 121))$$, '22023', 'invalid_food', 'recusa nome com mais de 120 caracteres');
select is((select count(*)::int from foods where id = '00000000-0000-0000-0002-000000000002'), 0, 'recusa nao grava nada');
select lives_ok('select pg_temp.save(5000, 45000, 5000)', 'aceita os limites em g');
select lives_ok($$select pg_temp.save(100, 0, 150, 'ml')$$, 'aceita os limites em ml');
select lives_ok($$select pg_temp.save(100, 10, 1, 'g', repeat('a', 120), '00000000-0000-0000-0002-000000000003')$$, 'aceita nome de 120 caracteres');
select lives_ok($$select pg_temp.save(100, 10, 1, 'g', 'Licor de quixaba', '00000000-0000-0000-0002-000000000003')$$, 'cria outro alimento proprio');
select is(pg_temp.found('quixaba'),
  array['Quixaba da Ana', 'Quixaba caseira', 'Licor de quixaba', 'Quixaba, aguardente', 'Da do quixaba'],
  'os proprios alimentos vem antes do catalogo');

select throws_ok($$select pg_temp.save(100, 10, p_id => '00000000-0000-0000-0001-000000000001')$$,
  '22023', 'food_not_found', 'nao edita o catalogo');
select throws_ok($$select archive_food('00000000-0000-0000-0001-000000000001')$$, '22023', 'food_not_found', 'nao arquiva o catalogo');

-- Escrita direta
select throws_ok($$insert into foods (name, base_unit, source, owner_id)
  values ('Direto', 'g', 'user', '00000000-0000-0000-0000-00000000000a')$$, '42501', null, 'app nao cria alimento direto');
select throws_ok($$update foods set kcal = 1$$, '42501', null, 'app nao edita alimento direto');
select throws_ok($$update foods set is_common = true$$, '42501', null, 'app nao marca alimento como comum');
select throws_ok($$delete from foods$$, '42501', null, 'app nao apaga alimento direto');
select throws_ok($$insert into food_aliases values ('00000000-0000-0000-0002-000000000001', 'x')$$,
  '42501', null, 'app nao grava outros nomes');
select throws_ok($$insert into food_servings (food_id, label, amount, source)
  values ('00000000-0000-0000-0002-000000000001', 'x', 1, 'x')$$, '42501', null, 'app nao grava medidas');
select throws_ok($$select search_text from foods$$, '42501', null, 'app nao le o texto de busca');

-- Beto. As tabelas filhas seguem o alimento.
reset role;
insert into food_aliases values ('00000000-0000-0000-0002-000000000001', 'segredo');
insert into food_servings (food_id, label, amount, source) values ('00000000-0000-0000-0002-000000000001', 'segredo', 1, 'teste');
set local role authenticated;
select is((select count(*)::int from food_aliases where alias = 'segredo')
  + (select count(*)::int from food_servings where label = 'segredo'), 2, 'ana le medidas e nomes do proprio alimento');
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from foods where owner_id is not null)
  + (select count(*)::int from food_aliases where alias = 'segredo')
  + (select count(*)::int from food_servings where label = 'segredo'), 0, 'beto nao le nada do alimento da ana');
select is(pg_temp.found('quixaba caseira'), '{}', 'beto nao acha o alimento da ana');
select throws_ok($$select pg_temp.save(100, 10, p_id => '00000000-0000-0000-0002-000000000001')$$,
  '22023', 'food_not_found', 'beto nao edita o alimento da ana');
select throws_ok($$select archive_food('00000000-0000-0000-0002-000000000001')$$, '22023', 'food_not_found', 'beto nao arquiva o alimento da ana');

-- Ana arquiva
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$select archive_food('00000000-0000-0000-0002-000000000001')$$, 'ana arquiva o proprio alimento');
select lives_ok($$select archive_food('00000000-0000-0000-0002-000000000001')$$, 'arquivar de novo e seguro');
select is(pg_temp.found('quixaba caseira'), '{}', 'arquivado sai da busca');
select throws_ok($$select pg_temp.save(100, 10, p_id => '00000000-0000-0000-0002-000000000001')$$,
  '22023', 'food_not_found', 'nao edita alimento arquivado');

-- Outros nomes trocados e apagados depois da carga
reset role;
update food_aliases set food_id = '00000000-0000-0000-0001-000000000006' where alias = 'Zurrapinha';
delete from food_aliases where alias = 'Zurrapa Sertão';
update foods set preparation = 'moido' where id = '00000000-0000-0000-0001-000000000006';
select ok((select bool_and(f.search_text like '%da%' and f.search_text like '%do%')
  from search_foods('da do', 50) s join foods f using (id)), 'so palavras ignoradas: todas contam');
set local role authenticated;
select is(pg_temp.found('zurrapinha'), array['Zimbro puro'], 'outro nome passa para o novo alimento');
select is(pg_temp.found('zurrapa'), '{}', 'outro nome apagado sai da busca');
select is(pg_temp.found('puro moido zurrapinha'), array['Zimbro puro'], 'preparo novo entra sem perder o outro nome');

-- Visitante
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select id from foods', '42501', null, 'visitante nao le alimentos');
select throws_ok($$select search_foods('pao')$$, '42501', null, 'visitante nao busca');

select * from finish();
rollback;
