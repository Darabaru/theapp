-- Restore with psql on a fresh Supabase PostgreSQL 17 database.
\set ON_ERROR_STOP on
begin;
-- public exists on a fresh database. The snapshot creates the application tables here.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;
\ir application.sql
\ir masters.sql
insert into private.identity_key(secret) values(encode(extensions.gen_random_bytes(32),'hex'));
create trigger on_auth_user_created_citizen_role after insert on auth.users for each row execute function public.handle_new_user_citizen_role();
create trigger protect_identity_metadata before update of raw_user_meta_data on auth.users for each row execute function private.capture_legacy_identity();
\ir versions.sql
commit;

