-- Fase 2B: catálogo de alimentos, busca e alimentos próprios.

create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

-- Nutrientes por 100 da unidade base. Nulo = sem informação.
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  preparation text,
  category text,
  base_unit text not null check (base_unit in ('g', 'ml')),
  kcal numeric(6, 1) check (kcal between 0 and 900),
  protein_g numeric(5, 2),
  carbs_g numeric(5, 2),
  fat_g numeric(5, 2),
  source text not null check (source in ('taco', 'usda', 'user')),
  source_code text,
  owner_id uuid references public.profiles (id) on delete cascade,
  search_text text not null, -- mantido por trigger
  is_common boolean not null default false, -- o que mais se come no dia a dia: aparece antes na busca
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (source, source_code),
  constraint only_user_foods_have_owner check ((source = 'user') = (owner_id is not null)),
  -- 100 ml podem pesar mais de 100 g.
  constraint macros_in_range check (
    least(protein_g, carbs_g, fat_g) >= 0
    and greatest(protein_g, carbs_g, fat_g) <= case base_unit when 'g' then 100 else 150 end
  )
);
create index foods_owner_idx on public.foods (owner_id) where owner_id is not null;
create index foods_search_idx on public.foods using gin (search_text extensions.gin_trgm_ops);
create trigger foods_updated_at before update on public.foods
  for each row execute function private.set_updated_at();

create table public.food_aliases (
  food_id uuid not null references public.foods (id) on delete cascade,
  alias text not null check (btrim(alias) <> ''),
  primary key (food_id, alias)
);

create table public.food_servings (
  id uuid primary key default gen_random_uuid(),
  food_id uuid not null references public.foods (id) on delete cascade,
  label text not null check (btrim(label) <> ''),
  amount numeric(6, 1) not null check (amount > 0),
  position smallint not null default 0 check (position >= 0), -- da mais usual para a menos usual
  source text not null,
  unique (food_id, label)
);

-- ----------------------------------------------------------------- busca
-- Minúsculas, sem acento, pontuação vira espaço. O resultado nunca tem curingas do LIKE.
create function private.normalize_text(p_text text)
returns text language sql stable set search_path = '' as $$
  select btrim(regexp_replace(
    lower(extensions.unaccent('extensions.unaccent', normalize(p_text, NFC))), '[^a-z0-9]+', ' ', 'g'))
$$;

-- A barra separa nome, preparo e outros nomes: a busca nunca contém barra, então não casa entre dois deles.
create function private.set_food_search_text()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.search_text := concat_ws('|',
    private.normalize_text(new.name),
    private.normalize_text(new.preparation),
    (select string_agg(private.normalize_text(a.alias), '|' order by a.alias)
     from public.food_aliases a where a.food_id = new.id));
  return new;
end $$;

create trigger foods_search_text before insert or update of name, preparation, search_text on public.foods
  for each row execute function private.set_food_search_text();

create function private.refresh_food_search_text()
returns trigger language plpgsql set search_path = '' as $$
begin
  -- Tocar na coluna dispara foods_search_text, que refaz o valor.
  update public.foods set search_text = '' where id in (old.food_id, new.food_id);
  return null;
end $$;

create trigger food_aliases_search_text after insert or update or delete on public.food_aliases
  for each row execute function private.refresh_food_search_text();

-- Roda com privilégio porque o app não lê search_text: a visibilidade é conferida aqui.
create function private.search_foods(p_query text, p_limit int)
returns table (
  id uuid, name text, preparation text, base_unit text,
  kcal numeric, protein_g numeric, carbs_g numeric, fat_g numeric, source text, servings jsonb
) language plpgsql stable security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  -- Sem o "s" final das palavras de 3 letras ou mais: "bananas" acha banana.
  v_query text := regexp_replace(private.normalize_text(left(p_query, 100)), '([a-z0-9]{2})s\M', '\1', 'g');
  v_words text[] := string_to_array(v_query, ' ');
  v_kept text[] := array(
    select w from unnest(v_words) w where w not in ('de', 'da', 'do', 'com', 'e')
  );
  v_patterns text[];
  v_whole_words text[];
begin
  if v_query is null or char_length(replace(v_query, ' ', '')) < 2 then
    return;
  end if;
  if cardinality(v_kept) > 0 then
    v_words := v_kept;
  end if;
  v_patterns := array(select '%' || w || '%' from unnest(v_words) w order by char_length(w) desc);
  -- As palavras só têm letras e números, então nada nelas vira comando da expressão.
  v_whole_words := array(select '\m' || w || 's?\M' from unnest(v_words) w);

  return query
  select f.id, f.name, f.preparation, f.base_unit, f.kcal, f.protein_g, f.carbs_g, f.fat_g, f.source,
    coalesce((
      select jsonb_agg(jsonb_build_object('label', s.label, 'amount', s.amount) order by s.position, s.label)
      from public.food_servings s where s.food_id = f.id
    ), '[]'::jsonb)
  from public.foods f
  where f.archived_at is null
    and (f.owner_id is null or f.owner_id = v_user)
    and f.search_text like v_patterns[1] -- a maior palavra; o índice não atende LIKE ALL
    and f.search_text like all (v_patterns)
  order by
    f.search_text ~ all (v_whole_words) desc, -- palavras completas antes de pedaços: "ata" não é batata
    (f.is_common or f.owner_id is not null) desc,
    starts_with(f.search_text, v_query) desc,
    extensions.similarity(split_part(f.search_text, '|', 1), v_query) desc,
    f.name, f.preparation, f.id
  limit least(greatest(coalesce(p_limit, 30), 1), 50);
end $$;

-- ------------------------------------------------------ alimento próprio
-- Recebe os valores da porção e grava por 100. Pode ser repetida com o mesmo ID.
create function private.save_food(
  p_id uuid, p_name text, p_serving_amount numeric, p_base_unit text, p_kcal numeric,
  p_protein_g numeric, p_carbs_g numeric, p_fat_g numeric
) returns void language plpgsql security definer set search_path = '' as $$
declare
  v_user uuid := private.require_user();
  v_name text := btrim(p_name);
  v_max_macro int := case p_base_unit when 'g' then 100 when 'ml' then 150 end;
  v_kcal numeric;
  v_protein numeric;
  v_carbs numeric;
  v_fat numeric;
begin
  if num_nulls(p_id, v_name, p_serving_amount, v_max_macro, p_kcal) > 0
    or char_length(v_name) > 120
    or private.normalize_text(v_name) = '' -- sem letra nem número, a busca nunca acharia
    or p_serving_amount <= 0 or p_serving_amount > 5000
  then
    raise exception 'invalid_food' using errcode = '22023';
  end if;

  v_kcal := p_kcal * 100 / p_serving_amount;
  v_protein := p_protein_g * 100 / p_serving_amount;
  v_carbs := p_carbs_g * 100 / p_serving_amount;
  v_fat := p_fat_g * 100 / p_serving_amount;
  -- least e greatest ignoram nulos: macro vazio não é conferido.
  if v_kcal not between 0 and 900
    or least(v_protein, v_carbs, v_fat) < 0
    or greatest(v_protein, v_carbs, v_fat) > v_max_macro
  then
    raise exception 'invalid_food' using errcode = '22023';
  end if;

  insert into public.foods as f (id, name, base_unit, kcal, protein_g, carbs_g, fat_g, source, owner_id)
  values (p_id, v_name, p_base_unit, v_kcal, v_protein, v_carbs, v_fat, 'user', v_user)
  on conflict (id) do update set
    name = excluded.name, base_unit = excluded.base_unit, kcal = excluded.kcal,
    protein_g = excluded.protein_g, carbs_g = excluded.carbs_g, fat_g = excluded.fat_g
  where f.owner_id = v_user and f.archived_at is null;
  if not found then
    raise exception 'food_not_found' using errcode = '22023';
  end if;
end $$;

create function private.archive_food(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_user uuid := private.require_user();
begin
  update public.foods set archived_at = coalesce(archived_at, now()) where id = p_id and owner_id = v_user;
  if not found then
    raise exception 'food_not_found' using errcode = '22023';
  end if;
end $$;

-- Entradas públicas: sem privilégio próprio, só repassam para o esquema privado.
create function public.search_foods(p_query text, p_limit int default 30)
returns table (
  id uuid, name text, preparation text, base_unit text,
  kcal numeric, protein_g numeric, carbs_g numeric, fat_g numeric, source text, servings jsonb
) language sql stable set search_path = '' as $$
  select * from private.search_foods(p_query, p_limit)
$$;

create function public.save_food(
  p_id uuid, p_name text, p_serving_amount numeric, p_base_unit text, p_kcal numeric,
  p_protein_g numeric default null, p_carbs_g numeric default null, p_fat_g numeric default null
) returns void language sql set search_path = '' as $$
  select private.save_food(p_id, p_name, p_serving_amount, p_base_unit, p_kcal, p_protein_g, p_carbs_g, p_fat_g)
$$;

create function public.archive_food(p_id uuid)
returns void language sql set search_path = '' as $$
  select private.archive_food(p_id)
$$;

-- ------------------------------------------------------------ permissões
alter table public.foods enable row level security;
alter table public.food_aliases enable row level security;
alter table public.food_servings enable row level security;

revoke all on public.foods, public.food_aliases, public.food_servings from anon, authenticated;

create policy "le o catalogo e os proprios alimentos" on public.foods for select to authenticated
  using (owner_id is null or owner_id = (select auth.uid()));
-- search_text e is_common ficam de fora: só a busca usa.
grant select (id, name, preparation, category, base_unit, kcal, protein_g, carbs_g, fat_g,
  source, source_code, owner_id, archived_at, created_at, updated_at) on public.foods to authenticated;

-- A consulta a foods já passa pela política acima.
create policy "le outros nomes dos alimentos visiveis" on public.food_aliases for select to authenticated
  using (exists (select 1 from public.foods f where f.id = food_id));
grant select on public.food_aliases to authenticated;
create policy "le medidas dos alimentos visiveis" on public.food_servings for select to authenticated
  using (exists (select 1 from public.foods f where f.id = food_id));
grant select on public.food_servings to authenticated;

revoke execute on function
  private.normalize_text, private.set_food_search_text, private.refresh_food_search_text,
  private.search_foods, private.save_food, private.archive_food,
  public.search_foods, public.save_food, public.archive_food
  from public, anon, authenticated;
grant execute on function
  private.search_foods, private.save_food, private.archive_food,
  public.search_foods, public.save_food, public.archive_food
  to authenticated;
