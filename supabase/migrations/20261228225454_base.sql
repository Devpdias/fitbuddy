-- Fase 1: funções de apoio, perfil, metas, medidas e mascotes.

-- Esquema fora da API: guarda funções com privilégio elevado.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Funções novas não ficam executáveis por qualquer pessoa.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

create function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------- perfil
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 60),
  birth_date date,
  sex text check (sex in ('female', 'male')),
  gender_identity text check (char_length(gender_identity) <= 60),
  height_cm numeric(4, 1) check (height_cm between 100 and 250),
  activity_level text check (activity_level in ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  goal text check (goal in ('lose_weight', 'maintain', 'gain_muscle', 'build_habits', 'care_health')),
  timezone text not null default 'America/Sao_Paulo',
  onboarded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint onboarded_profile_is_complete check (
    onboarded_at is null
    or num_nulls(birth_date, sex, height_cm, activity_level, goal) = 0
  )
);

-- As fórmulas de energia valem para adultos.
create function private.validate_profile()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.birth_date is not null and (
    new.birth_date > (current_date - interval '18 years')::date
    or new.birth_date < (current_date - interval '120 years')::date
  ) then
    raise exception 'birth_date_out_of_range' using errcode = '22023';
  end if;
  begin
    perform now() at time zone new.timezone;
  exception when others then
    raise exception 'invalid_timezone' using errcode = '22023';
  end;
  return new;
end $$;

create trigger profiles_validate before insert or update of birth_date, timezone on public.profiles
  for each row execute function private.validate_profile();
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

create table public.user_preferences (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  show_calories boolean not null default true,
  sounds_and_haptics boolean not null default true,
  reduce_motion boolean not null default false,
  buddy_tips boolean not null default true,
  dietary_preferences text[] not null default '{}' check (
    dietary_preferences <@ array['vegetarian', 'vegan', 'lactose_free', 'gluten_free']::text[]
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger user_preferences_updated_at before update on public.user_preferences
  for each row execute function private.set_updated_at();

create table public.user_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  document text not null check (document in ('terms', 'privacy')),
  version text not null check (char_length(version) between 1 and 40),
  accepted_at timestamptz not null default now(),
  unique (user_id, document, version)
);

-- ----------------------------------------------------------------- metas
create table public.user_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  valid_from date not null,
  calories_kcal integer not null check (calories_kcal between 1200 and 4500),
  protein_g integer not null check (protein_g between 0 and 250),
  carbs_g integer not null check (carbs_g between 0 and 1200),
  fat_g integer not null check (fat_g between 0 and 400),
  workouts_per_week smallint not null check (workouts_per_week between 1 and 7),
  source text not null check (source in ('suggested', 'manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Também serve de índice para "meta vigente em tal dia".
  unique (user_id, valid_from)
);
create trigger user_goals_updated_at before update on public.user_goals
  for each row execute function private.set_updated_at();

create table public.water_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  valid_from date not null,
  goal_ml integer not null check (goal_ml between 1000 and 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, valid_from)
);
create trigger water_goals_updated_at before update on public.water_goals
  for each row execute function private.set_updated_at();

-- --------------------------------------------------------------- medidas
create table public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  measured_on date not null,
  weight_kg numeric(4, 1) check (weight_kg between 30 and 350),
  waist_cm numeric(4, 1) check (waist_cm between 30 and 250),
  hips_cm numeric(4, 1) check (hips_cm between 30 and 250),
  chest_cm numeric(4, 1) check (chest_cm between 30 and 250),
  arm_cm numeric(4, 1) check (arm_cm between 10 and 100),
  thigh_cm numeric(4, 1) check (thigh_cm between 20 and 150),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, measured_on),
  check (num_nonnulls(weight_kg, waist_cm, hips_cm, chest_cm, arm_cm, thigh_cm) > 0)
);
create trigger body_measurements_updated_at before update on public.body_measurements
  for each row execute function private.set_updated_at();

-- -------------------------------------------------------------- mascotes
create table public.mascots (
  id text primary key check (id ~ '^[a-z_]+$'),
  name text not null,
  role text not null,
  description text not null,
  unlock_level smallint check (unlock_level > 1), -- nulo = disponível desde o início
  sort_order smallint not null unique
);

insert into public.mascots (id, name, role, description, unlock_level, sort_order) values
  ('miau', 'Miau', 'Treinador', 'Animado, competitivo com ele mesmo e cheio de energia.', null, 1),
  ('nino', 'Nino', 'Nutricionista', 'Calmo e curioso. Adora descobrir receitas coloridas.', null, 2),
  ('pipo', 'Pipo', 'Hidratação', 'Tranquilão. Lembra da água sem pressão nenhuma.', null, 3),
  ('balu', 'Balu', 'Campeão', 'Coração enorme. Guarda cada conquista sua com carinho.', 8, 4);

create table public.user_mascots (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mascot_id text not null references public.mascots (id) on update cascade,
  is_primary boolean not null default false,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, mascot_id)
);
create index user_mascots_mascot_idx on public.user_mascots (mascot_id);
create unique index user_mascots_one_primary on public.user_mascots (user_id) where is_primary;
