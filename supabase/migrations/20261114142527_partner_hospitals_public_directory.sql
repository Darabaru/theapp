-- The hospital directory is public, but inactive entries must stay hidden.
alter table public.verified_partner_hospitals enable row level security;

drop policy if exists verified_partner_hospitals_active_read on public.verified_partner_hospitals;
create policy verified_partner_hospitals_active_read
on public.verified_partner_hospitals
for select
to anon, authenticated
using (is_active = true);

revoke references, trigger on public.verified_partner_hospitals from anon, authenticated;
