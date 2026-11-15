-- Run in a fresh Supabase environment after restoring the application schema.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('darabaru-delete-closed-cases','15 2 * * *','select private.purge_due_registrations()');
