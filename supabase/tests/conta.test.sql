-- Metas de adulto, data de nascimento fixa e exclusão de conta.
begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(54);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.local', '{"display_name":"Ana","legal_version":"v1"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.local', '{"display_name":"Beto","legal_version":"v1"}');

-- Assinaturas: só a nova existe
select set_eq($$select p.oid::regprocedure::text from pg_proc p
  where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
    and p.proname in ('save_goals', 'complete_onboarding', 'delete_account')$$,
  $$values
    ('complete_onboarding(date,text,text,numeric,numeric,text,text,text,text[],text,integer,integer,integer,integer,integer,integer,text,text,boolean)'),
    ('delete_account()'),
    ('private.complete_onboarding(date,text,text,numeric,numeric,text,text,text,text[],text,integer,integer,integer,integer,integer,integer,text,text,boolean)'),
    ('private.delete_account()'),
    ('private.save_goals(integer,integer,integer,integer,integer,integer,text,boolean)'),
    ('save_goals(integer,integer,integer,integer,integer,integer,text,boolean)')$$,
  'cada funcao tem uma unica assinatura');

create function pg_temp.onboard(
  p_source text, p_sex text, p_height numeric, p_weight numeric, p_birth date default '1995-05-10'
) returns void language sql as $$
  select public.complete_onboarding(p_birth, p_sex, null, p_height, p_weight, 'moderate', 'maintain',
    'America/Sao_Paulo', null, 'miau', 2000, 96, 200, 60, 4, 1750, p_source)
$$;

-- -------------------------------------------------- Ana: metas de adulto
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$select save_goals(1300, 96, 200, 60, 4, 1750, 'plan')$$, '22023', 'birth_date_required',
  'sem data de nascimento nao ha como saber a regra');
select throws_ok($$select pg_temp.onboard('suggested', null, 165, 60)$$, '22023', 'adult_data_required', 'estimativa exige sexo');
select throws_ok($$select pg_temp.onboard('suggested', 'female', null, 60)$$, '22023', 'adult_data_required', 'estimativa exige altura');
select throws_ok($$select pg_temp.onboard('suggested', 'female', 165, null)$$, '22023', 'adult_data_required', 'estimativa exige peso');
select throws_ok($$select pg_temp.onboard('manual', 'female', 165, null)$$, '22023', 'adult_data_required', 'ajuste manual tambem');
select lives_ok($$select pg_temp.onboard('plan', null, null, null)$$, 'com plano, os dados do corpo sao opcionais');
select is((select num_nonnulls(sex, height_cm) from profiles) + (select count(*)::int from body_measurements), 0,
  'e nada entra no lugar');

select lives_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'plan', true)$$, 'plano nao exige dados do corpo');
select is((select professional_confirmed from user_goals), false, 'confirmacao de adulto nao e gravada');
select throws_ok($$select save_goals(null, null, null, null, 4, 1750, 'plan')$$, '22023', 'adult_data_required', 'plano exige calorias');
select throws_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'suggested')$$, '22023', 'adult_data_required', 'sem nenhum dado, sem estimativa');

update profiles set sex = 'female', height_cm = 165;
insert into body_measurements (user_id, measured_on, waist_cm) values ('00000000-0000-0000-0000-00000000000a', '2026-01-01', 70);
select throws_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'manual')$$, '22023', 'adult_data_required', 'medida sem peso nao basta');
update body_measurements set weight_kg = 60;
select lives_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'suggested')$$, 'com sexo, altura e um peso antigo, aceita a estimativa');
select lives_ok($$select save_goals(2100, 96, 200, 60, 4, 1750)$$, 'e o ajuste manual');
update profiles set sex = null;
select throws_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'manual')$$, '22023', 'adult_data_required', 'sem sexo, recusa');
update profiles set sex = 'female', height_cm = null;
select throws_ok($$select save_goals(2100, 96, 200, 60, 4, 1750, 'manual')$$, '22023', 'adult_data_required', 'sem altura, recusa');

-- ------------------------------------------------- data fixa e conclusão
select throws_ok($$select pg_temp.onboard('plan', null, null, null, '1995-05-11')$$,
  '22023', 'birth_date_locked', 'depois de concluir, outra data e recusada');
reset role;
update profiles set onboarded_at = '2026-01-01' where id::text like '%0a';
set local role authenticated;
select lives_ok($$select pg_temp.onboard('plan', 'female', 165, 60)$$, 'repetir com a mesma data funciona');
select is((select onboarded_at from profiles), now(), 'cada conclusao atualiza onboarded_at');
select pg_temp.onboard('plan', 'female', null, null);
select is((select height_cm from profiles), 165::numeric, 'refazer sem informar altura nao apaga a que ja existia');

-- O erro do banco levaria a linha inteira para o log. O nosso não carrega nenhum valor.
create function pg_temp.leak(p_sql text) returns text language plpgsql as $$
declare v_message text; v_detail text; v_state text;
begin
  execute p_sql;
  return 'sem erro';
exception when others then
  get stacked diagnostics v_message = message_text, v_detail = pg_exception_detail, v_state = returned_sqlstate;
  return concat_ws('|', v_state, v_message, nullif(v_detail, ''));
end $$;
select is(pg_temp.leak($$select pg_temp.onboard('plan', 'female', 165, 900)$$), '23514|invalid_data', 'peso fora do limite nao vaza');
select is(pg_temp.leak($$select pg_temp.onboard('plan', 'female', 99999, 60)$$), '23514|invalid_data', 'altura que nao cabe na coluna nao vaza');
select is(pg_temp.leak($$select complete_onboarding('1995-05-10', 'female', null, 165, 60, 'moderate', 'maintain', null, null, 'miau', 2000, 96, 200, 60, 4, 1750, 'plan')$$), '23514|invalid_data', 'fuso ausente nao vaza');
select is(pg_temp.leak($$select save_goals(90000, 96, 200, 60, 4, 1750, 'plan')$$), '23514|invalid_data', 'meta fora do limite nao vaza');

-- ----------------------------------------------------- exclusão de conta
select save_food('00000000-0000-0000-0002-00000000000a', 'Granola da Ana', 30, 'g', 150);
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select pg_temp.onboard('suggested', 'male', 175, 75);
select save_food('00000000-0000-0000-0002-00000000000b', 'Granola do Beto', 30, 'g', 150);
reset role;
insert into food_servings (food_id, label, amount, source) select id, 'colher', 10, 'teste' from foods where owner_id is not null;
insert into food_aliases (food_id, alias) select id, 'cereal' from foods where owner_id is not null;

-- Linhas de uma pessoa em cada tabela pública. Tabela nova com coluna de pessoa entra sozinha,
-- e a checagem de "tem dados antes" falha até o teste criar uma linha para ela.
create function pg_temp.rows_of(p_user uuid) returns table (tab text, n bigint) language plpgsql as $$
declare r record;
begin
  for r in
    select c.conrelid::regclass::text as tab, a.attname as col
    from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    join pg_class t on t.oid = c.conrelid
    where c.contype = 'f' and t.relnamespace = 'public'::regnamespace
      and c.confrelid in ('auth.users'::regclass, 'public.profiles'::regclass)
    union
    select format('%I', table_name), column_name from information_schema.columns
    where table_schema = 'public' and column_name in ('user_id', 'owner_id')
  loop
    return query execute format('select %L::text, count(*) from public.%s where %I = $1', r.tab, r.tab, r.col) using p_user;
  end loop;
  return query select 'food_servings', count(*) from public.food_servings where food_id::text = '00000000-0000-0000-0002-' || right(p_user::text, 12);
  return query select 'food_aliases', count(*) from public.food_aliases where food_id::text = '00000000-0000-0000-0002-' || right(p_user::text, 12);
end $$;
insert into auth.flow_state (id, user_id, provider_type, authentication_method) values
  (gen_random_uuid(), '00000000-0000-0000-0000-00000000000a', 'email', 'recovery'),
  (gen_random_uuid(), '00000000-0000-0000-0000-00000000000b', 'email', 'recovery');
create temp table beto_before as select * from pg_temp.rows_of('00000000-0000-0000-0000-00000000000b');
create temp table catalog_before as select count(*) as n from foods where owner_id is null;

select is_empty($$select tab from pg_temp.rows_of('00000000-0000-0000-0000-00000000000a') where n = 0$$,
  'ana tem dados em todas as tabelas de pessoa');
select set_has($$select tab from pg_temp.rows_of('00000000-0000-0000-0000-00000000000a')$$,
  $$values ('profiles'), ('user_preferences'), ('user_consents'), ('user_goals'), ('water_goals'),
    ('body_measurements'), ('user_mascots'), ('foods')$$, 'a lista cobre as tabelas conhecidas');

-- amr da sessão da Ana; nulo deixa a chave de fora
create function pg_temp.login(p_amr text) returns void language sql as $$
  select set_config('request.jwt.claims', (
    '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"' || coalesce(',"amr":' || p_amr, '') || '}'), true)
$$;
create function pg_temp.amr(p_method text, p_seconds_ago int) returns text language sql as $$
  select format('[{"method":"%s","timestamp":%s}]', p_method, floor(extract(epoch from now()))::bigint - p_seconds_ago)
$$;
create function pg_temp.refuses(p_amr text, p_name text) returns text language plpgsql as $$
begin
  perform pg_temp.login(p_amr);
  return throws_ok('select public.delete_account()', '42501', 'reauthentication_required', p_name);
end $$;

set local role authenticated;
select pg_temp.refuses(null, 'recusa sem amr');
select pg_temp.refuses('null', 'recusa amr nulo');
select pg_temp.refuses('[]', 'recusa amr vazio');
select pg_temp.refuses('"password"', 'recusa amr em texto');
select pg_temp.refuses('42', 'recusa amr em numero');
select pg_temp.refuses('{"method":"password","timestamp":9999999999}', 'recusa amr em objeto');
select pg_temp.refuses('["password", null, 1, []]', 'recusa itens que nao sao objeto');
select pg_temp.refuses('[{"method":"password"}]', 'recusa sem horario');
select pg_temp.refuses('[{"method":"password","timestamp":null}]', 'recusa horario nulo');
select pg_temp.refuses('[{"method":"password","timestamp":"agora"}]', 'recusa horario em texto');
select pg_temp.refuses('[{"method":"password","timestamp":{"a":1}}]', 'recusa horario em objeto');
select pg_temp.refuses('[{"method":"password","timestamp":9999999999}]', 'recusa horario no futuro');
select pg_temp.refuses(pg_temp.amr('password', 302), 'recusa login por senha com mais de 5 minutos');
select pg_temp.refuses(pg_temp.amr('otp', 0), 'recusa login recente por codigo');
select pg_temp.refuses(pg_temp.amr('recovery', 0), 'recusa login recente por recuperacao');
select pg_temp.refuses(
  format('[%s,%s]', btrim(pg_temp.amr('password', 302), '[]'), btrim(pg_temp.amr('otp', 0), '[]')),
  'nao mistura senha antiga com outro metodo recente');
select is((select count(*)::int from profiles), 1, 'nenhuma recusa apagou a conta');

-- Visitante
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select public.delete_account()', '42501', 'permission denied for function delete_account', 'visitante nao chama');
set local role authenticated;
select throws_ok('select public.delete_account()', '42501', 'not_authenticated', 'sem usuario, recusa');

-- 290 segundos, com um método mais novo na frente: a senha vale em qualquer posição.
select pg_temp.login(format('[%s,%s]', btrim(pg_temp.amr('otp', 0), '[]'), btrim(pg_temp.amr('password', 290), '[]')));
select lives_ok('select public.delete_account()', 'login por senha recente apaga a conta');
select lives_ok('select public.delete_account()', 'repetir e seguro');
reset role;
select is((select count(*)::int from auth.users where id::text like '00000000-%0a'), 0, 'o login da ana sai');
select results_eq($$select right(user_id::text, 1) from auth.flow_state where user_id::text like '00000000-%'$$, array['b'],
  'os pedidos de link da ana saem, os do beto ficam');
select is_empty($$select tab, n from pg_temp.rows_of('00000000-0000-0000-0000-00000000000a') where n > 0$$,
  'nenhuma linha da ana fica em tabela nenhuma');
select is((select count(*)::int from auth.users where id::text like '00000000-%0b'), 1, 'o login do beto fica');
select set_eq('select * from pg_temp.rows_of(''00000000-0000-0000-0000-00000000000b'')', 'select * from beto_before',
  'os dados do beto ficam iguais');
select is((select count(*) from foods where owner_id is null), (select n from catalog_before), 'o catalogo fica igual');

select * from finish();
rollback;
