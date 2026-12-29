-- Cria tudo o que uma conta nova precisa, na mesma transação do cadastro.
create function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_name text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 60);
  v_version text := left(new.raw_user_meta_data ->> 'legal_version', 40);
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
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create function private.require_user()
returns uuid language plpgsql stable set search_path = '' as $$
declare v_user uuid := auth.uid();
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;
  return v_user;
end $$;

create function private.user_today(p_user uuid)
returns date language sql stable set search_path = '' as $$
  select (now() at time zone p.timezone)::date from public.profiles p where p.id = p_user
$$;

create function private.set_primary_mascot(p_mascot_id text)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_user();
begin
  -- Serializa trocas simultâneas do mesmo usuário.
  perform 1 from public.profiles where id = v_user for update;
  if not exists (
    select 1 from public.user_mascots where user_id = v_user and mascot_id = p_mascot_id
  ) then
    raise exception 'mascot_locked' using errcode = 'P0001';
  end if;
  update public.user_mascots set is_primary = false where user_id = v_user and is_primary;
  update public.user_mascots set is_primary = true where user_id = v_user and mascot_id = p_mascot_id;
end $$;

create function private.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_today date := private.user_today(v_user);
begin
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

-- Pode ser repetida sem efeito colateral, caso a resposta se perca na rede.
create function private.complete_onboarding(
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

  update public.user_preferences set dietary_preferences = coalesce(p_dietary_preferences, '{}')
  where user_id = v_user;

  if p_weight_kg is null then
    raise exception 'weight_required' using errcode = '22023';
  end if;
  insert into public.body_measurements (user_id, measured_on, weight_kg)
  values (v_user, private.user_today(v_user), p_weight_kg)
  on conflict (user_id, measured_on) do update set weight_kg = excluded.weight_kg;

  perform private.save_goals(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g,
    p_workouts_per_week, p_water_ml, p_goals_source);
  perform private.set_primary_mascot(p_mascot_id);
end $$;

-- Entradas públicas: sem privilégio próprio, só repassam para o esquema privado.
create function public.set_primary_mascot(p_mascot_id text)
returns void language sql set search_path = '' as $$
  select private.set_primary_mascot(p_mascot_id)
$$;

create function public.save_goals(
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_source text default 'manual'
) returns void language sql set search_path = '' as $$
  select private.save_goals(p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g,
    p_workouts_per_week, p_water_ml, p_source)
$$;

create function public.complete_onboarding(
  p_birth_date date, p_sex text, p_gender_identity text, p_height_cm numeric, p_weight_kg numeric,
  p_activity_level text, p_goal text, p_timezone text, p_dietary_preferences text[], p_mascot_id text,
  p_calories_kcal integer, p_protein_g integer, p_carbs_g integer, p_fat_g integer,
  p_workouts_per_week integer, p_water_ml integer, p_goals_source text
) returns void language sql set search_path = '' as $$
  select private.complete_onboarding(p_birth_date, p_sex, p_gender_identity, p_height_cm, p_weight_kg,
    p_activity_level, p_goal, p_timezone, p_dietary_preferences, p_mascot_id,
    p_calories_kcal, p_protein_g, p_carbs_g, p_fat_g, p_workouts_per_week, p_water_ml, p_goals_source)
$$;

revoke execute on all functions in schema public, private from public, anon, authenticated;
grant execute on function
  private.set_primary_mascot, private.save_goals, private.complete_onboarding,
  public.set_primary_mascot, public.save_goals, public.complete_onboarding
  to authenticated;
