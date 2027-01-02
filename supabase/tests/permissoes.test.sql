-- Toda função nova precisa de um revoke explícito: o privilégio padrão do esquema
-- não tira o EXECUTE que o Postgres dá a PUBLIC.
begin;
create extension if not exists pgtap with schema extensions;
select plan(1);

select is_empty(
  $$ select p.oid::regprocedure::text
     from pg_proc p
     where p.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and has_function_privilege('anon', p.oid, 'execute') $$,
  'nenhuma função pode ser executada sem login'
);

select * from finish();
rollback;
