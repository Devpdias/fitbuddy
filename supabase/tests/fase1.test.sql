begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(32);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@teste.local', '{"display_name":"Ana","legal_version":"v1"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@teste.local', '{"display_name":"   "}');

-- Cadastro
select is((select display_name from profiles where id::text like '%0a'), 'Ana', 'cadastro cria o perfil');
select is((select display_name from profiles where id::text like '%0b'), 'Amigo', 'nome vazio recebe um padrao');
select is((select count(*)::int from user_mascots where user_id::text like '%0a'), 3, 'tres mascotes iniciais');
select is((select mascot_id from user_mascots where user_id::text like '%0a' and is_primary), 'miau', 'miau comeca como principal');
select is((select count(*)::int from user_consents where user_id::text like '%0a'), 2, 'aceites registrados');
select is((select count(*)::int from user_consents where user_id::text like '%0b'), 0, 'sem versao, sem aceite');
select is(
  (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity), 0, 'toda tabela publica tem RLS');

create function pg_temp.onboard(p_birth date, p_mascot text, p_kcal int) returns void language sql as $$
  select public.complete_onboarding(p_birth, 'female', ' ', 165, 60, 'moderate', 'maintain',
    'America/Sao_Paulo', array['vegetarian'], p_mascot, p_kcal, 96, 200, 60, 4, 1750, 'suggested')
$$;
grant execute on function pg_temp.onboard to authenticated, anon;

-- Ana
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select throws_ok($$select pg_temp.onboard((current_date - interval '12 years')::date, 'miau', 2000)$$,
  '22023', 'birth_date_out_of_range', 'recusa menor de 13 anos');
select throws_ok($$select pg_temp.onboard('1995-05-10', 'balu', 2000)$$,
  'P0001', 'mascot_locked', 'recusa mascote bloqueado');
select is((select onboarded_at from profiles), null, 'falha desfaz o onboarding inteiro');
select is((select count(*)::int from user_goals), 0, 'falha nao deixa metas gravadas');
select throws_ok($$select pg_temp.onboard('1995-05-10', 'miau', 800)$$, '23514', null, 'recusa meta calorica abaixo do piso');

select lives_ok($$select pg_temp.onboard('1995-05-10', 'pipo', 2000)$$, 'conclui o onboarding');
select lives_ok($$select pg_temp.onboard('1995-05-10', 'pipo', 2000)$$, 'repetir o onboarding e seguro');
select isnt((select onboarded_at from profiles), null, 'perfil marcado como completo');
select is((select gender_identity from profiles), null, 'identidade em branco vira nulo');
select is((select count(*)::int from user_goals), 1, 'uma meta por dia');
select is((select goal_ml from water_goals), 1750, 'meta de agua gravada');
select is((select weight_kg from body_measurements), 60.0, 'peso inicial gravado');
select is((select string_agg(mascot_id, ',') from user_mascots where is_primary), 'pipo', 'um unico principal');

select throws_ok($$update profiles set onboarded_at = null$$, '42501', null, 'app nao altera onboarded_at');
select throws_ok($$update profiles set birth_date = '1990-01-01'$$, '42501', null, 'app nao altera a data de nascimento');
select lives_ok($$update profiles set display_name = display_name, sex = sex, gender_identity = gender_identity,
  height_cm = height_cm, activity_level = activity_level, goal = goal, timezone = timezone$$, 'os outros campos continuam editaveis');
select throws_ok($$insert into user_mascots values ('00000000-0000-0000-0000-00000000000a', 'balu')$$,
  '42501', null, 'app nao desbloqueia mascote');
select throws_ok($$insert into user_goals (user_id, valid_from, calories_kcal, protein_g, carbs_g, fat_g, workouts_per_week, source)
  values ('00000000-0000-0000-0000-00000000000b', current_date, 2000, 1, 1, 1, 1, 'manual')$$,
  '42501', null, 'app nao grava metas direto');

-- Beto
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}';
select is((select count(*)::int from profiles), 1, 'beto so ve o proprio perfil');
select is((select count(*)::int from user_goals) + (select count(*)::int from water_goals)
  + (select count(*)::int from body_measurements) + (select count(*)::int from user_consents), 0,
  'beto nao ve dados da ana');
select is((select count(*)::int from user_mascots), 3, 'beto so ve os proprios mascotes');
update profiles set display_name = 'Invadido' where id = '00000000-0000-0000-0000-00000000000a';
select throws_ok($$insert into body_measurements (user_id, measured_on, weight_kg)
  values ('00000000-0000-0000-0000-00000000000a', current_date - 1, 70)$$,
  '42501', null, 'beto nao grava medida da ana');

-- Visitante
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok('select * from profiles', '42501', null, 'visitante nao le perfis');
select throws_ok($$select public.set_primary_mascot('nino')$$, '42501', null, 'visitante nao chama funcoes');

reset role;
select is((select display_name from profiles where id = '00000000-0000-0000-0000-00000000000a'), 'Ana',
  'edicao cruzada nao teve efeito');

select * from finish();
rollback;
