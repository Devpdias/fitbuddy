-- Uso a partir de 13 anos. Dos 13 aos 17, sem calorias, peso, altura nem sexo biológico.

create function private.is_teen(p_birth_date date, p_timezone text)
returns boolean language sql stable set search_path = '' as $$
  select p_birth_date > ((now() at time zone p_timezone)::date - interval '18 years')::date
$$;

create function private.require_adult(p_user uuid)
returns void language plpgsql stable set search_path = '' as $$
begin
  if (select private.is_teen(p.birth_date, p.timezone) from public.profiles p where p.id = p_user) then
    raise exception 'adult_only' using errcode = '22023';
  end if;
end $$;

create or replace function private.validate_profile()
returns trigger language plpgsql set search_path = '' as $$
declare v_today date;
begin
  begin
    v_today := (now() at time zone new.timezone)::date;
  exception when others then
    raise exception 'invalid_timezone' using errcode = '22023';
  end;
  if new.birth_date is null then
    return new;
  end if;
  if new.birth_date > (v_today - interval '13 years')::date
    or new.birth_date < (v_today - interval '120 years')::date
  then
    raise exception 'birth_date_out_of_range' using errcode = '22023';
  end if;
  if private.is_teen(new.birth_date, new.timezone) and new.goal not in ('build_habits', 'care_health') then
    raise exception 'goal_not_allowed' using errcode = '22023';
  end if;
  return new;
end $$;

drop trigger profiles_validate on public.profiles;
create trigger profiles_validate before insert or update of birth_date, timezone, goal on public.profiles
  for each row execute function private.validate_profile();

-- Sexo e altura passam a ser exigidos só de adultos, por complete_onboarding.
alter table public.profiles drop constraint onboarded_profile_is_complete;
alter table public.profiles add constraint onboarded_profile_is_complete check (
  onboarded_at is null or num_nulls(birth_date, activity_level, goal) = 0
);

-- Calorias e macros: ou todos, ou nenhum.
alter table public.user_goals
  alter column calories_kcal drop not null,
  alter column protein_g drop not null,
  alter column carbs_g drop not null,
  alter column fat_g drop not null,
  add constraint energy_goals_together check (num_nulls(calories_kcal, protein_g, carbs_g, fat_g) in (0, 4));

-- Restritiva: vale junto com as políticas que já existem.
create function private.current_user_is_teen()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(private.is_teen(p.birth_date, p.timezone), false) from public.profiles p where p.id = auth.uid()
$$;
create policy "adolescente nao cria medidas" on public.body_measurements as restrictive for insert to authenticated
  with check (not (select private.current_user_is_teen()));
create policy "adolescente nao edita medidas" on public.body_measurements as restrictive for update to authenticated
  using (true) with check (not (select private.current_user_is_teen()));

create or replace function private.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_today date := private.user_today(v_user);
begin
  perform private.require_adult(v_user);
  if num_nulls(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g) > 0 then
    raise exception 'adult_data_required' using errcode = '22023';
  end if;
  insert into public.user_goals as g
    (user_id, valid_from, calories_kcal, protein_g, carbs_g, fat_g, workouts_per_week, source)
  values (v_user, v_today, p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g, p_workouts_per_week, p_source)
  on conflict (user_id, valid_from) do update set
    calories_kcal = excluded.calories_kcal, protein_g = excluded.protein_g,
    carbs_g = excluded.carbs_g, fat_g = excluded.fat_g,
    workouts_per_week = excluded.workouts_per_week, source = excluded.source;

  insert into public.water_goals (user_id, valid_from, goal_ml)
  values (v_user, v_today, p_water_ml)
  on conflict (user_id, valid_from) do update set goal_ml = excluded.goal_ml;
end $$;

create function private.save_habit_goals(p_workouts_per_week integer, p_water_ml integer, p_source text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_today date := private.user_today(v_user);
begin
  if not private.current_user_is_teen() then
    raise exception 'adult_data_required' using errcode = '22023';
  end if;
  insert into public.user_goals (user_id, valid_from, workouts_per_week, source)
  values (v_user, v_today, p_workouts_per_week, p_source)
  on conflict (user_id, valid_from) do update set
    calories_kcal = null, protein_g = null, carbs_g = null, fat_g = null,
    workouts_per_week = excluded.workouts_per_week, source = excluded.source;

  insert into public.water_goals (user_id, valid_from, goal_ml)
  values (v_user, v_today, p_water_ml)
  on conflict (user_id, valid_from) do update set goal_ml = excluded.goal_ml;
end $$;

create or replace function private.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_user();
begin
  update public.profiles set
    birth_date = p_birth_date, sex = p_sex,
    gender_identity = nullif(btrim(p_gender_identity), ''),
    height_cm = p_height_cm, activity_level = p_activity_level, goal = p_goal,
    timezone = p_timezone, onboarded_at = coalesce(onboarded_at, now())
  where id = v_user;

  -- Antes de gravar o peso: medidas são só de adultos.
  perform private.require_adult(v_user);
  if num_nulls(p_sex, p_height_cm, p_weight_kg) > 0 then
    raise exception 'adult_data_required' using errcode = '22023';
  end if;

  update public.user_preferences set dietary_preferences = coalesce(p_dietary_preferences, '{}')
  where user_id = v_user;

  insert into public.body_measurements (user_id, measured_on, weight_kg)
  values (v_user, private.user_today(v_user), p_weight_kg)
  on conflict (user_id, measured_on) do update set weight_kg = excluded.weight_kg;

  perform private.save_goals(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g,
    p_workouts_per_week, p_water_ml, p_goals_source);
  perform private.set_primary_mascot(p_mascot_id);
end $$;

create function private.complete_teen_onboarding(
  p_birth_date date, p_gender_identity text, p_activity_level text, p_goal text, p_timezone text,
  p_dietary_preferences text[], p_mascot_id text, p_workouts_per_week integer, p_water_ml integer, p_goals_source text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_user();
begin
  update public.profiles set
    birth_date = p_birth_date, sex = null, height_cm = null,
    gender_identity = nullif(btrim(p_gender_identity), ''),
    activity_level = p_activity_level, goal = p_goal,
    timezone = p_timezone, onboarded_at = coalesce(onboarded_at, now())
  where id = v_user;

  update public.user_preferences set dietary_preferences = coalesce(p_dietary_preferences, '{}')
  where user_id = v_user;

  perform private.save_habit_goals(p_workouts_per_week, p_water_ml, p_goals_source);
  perform private.set_primary_mascot(p_mascot_id);
end $$;

create function public.save_habit_goals(p_workouts_per_week integer, p_water_ml integer, p_source text default 'manual')
returns void language sql set search_path = '' as $$
  select private.save_habit_goals(p_workouts_per_week, p_water_ml, p_source)
$$;

create function public.complete_teen_onboarding(
  p_birth_date date, p_gender_identity text, p_activity_level text, p_goal text, p_timezone text,
  p_dietary_preferences text[], p_mascot_id text, p_workouts_per_week integer, p_water_ml integer, p_goals_source text
) returns void language sql set search_path = '' as $$
  select private.complete_teen_onboarding(p_birth_date, p_gender_identity, p_activity_level, p_goal, p_timezone,
    p_dietary_preferences, p_mascot_id, p_workouts_per_week, p_water_ml, p_goals_source)
$$;

revoke execute on function
  private.is_teen, private.require_adult, private.current_user_is_teen, private.save_habit_goals,
  private.complete_teen_onboarding, public.save_habit_goals, public.complete_teen_onboarding
  from public, anon, authenticated;
-- is_teen roda dentro do trigger de perfil com o papel de quem edita.
grant execute on function
  private.is_teen, private.current_user_is_teen, private.save_habit_goals, private.complete_teen_onboarding,
  public.save_habit_goals, public.complete_teen_onboarding
  to authenticated;
