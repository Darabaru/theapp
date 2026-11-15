-- Daily deletion of cases 90 days after verification. The job runs as postgres.
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create function private.purge_due_registrations()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_count integer; v_ids uuid[];
begin
  select array_agg(r.id) into v_ids from public.registration_cases r
  where r.retention_due_at <= now() and r.status = 'verified';
  if v_ids is null then return 0; end if;
  select array_length(v_ids, 1) into v_count;
  delete from public.audit_events where object_type = 'registration' and object_id = any(v_ids);
  delete from public.field_reports where task_id in (
    select id from public.kader_tasks where registration_id = any(v_ids));
  delete from public.kader_tasks where registration_id = any(v_ids);
  delete from public.registration_cases where id = any(v_ids);
  return v_count;
end;
$$;
revoke all on function private.purge_due_registrations() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('darabaru-delete-closed-cases', '15 2 * * *',
  'select private.purge_due_registrations()');
