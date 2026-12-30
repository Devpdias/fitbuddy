-- Experiência completa a partir dos 13 anos. Substitui as regras do modo adolescente:
-- calorias, macros e medidas ficam disponíveis; o app só não sugere emagrecer nem calcula calorias para menores.

alter table public.user_goals drop constraint user_goals_source_check;
alter table public.user_goals add constraint user_goals_source_check check (source in ('suggested', 'manual', 'plan'));

alter table public.user_consents drop constraint user_consents_document_check;
alter table public.user_consents add constraint user_consents_document_check
  check (document in ('terms', 'privacy', 'teen_notice'));

drop policy "adolescente nao cria medidas" on public.body_measurements;
drop policy "adolescente nao edita medidas" on public.body_measurements;

drop function public.complete_teen_onboarding, private.complete_teen_onboarding;
drop function public.save_habit_goals, private.save_habit_goals;
drop function private.current_user_is_teen, private.require_adult;
-- Ganha um parâmetro: sem apagar a antiga, a chamada ficaria ambígua.
drop function public.complete_onboarding, private.complete_onboarding;

create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 60);
  v_version text := left(new.raw_user_meta_data ->> 'legal_version', 40);
  v_teen_notice text := left(new.raw_user_meta_data ->> 'teen_notice_version', 40);
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(v_name, ''), 'Amigo'));

  insert into public.user_preferences (user_id) values (new.id);

  insert into public.user_mascots (user_id, mascot_id, is_primary)
  select new.id, m.id, m.id = 'miau' from public.mascots m where m.unlock_level is null;

  if nullif(v_version, '') is not null then
    insert into public.user_consents (user_id, document, version)
    values (new.id, 'terms', v_version), (new.id, 'privacy', v_version);
  end if;
  if nullif(v_teen_notice, '') is not null then
    insert into public.user_consents (user_id, document, version) values (new.id, 'teen_notice', v_teen_notice);
  end if;
  return new;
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
  if private.is_teen(new.birth_date, new.timezone) and new.goal = 'lose_weight' then
    raise exception 'goal_not_allowed' using errcode = '22023';
  end if;
  return new;
end $$;

create or replace function private.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_today date := private.user_today(v_user);
  v_teen boolean := (
    select coalesce(private.is_teen(p.birth_date, p.timezone), false) from public.profiles p where p.id = v_user
  );
begin
  if v_teen and p_calories_kcal is not null and p_source = 'suggested' then
    raise exception 'estimate_not_allowed' using errcode = '22023';
  end if;
  if not v_teen and num_nulls(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g) > 0 then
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

create function private.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text, p_teen_notice_version text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_user();
begin
  update public.profiles set
    birth_date = p_birth_date, sex = p_sex,
    gender_identity = nullif(btrim(p_gender_identity), ''),
    height_cm = p_height_cm, activity_level = p_activity_level, goal = p_goal,
    timezone = p_timezone, onboarded_at = coalesce(onboarded_at, now())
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
  elsif num_nulls(p_sex, p_height_cm, p_weight_kg) > 0 then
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
    p_workouts_per_week, p_water_ml, p_goals_source);
  perform private.set_primary_mascot(p_mascot_id);
end $$;

create function public.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text, p_teen_notice_version text default null
) returns void language sql set search_path = '' as $$
  select private.complete_onboarding(p_birth_date, p_sex, p_gender_identity, p_height_cm, p_weight_kg,
    p_activity_level, p_goal, p_timezone, p_dietary_preferences, p_mascot_id,
    p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g, p_workouts_per_week, p_water_ml, p_goals_source,
    p_teen_notice_version)
$$;

revoke execute on function private.complete_onboarding, public.complete_onboarding from public, anon, authenticated;
grant execute on function private.complete_onboarding, public.complete_onboarding to authenticated;
