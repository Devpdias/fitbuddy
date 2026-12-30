begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(33);

-- Caio aceitou o aviso no cadastro; Davi ainda não.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000c', 'caio@teste.local', '{"display_name":"Caio","legal_version":"v1","teen_notice_version":"v1"}'),
  ('00000000-0000-0000-0000-00000000000d', 'davi@teste.local', '{"display_name":"Davi"}'),
  ('00000000-0000-0000-0000-00000000000e', 'eva@teste.local', '{"display_name":"Eva"}');

select is((select count(*)::int from user_consents where user_id::text like '%0c' and document = 'teen_notice'), 1,
  'cadastro grava o aceite do aviso');
select is((select count(*)::int from user_consents where user_id::text like '%0d'), 0, 'sem aceite, nada e gravado');

create function pg_temp.today() returns date language sql as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;
create function pg_temp.years(p int) returns date language sql as $$
  select (pg_temp.today() - make_interval(years => p))::date
$$;
-- Menor sem dados do corpo.
create function pg_temp.teen(p_birth date, p_goal text, p_kcal int, p_source text, p_notice text default null)
returns void language sql as $$
  select public.complete_onboarding(p_birth, null, ' ', null, null, 'moderate', p_goal,
    'America/Sao_Paulo', array['vegetarian'], 'pipo',
    p_kcal, case when p_kcal is null then null else 150 end, case when p_kcal is null then null else 200 end,
    case when p_kcal is null then null else 65 end, 4, 1750, p_source, p_notice)
$$;
create function pg_temp.full_data(p_birth date, p_notice text default null) returns void language sql as $$
  select public.complete_onboarding(p_birth, 'female', ' ', 165, 60, 'moderate', 'maintain',
    'America/Sao_Paulo', array['vegetarian'], 'miau', 2000, 96, 200, 60, 4, 1750, 'plan', p_notice)
$$;

-- Davi: sem o aviso
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000d","role":"authenticated"}';
select throws_ok($$select pg_temp.teen(pg_temp.years(15), 'build_habits', null, 'suggested')$$,
  '22023', 'teen_notice_required', 'menor precisa aceitar o aviso');
select is((select onboarded_at from profiles), null, 'recusa nao deixa o onboarding pronto');
select throws_ok($$insert into user_consents (user_id, document, version)
  values ('00000000-0000-0000-0000-00000000000d', 'teen_notice', 'v1')$$, '42501', null, 'app nao grava aceite direto');
select lives_ok($$select pg_temp.teen(pg_temp.years(15), 'build_habits', null, 'suggested', 'v1')$$, 'aceita o aviso no onboarding');
select lives_ok($$select pg_temp.teen(pg_temp.years(15), 'build_habits', null, 'suggested', 'v1')$$, 'repetir e seguro');
select is((select count(*)::int from user_consents where document = 'teen_notice'), 1, 'repetir nao duplica o aceite');

-- Caio: 13 a 17
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select throws_ok($$select pg_temp.teen((pg_temp.years(13) + 1), 'build_habits', null, 'suggested')$$,
  '22023', 'birth_date_out_of_range', 'recusa quem faz 13 anos amanha');
select throws_ok($$select pg_temp.teen(pg_temp.years(15), 'lose_weight', null, 'suggested')$$,
  '22023', 'goal_not_allowed', 'menor nao escolhe perder peso');
select throws_ok($$select pg_temp.teen(pg_temp.years(15), 'maintain', 2000, 'suggested')$$,
  '22023', 'estimate_not_allowed', 'menor nao recebe estimativa de calorias');
select lives_ok($$select pg_temp.teen(pg_temp.years(13), 'build_habits', null, 'suggested')$$, 'aceita quem faz 13 anos hoje');
select is((select num_nonnulls(calories_kcal, protein_g, carbs_g, fat_g) from user_goals), 0, 'sem plano, sem meta de energia');
select is((select num_nonnulls(sex, height_cm) from profiles) + (select count(*)::int from body_measurements), 0,
  'dados do corpo sao opcionais e nada entra no lugar');
select lives_ok($$select pg_temp.teen(pg_temp.years(15), 'maintain', 2000, 'plan')$$, 'aceita manter o peso, com o proprio plano');
select is((select array[calories_kcal, protein_g, carbs_g, fat_g] from user_goals), array[2000, 150, 200, 65], 'plano gravado');
select is((select source from user_goals), 'plan', 'origem do plano gravada');
select lives_ok($$select pg_temp.teen(pg_temp.years(15), 'gain_muscle', null, 'suggested')$$, 'aceita ganhar musculos');
select lives_ok($$select pg_temp.teen(pg_temp.years(15), 'care_health', null, 'suggested')$$, 'aceita cuidar da saude');
select throws_ok($$update profiles set goal = 'lose_weight'$$, '22023', 'goal_not_allowed', 'nao troca para perder peso');

select lives_ok($$select public.save_goals(2200, 120, 280, 65, 3, 2000, 'plan')$$, 'menor edita o proprio plano');
select throws_ok($$select public.save_goals(2200, 120, 280, 65, 3, 2000, 'suggested')$$,
  '22023', 'estimate_not_allowed', 'nem ao salvar as metas a estimativa passa');
select throws_ok($$select public.save_goals(2200, 120, null, 65, 3, 2000, 'plan')$$, '23514', null, 'recusa metas pela metade');
select lives_ok($$select public.save_goals(null, null, null, null, 3, 2000)$$, 'menor volta a so agua e treinos');
select lives_ok($$insert into body_measurements (user_id, measured_on, weight_kg)
  values ('00000000-0000-0000-0000-00000000000c', current_date, 50)$$, 'menor grava o proprio peso');
select is((select weight_kg from body_measurements), 50.0, 'e le o que gravou');

-- Fez 18 anos
select throws_ok($$select pg_temp.teen(pg_temp.years(18), 'maintain', 2000, 'plan')$$,
  '22023', 'adult_data_required', 'adulto informa sexo, altura e peso');
select lives_ok($$select pg_temp.full_data(pg_temp.years(18))$$, 'aos 18 completa os dados');
select throws_ok($$select public.save_goals(null, null, null, null, 3, 2000)$$,
  '22023', 'adult_data_required', 'adulto mantem a meta de calorias');

-- Eva: adulta
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select lives_ok($$select pg_temp.full_data(pg_temp.years(30), 'v1')$$, 'adulta conclui com o proprio plano');
select is((select count(*)::int from user_consents), 0, 'adulta nao recebe o aceite de menores');

reset role;
select hasnt_function('public', 'complete_teen_onboarding', 'caminho separado de adolescentes removido');
select hasnt_function('public', 'save_habit_goals', 'metas separadas de adolescentes removidas');

select * from finish();
rollback;
