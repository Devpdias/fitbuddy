begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select plan(63);

-- Caio e Gil aceitaram o aviso no cadastro; Davi ainda não.
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-00000000000c', 'caio@teste.local', '{"display_name":"Caio","legal_version":"v1","teen_notice_version":"v1"}'),
  ('00000000-0000-0000-0000-00000000000d', 'davi@teste.local', '{"display_name":"Davi"}'),
  ('00000000-0000-0000-0000-00000000000e', 'eva@teste.local', '{"display_name":"Eva"}'),
  ('00000000-0000-0000-0000-00000000000f', 'gil@teste.local', '{"display_name":"Gil","teen_notice_version":"v1"}');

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
create function pg_temp.teen(p_birth date, p_goal text, p_kcal int, p_source text, p_notice text default null, p_confirmed boolean default false)
returns void language sql as $$
  select public.complete_onboarding(p_birth, null, ' ', null, null, 'moderate', p_goal,
    'America/Sao_Paulo', array['vegetarian'], 'pipo',
    p_kcal, case when p_kcal is null then null else 150 end, case when p_kcal is null then null else 200 end,
    case when p_kcal is null then null else 65 end, 4, 1750, p_source, p_notice, p_confirmed)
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
  '22023', 'estimate_not_allowed', 'sem dados do corpo, menor nao tem estimativa');
select throws_ok($$select pg_temp.teen(pg_temp.years(15), 'maintain', 2000, 'plan')$$,
  '22023', 'professional_plan_required', 'no onboarding, plano sem confirmacao e recusado');
select throws_ok($$select pg_temp.teen(pg_temp.years(15), 'maintain', 1199, 'plan', null, true)$$,
  '22023', 'teen_calories_below_floor', 'no onboarding, abaixo do minimo e recusado mesmo com plano confirmado');
select is((select onboarded_at from profiles), null, 'recusas nao deixam o onboarding pronto');
-- Um dia antes dos 18: ainda vale a regra de menor.
select lives_ok($$select pg_temp.teen(pg_temp.years(18) + 1, 'build_habits', null, 'suggested')$$,
  'quem faz 18 amanha conclui sem calorias');
select is((select num_nonnulls(calories_kcal, protein_g, carbs_g, fat_g) from user_goals), 0, 'sem plano, sem meta de energia');
select is((select num_nonnulls(sex, height_cm) from profiles) + (select count(*)::int from body_measurements), 0,
  'dados do corpo sao opcionais e nada entra no lugar');
select lives_ok($$select pg_temp.teen(pg_temp.years(18) + 1, 'maintain', null, 'suggested')$$, 'aceita manter o peso');
select lives_ok($$select pg_temp.teen(pg_temp.years(18) + 1, 'gain_muscle', null, 'suggested')$$, 'aceita ganhar musculos');
select lives_ok($$select pg_temp.teen(pg_temp.years(18) + 1, 'care_health', null, 'suggested')$$, 'aceita cuidar da saude');
select throws_ok($$update profiles set goal = 'lose_weight'$$, '22023', 'goal_not_allowed', 'nao troca para perder peso');

-- A idade não muda para escapar das regras
select throws_ok($$update profiles set birth_date = '1990-01-01'$$, '42501', null, 'menor nao edita a data de nascimento');
select throws_ok($$select pg_temp.full_data('1990-01-01')$$,
  '22023', 'birth_date_locked', 'nem repetindo o onboarding com outra data');
select throws_ok($$select pg_temp.full_data(null)$$, '22023', 'birth_date_locked', 'nem com a data vazia');
select is((select birth_date from profiles), pg_temp.years(18) + 1, 'a data continua a mesma');

-- Dados do corpo são opcionais, mas aceitos. Com eles, um adulto poderia ter estimativa: o menor continua sem.
select lives_ok($$insert into body_measurements (user_id, measured_on, weight_kg)
  values ('00000000-0000-0000-0000-00000000000c', current_date, 50)$$, 'menor grava o proprio peso');
select is((select weight_kg from body_measurements), 50.0, 'e le o que gravou');
update profiles set sex = 'male', height_cm = 170;
reset role;

-- Mínimo por pessoa: contas à mão com as equações publicadas, as mesmas de formulas.test.ts
select is(private.teen_calorie_floor('male', 15, 170, 55), 2550, 'minimo de menino de 15 anos');
select is(private.teen_calorie_floor('female', 13, 155, 45), 1850, 'minimo de menina de 13 anos');
select is(private.teen_calorie_floor('male', 13, 106, 56.7), 1700, '1749,995 nao chega a 1750, igual ao app');
select is(private.teen_calorie_floor('male', 17, 170, null), 1200, 'sem o peso, vale o minimo geral');
select is(private.teen_calorie_floor(null, 17, 170, 50), 1200, 'sem o sexo, tambem');
select is(private.teen_calorie_floor('male', 17, 250, 350), 4500, 'nunca passa do teto');
set local role authenticated;

-- save_goals, na ordem das regras. Caio tem 17 anos, 170 cm e 50 kg: mínimo de 2500.
select lives_ok($$select public.save_goals(2700, 135, 337, 90, 3, 2000, 'suggested')$$, 'com os dados, a estimativa dispensa a confirmacao');
select is((select professional_confirmed from user_goals), false, 'e nao conta como plano de profissional');
select lives_ok($$select public.save_goals(2700, 135, 337, 90, 3, 2000, 'suggested', true)$$, 'confirmacao enviada com a estimativa');
select is((select professional_confirmed from user_goals), false, 'tambem nao e gravada');
select throws_ok($$select public.save_goals(2499, 120, 280, 65, 3, 2000, 'suggested')$$,
  '22023', 'teen_calories_below_floor', 'estimativa abaixo do minimo da pessoa e recusada');
select throws_ok($$select public.save_goals(2700, 120, 280, 65, 3, 2000, 'manual')$$,
  '22023', 'professional_plan_required', 'mudar a estimativa pede o profissional');
select throws_ok($$select public.save_goals(2700, 120, 280, 65, 3, 2000, null)$$,
  '22023', 'professional_plan_required', 'origem vazia nao escapa da confirmacao');
select throws_ok($$select public.save_goals(2200, 120, 280, 65, 3, 2000, 'plan')$$,
  '22023', 'professional_plan_required', 'sem informar a confirmacao, recusa');
select throws_ok($$select public.save_goals(2200, 120, 280, 65, 3, 2000, 'plan', false)$$,
  '22023', 'professional_plan_required', 'confirmacao falsa, recusa');
select throws_ok($$select public.save_goals(2200, 120, 280, 65, 3, 2000, 'plan', null)$$,
  '22023', 'professional_plan_required', 'confirmacao nula conta como nao');
select throws_ok($$select private.teen_calorie_floor('male', 15, 170, 55)$$, '42501', null, 'app nao chama a funcao do piso');
select lives_ok($$select public.save_goals(null, null, null, null, 3, 2000, 'manual', true)$$, 'so agua e treinos nao pede plano');
select is((select professional_confirmed from user_goals), false, 'sem calorias, a confirmacao nao e gravada');

select throws_ok($$select public.save_goals(2499, 120, 280, 65, 3, 2000, 'plan', true)$$,
  '22023', 'teen_calories_below_floor', 'abaixo do piso, recusa');
select throws_ok($$select public.save_goals(2500, 120, 280, 65, 3, 2000, 'plan', null)$$,
  '22023', 'professional_plan_required', 'com piso, a confirmacao continua obrigatoria');
select throws_ok($$select public.save_goals(2500, 120, null, 65, 3, 2000, 'plan', true)$$, '23514', null, 'recusa metas pela metade');
select lives_ok($$select public.save_goals(2500, 120, 280, 65, 3, 2000, 'plan', true)$$, 'igual ao piso, aceita');
select results_eq($$select calories_kcal, protein_g, carbs_g, fat_g, source, professional_confirmed from user_goals$$,
  $$values (2500, 120, 280, 65, 'plan', true)$$, 'plano e confirmacao gravados');
select lives_ok($$select public.save_goals(null, null, null, null, 3, 2000)$$, 'menor volta a so agua e treinos');
select is((select professional_confirmed from user_goals), false, 'e a confirmacao sai junto');

-- Gil: 13 anos hoje, com o plano já no onboarding
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000f","role":"authenticated"}';
select lives_ok($$select pg_temp.teen(pg_temp.years(13), 'build_habits', 2000, 'plan', null, true)$$, 'aceita quem faz 13 anos hoje');
select is((select professional_confirmed from user_goals), true, 'o onboarding repassa a confirmacao');

-- Caio faz 18 anos hoje
reset role;
update profiles set birth_date = pg_temp.years(18) where id::text like '%0c';
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select throws_ok($$select pg_temp.teen(pg_temp.years(18), 'maintain', 2000, 'suggested')$$,
  '22023', 'adult_data_required', 'para a estimativa, adulto informa sexo, altura e peso');
select throws_ok($$select public.save_goals(null, null, null, null, 3, 2000, 'plan')$$,
  '22023', 'adult_data_required', 'adulto mantem a meta de calorias');
select lives_ok($$select public.save_goals(1999, 120, 280, 65, 3, 2000, 'plan', true)$$, 'aos 18 o piso de menor nao vale mais');
select is((select professional_confirmed from user_goals), false, 'adulto nao grava a confirmacao');

-- Eva: adulta
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-00000000000e","role":"authenticated"}';
select lives_ok($$select pg_temp.full_data(pg_temp.years(30), 'v1')$$, 'adulta conclui com o proprio plano');
select is((select count(*)::int from user_consents), 0, 'adulta nao recebe o aceite de menores');

reset role;
select hasnt_function('public', 'complete_teen_onboarding', 'caminho separado de adolescentes removido');
select hasnt_function('public', 'save_habit_goals', 'metas separadas de adolescentes removidas');

select * from finish();
rollback;
