-- Fase 2: plano de menor confirmado por profissional, data de nascimento fixa e exclusão de conta.

alter table public.user_goals add column professional_confirmed boolean not null default false;

-- Sem isto um menor mudaria a própria idade. Só complete_onboarding grava a data.
revoke update (birth_date) on public.profiles from authenticated;

-- Menor meta de calorias aceita dos 13 aos 17 anos: o gasto estimado de um dia parado (EER, categoria
-- inativa, Dietary Reference Intakes for Energy, 2023). Sem sexo, altura ou peso, vale o mínimo geral:
-- greatest ignora o nulo. O app repete a conta em personalCalorieFloor.
create function private.teen_calorie_floor(p_sex text, p_age integer, p_height_cm numeric, p_weight_kg numeric)
returns integer language sql immutable set search_path = '' as $$
  select least(4500, greatest(1200, floor((case p_sex
    when 'male' then -447.51 + 3.68 * p_age + 13.01 * p_height_cm + 13.15 * p_weight_kg + case when p_age < 14 then 25 else 20 end
    when 'female' then 55.59 - 22.25 * p_age + 8.43 * p_height_cm + 17.07 * p_weight_kg + case when p_age < 14 then 30 else 20 end
  end) / 50) * 50))::integer
$$;

-- Ganham um parâmetro: sem apagar as antigas, a chamada ficaria ambígua.
drop function public.complete_onboarding, private.complete_onboarding;
drop function public.save_goals, private.save_goals;

create function private.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text, p_professional_confirmed boolean default false
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_today date := private.user_today(v_user);
  v_floor integer;
  v_teen boolean;
  v_has_body boolean;
begin
  select private.is_teen(p.birth_date, p.timezone),
    num_nulls(p.sex, p.height_cm, w.weight_kg) = 0,
    private.teen_calorie_floor(p.sex, extract(year from age(v_today, p.birth_date))::integer, p.height_cm, w.weight_kg)
  into v_teen, v_has_body, v_floor
  from public.profiles p
  left join lateral (
    select m.weight_kg from public.body_measurements m
    where m.user_id = p.id and m.weight_kg is not null order by m.measured_on desc limit 1
  ) w on true
  where p.id = v_user and p.birth_date is not null;

  -- Sem a data de nascimento não dá para saber qual regra vale.
  if v_teen is null then
    raise exception 'birth_date_required' using errcode = '22023';
  end if;

  if v_teen then
    if p_calories_kcal is not null then
      if p_source = 'suggested' and not v_has_body then
        raise exception 'estimate_not_allowed' using errcode = '22023';
      -- Só a estimativa dispensa o profissional. Um ajuste nela já é outro número.
      elsif p_source is distinct from 'suggested' and p_professional_confirmed is not true then
        raise exception 'professional_plan_required' using errcode = '22023';
      elsif p_calories_kcal < v_floor then
        raise exception 'teen_calories_below_floor' using errcode = '22023';
      end if;
    end if;
  elsif num_nulls(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g) > 0
    or (p_source is distinct from 'plan' and not v_has_body)
  then
    raise exception 'adult_data_required' using errcode = '22023';
  end if;

  insert into public.user_goals
    (user_id, valid_from, calories_kcal, protein_g, carbs_g, fat_g, workouts_per_week, source, professional_confirmed)
  values (v_user, v_today, p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g, p_workouts_per_week, p_source,
    v_teen and p_calories_kcal is not null and p_source is distinct from 'suggested')
  on conflict (user_id, valid_from) do update set
    calories_kcal = excluded.calories_kcal, protein_g = excluded.protein_g,
    carbs_g = excluded.carbs_g, fat_g = excluded.fat_g,
    workouts_per_week = excluded.workouts_per_week, source = excluded.source,
    professional_confirmed = excluded.professional_confirmed;

  insert into public.water_goals (user_id, valid_from, goal_ml)
  values (v_user, v_today, p_water_ml)
  on conflict (user_id, valid_from) do update set goal_ml = excluded.goal_ml;
-- Sem isto o erro leva a linha inteira, com dados de saúde, para o log do banco.
exception when check_violation or not_null_violation or numeric_value_out_of_range then
  raise exception 'invalid_data' using errcode = '23514';
end $$;

create function private.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text,
  p_teen_notice_version text default null, p_professional_confirmed boolean default false
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_profile public.profiles;
begin
  -- A trava impede que duas conclusões simultâneas gravem datas diferentes.
  select * into v_profile from public.profiles where id = v_user for update;
  if v_profile.onboarded_at is not null and p_birth_date is distinct from v_profile.birth_date then
    raise exception 'birth_date_locked' using errcode = '22023';
  end if;

  -- onboarded_at muda a cada conclusão: o app compara com a data em que a pessoa fez 18 anos.
  update public.profiles set
    birth_date = p_birth_date, sex = p_sex,
    gender_identity = nullif(btrim(p_gender_identity), ''),
    height_cm = coalesce(p_height_cm, height_cm), activity_level = p_activity_level, goal = p_goal,
    timezone = p_timezone, onboarded_at = now()
  where id = v_user;

  if private.is_teen(p_birth_date, p_timezone) then
    if nullif(p_teen_notice_version, '') is not null then
      insert into public.user_consents (user_id, document, version)
      values (v_user, 'teen_notice', p_teen_notice_version)
      on conflict (user_id, document, version) do nothing;
    end if;
    if not exists (select 1 from public.user_consents where user_id = v_user and document = 'teen_notice') then
      raise exception 'teen_notice_required' using errcode = '22023';
    end if;
  elsif p_goals_source is distinct from 'plan' and num_nulls(p_sex, p_height_cm, p_weight_kg) > 0 then
    raise exception 'adult_data_required' using errcode = '22023';
  end if;

  update public.user_preferences set dietary_preferences = coalesce(p_dietary_preferences, '{}')
  where user_id = v_user;

  if p_weight_kg is not null then
    insert into public.body_measurements (user_id, measured_on, weight_kg)
    values (v_user, private.user_today(v_user), p_weight_kg)
    on conflict (user_id, measured_on) do update set weight_kg = excluded.weight_kg;
  end if;

  perform private.save_goals(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g,
    p_workouts_per_week, p_water_ml, p_goals_source, p_professional_confirmed);
  perform private.set_primary_mascot(p_mascot_id);
-- Sem isto o erro leva a linha inteira, com dados de saúde, para o log do banco.
exception when check_violation or not_null_violation or numeric_value_out_of_range then
  raise exception 'invalid_data' using errcode = '23514';
end $$;

-- Apaga só a conta de quem chama. Os dados ligados a ela saem por cascade.
create function private.delete_account()
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_amr jsonb := auth.jwt() -> 'amr';
  v_now numeric := extract(epoch from now());
begin
  -- Os CASE garantem a ordem: amr em outro formato conta como login antigo, sem erro de conversão.
  if not exists (
    select 1
    from jsonb_array_elements(case when jsonb_typeof(v_amr) = 'array' then v_amr else '[]'::jsonb end) a
    where a ->> 'method' = 'password'
      and case when jsonb_typeof(a -> 'timestamp') = 'number'
        -- Até 1 minuto à frente, pela diferença entre os relógios do Auth e do banco.
        then (a ->> 'timestamp')::numeric between v_now - 300 and v_now + 60
        else false end
  ) then
    raise exception 'reauthentication_required' using errcode = '42501';
  end if;
  -- Pedidos de link por e-mail não têm ligação com o usuário. A permissão pode faltar num projeto
  -- hospedado, e isso não pode impedir a exclusão.
  if has_table_privilege('auth.flow_state', 'delete') then
    delete from auth.flow_state where user_id = v_user;
  end if;
  delete from auth.users where id = v_user;
end $$;

-- Entradas públicas: sem privilégio próprio, só repassam para o esquema privado.
create function public.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text default 'manual',
  p_professional_confirmed boolean default false
) returns void language sql set search_path = '' as $$
  select private.save_goals(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g,
    p_workouts_per_week, p_water_ml, p_source, p_professional_confirmed)
$$;

create function public.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text,
  p_teen_notice_version text default null, p_professional_confirmed boolean default false
) returns void language sql set search_path = '' as $$
  select private.complete_onboarding(p_birth_date, p_sex, p_gender_identity, p_height_cm, p_weight_kg,
    p_activity_level, p_goal, p_timezone, p_dietary_preferences, p_mascot_id,
    p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g, p_workouts_per_week, p_water_ml, p_goals_source,
    p_teen_notice_version, p_professional_confirmed)
$$;

create function public.delete_account()
returns void language sql set search_path = '' as $$
  select private.delete_account()
$$;

-- teen_calorie_floor fica sem grant: só save_goals usa.
revoke execute on function
  private.teen_calorie_floor, private.save_goals, private.complete_onboarding, private.delete_account,
  public.save_goals, public.complete_onboarding, public.delete_account
  from public, anon, authenticated;
grant execute on function
  private.save_goals, private.complete_onboarding, private.delete_account,
  public.save_goals, public.complete_onboarding, public.delete_account
  to authenticated;
