begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(19);

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000c', 'caio@teste.local', '{"display_name":"Caio"}');

create function pg_temp.today() returns date language sql as $$
  select (now() at time zone 'America/Sao_Paulo')::date
$$;
create function pg_temp.teen(p_birth date, p_goal text) returns void language sql as $$
  select public.complete_teen_onboarding(p_birth, ' ', 'moderate', p_goal,
    'America/Sao_Paulo', array['vegetarian'], 'pipo', 4, 1750, 'suggested')
$$;
create function pg_temp.adult(p_birth date) returns void language sql as $$
  select public.complete_onboarding(p_birth, 'female', ' ', 165, 60, 'moderate', 'maintain',
    'America/Sao_Paulo', array['vegetarian'], 'miau', 2000, 96, 200, 60, 4, 1750, 'suggested')
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';

select throws_ok($$select pg_temp.teen((pg_temp.today() - interval '13 years' + interval '1 day')::date, 'build_habits')$$,
  '22023', 'birth_date_out_of_range', 'recusa quem faz 13 anos amanha');
select throws_ok($$select pg_temp.teen((pg_temp.today() - interval '15 years')::date, 'lose_weight')$$,
  '22023', 'goal_not_allowed', 'adolescente nao escolhe perder peso');
select throws_ok($$select pg_temp.adult((pg_temp.today() - interval '15 years')::date)$$,
  '22023', 'goal_not_allowed', 'adolescente nao usa o onboarding adulto');
select throws_ok($$select pg_temp.teen((pg_temp.today() - interval '18 years')::date, 'build_habits')$$,
  '22023', 'adult_data_required', 'adulto nao usa o onboarding adolescente');
select is((select onboarded_at from profiles), null, 'nenhuma recusa deixou o onboarding pronto');

select lives_ok($$select pg_temp.teen((pg_temp.today() - interval '13 years')::date, 'build_habits')$$, 'aceita quem faz 13 anos hoje');
select lives_ok($$select pg_temp.teen((pg_temp.today() - interval '13 years')::date, 'build_habits')$$, 'repetir e seguro');
select isnt((select onboarded_at from profiles), null, 'perfil adolescente marcado como completo');
select is((select num_nonnulls(calories_kcal, protein_g, carbs_g, fat_g) from user_goals), 0, 'sem meta de calorias nem macros');
select is((select count(*)::int from body_measurements), 0, 'peso nao e guardado');
select is((select num_nonnulls(sex, height_cm) from profiles), 0, 'sexo e altura nao sao guardados');
select is((select goal_ml from water_goals), 1750, 'meta de agua gravada');

select throws_ok($$update profiles set goal = 'lose_weight'$$, '22023', 'goal_not_allowed', 'nao troca para perder peso');
select throws_ok($$select public.save_goals(2000, 96, 200, 60, 4, 1750)$$, '22023', 'adult_only', 'adolescente nao grava calorias');
select throws_ok($$insert into body_measurements (user_id, measured_on, weight_kg)
  values ('00000000-0000-0000-0000-00000000000c', current_date, 50)$$, '42501', null, 'adolescente nao grava medidas');
select lives_ok($$select public.save_habit_goals(3, 2000)$$, 'ajusta agua e treinos');
select is((select workouts_per_week::int from user_goals), 3, 'ajuste gravado');

-- Fez 18 anos: completa os dados de adulto
select lives_ok($$select pg_temp.adult((pg_temp.today() - interval '18 years')::date)$$, 'aos 18 completa os dados');
select throws_ok($$select public.save_habit_goals(3, 2000)$$, '22023', 'adult_data_required', 'adulto mantem a meta de calorias');

select * from finish();
rollback;
