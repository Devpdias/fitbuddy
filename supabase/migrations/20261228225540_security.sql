-- RLS em todas as tabelas e permissões mínimas por coluna.

alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.user_consents enable row level security;
alter table public.user_goals enable row level security;
alter table public.water_goals enable row level security;
alter table public.body_measurements enable row level security;
alter table public.mascots enable row level security;
alter table public.user_mascots enable row level security;

revoke all on all tables in schema public from anon, authenticated;

create policy "le o proprio perfil" on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "edita o proprio perfil" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
grant select on public.profiles to authenticated;
-- onboarded_at fica de fora: só complete_onboarding pode definir.
grant update (display_name, birth_date, sex, gender_identity, height_cm, activity_level, goal, timezone)
  on public.profiles to authenticated;

create policy "le as proprias preferencias" on public.user_preferences for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "edita as proprias preferencias" on public.user_preferences for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
grant select on public.user_preferences to authenticated;
grant update (show_calories, sounds_and_haptics, reduce_motion, buddy_tips, dietary_preferences)
  on public.user_preferences to authenticated;

create policy "le os proprios aceites" on public.user_consents for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.user_consents to authenticated;

-- Metas são gravadas por save_goals, que define a data no fuso do usuário.
create policy "le as proprias metas" on public.user_goals for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.user_goals to authenticated;
create policy "le as proprias metas de agua" on public.water_goals for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.water_goals to authenticated;

create policy "le as proprias medidas" on public.body_measurements for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "cria as proprias medidas" on public.body_measurements for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "edita as proprias medidas" on public.body_measurements for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "apaga as proprias medidas" on public.body_measurements for delete to authenticated
  using ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.body_measurements to authenticated;

create policy "catalogo de mascotes" on public.mascots for select to authenticated using (true);
grant select on public.mascots to authenticated;

-- Desbloqueio e troca de principal passam por funções do servidor.
create policy "le os proprios mascotes" on public.user_mascots for select to authenticated
  using ((select auth.uid()) = user_id);
grant select on public.user_mascots to authenticated;
