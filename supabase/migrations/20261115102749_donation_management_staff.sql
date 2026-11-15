-- Donation Management System: append-only operational evidence for staff.
create schema if not exists dms_private;

create table if not exists dms_private.owners (
  user_id uuid primary key references auth.users(id)
);
-- Initial DaraBaru admin account. No other staff member can change program terms.
insert into dms_private.owners(user_id)
select id from auth.users where id = 'd2760e21-8ddb-4478-9467-62754b7c63e8'
on conflict do nothing;

create function dms_private.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select (select auth.uid()) is not null
    and (select auth.jwt()->>'aal') = 'aal2'
    and exists (
      select 1 from public.account_roles r
      where r.user_id = (select auth.uid()) and r.role_code = 'admin' and r.revoked_at is null
    );
$$;
create function dms_private.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select dms_private.is_staff() and exists (
    select 1 from dms_private.owners o where o.user_id = (select auth.uid())
  );
$$;
create function dms_private.is_kader(p_user_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_roles r
    where r.user_id = p_user_id and r.role_code = 'kader' and r.revoked_at is null);
$$;
revoke all on schema dms_private from public;
grant usage on schema dms_private to authenticated;
revoke all on function dms_private.is_staff(), dms_private.is_owner(), dms_private.is_kader(uuid) from public;
grant execute on function dms_private.is_staff(), dms_private.is_owner(), dms_private.is_kader(uuid) to authenticated;

create table public.dms_campaigns (
  id uuid primary key default gen_random_uuid(),
  program_id uuid unique references public.programs(id) on delete restrict,
  title text not null check (length(btrim(title)) between 4 and 200),
  donor_name text not null check (length(btrim(donor_name)) between 2 and 160),
  area_code text not null references public.service_areas(code),
  fulfillment_mode text not null check (fulfillment_mode in ('managed', 'self_handled')),
  package_name text not null check (length(btrim(package_name)) between 3 and 200),
  quota integer not null check (quota > 0),
  budget_amount numeric(14,2) not null default 0 check (budget_amount >= 0),
  start_on date not null,
  end_on date not null,
  voucher_days integer not null default 21 check (voucher_days between 1 and 90),
  intake_note text not null default '',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (end_on >= start_on)
);

create function dms_private.check_campaign()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then new.created_at := now(); end if;
  if tg_op = 'INSERT' and new.start_on < (now() at time zone 'Asia/Jakarta')::date + 7 then
    raise exception 'Tanggal mulai harus minimal H+7 dari pendaftaran program';
  end if;
  if tg_op = 'UPDATE' and new.created_by <> old.created_by then
    raise exception 'Pembuat berkas tidak boleh diganti';
  end if;
  if tg_op = 'UPDATE' and exists (
    select 1 from public.dms_entries where campaign_id = old.id and kind = 'report_issued'
  ) then
    raise exception 'Program telah ditutup dengan LPJ';
  end if;
  return new;
end;
$$;
create trigger dms_campaign_guard before insert or update on public.dms_campaigns
for each row execute function dms_private.check_campaign();

create table public.dms_entries (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.dms_campaigns(id) on delete restrict,
  kind text not null check (kind in (
    'review_approved','review_returned','funding_confirmed','purchase_order','supplier_payment',
    'goods_received','dispatch','pos_received','handed_over','disposition',
    'adjustment_in','adjustment_out','report_issued'
  )),
  quantity integer check (quantity > 0),
  location_name text,
  party_name text,
  reference_no text,
  amount numeric(14,2) check (amount >= 0),
  attachment_path text,
  note text not null check (length(btrim(note)) between 3 and 1000),
  actor_user_id uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  check (
    (kind in ('purchase_order','goods_received','dispatch','pos_received','handed_over','disposition','adjustment_in','adjustment_out') and quantity is not null)
    or (kind not in ('purchase_order','goods_received','dispatch','pos_received','handed_over','disposition','adjustment_in','adjustment_out') and quantity is null)
  ),
  check (kind not in ('dispatch','pos_received','handed_over','disposition') or length(btrim(coalesce(location_name,''))) >= 2),
  check (kind <> 'purchase_order' or (length(btrim(coalesce(party_name,''))) >= 2 and amount is not null and reference_no is not null)),
  check (kind <> 'supplier_payment' or (amount is not null and reference_no is not null and attachment_path is not null)),
  check (kind <> 'disposition' or (length(btrim(coalesce(party_name,''))) >= 2 and reference_no is not null))
);
create index dms_entries_campaign_idx on public.dms_entries(campaign_id, created_at, id);

-- Lock the campaign row before stock checks so concurrent writers cannot overspend stock.
create function dms_private.check_entry()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_campaign public.dms_campaigns%rowtype;
  v_received integer;
  v_dispatched integer;
  v_pos_received integer;
  v_pos_used integer;
begin
  new.created_at := now();
  select * into v_campaign from public.dms_campaigns where id = new.campaign_id for update;
  if not found then raise exception 'Program tidak ditemukan'; end if;
  if new.actor_user_id <> auth.uid() then raise exception 'Petugas tidak sesuai sesi'; end if;
  if new.kind in ('adjustment_in','adjustment_out') and not dms_private.is_owner() then
    raise exception 'Penyesuaian stok hanya dapat dilakukan pemilik';
  end if;
  if new.kind = 'goods_received' and new.attachment_path is null then
    raise exception 'Bukti penerimaan barang wajib diunggah';
  end if;
  if new.kind = 'dispatch' and not exists (
    select 1 from public.dms_entries where campaign_id = new.campaign_id and kind = 'review_approved'
  ) then
    raise exception 'Kajian program harus disetujui sebelum surat jalan';
  end if;
  if exists(select 1 from public.dms_entries where campaign_id = new.campaign_id and kind = 'report_issued') then
    raise exception 'LPJ telah terbit; catatan program dibekukan';
  end if;
  select
    coalesce(sum(quantity) filter (where kind in ('goods_received','adjustment_in')),0),
    coalesce(sum(quantity) filter (where kind in ('dispatch','adjustment_out')),0)
  into v_received, v_dispatched
  from public.dms_entries where campaign_id = new.campaign_id;
  if new.kind in ('dispatch','adjustment_out') and new.quantity > v_received - v_dispatched then
    raise exception 'Stok gudang tidak mencukupi';
  end if;
  if new.kind in ('pos_received','handed_over','disposition') then
    select
      coalesce(sum(quantity) filter (where kind = 'dispatch'),0),
      coalesce(sum(quantity) filter (where kind = 'pos_received'),0),
      coalesce(sum(quantity) filter (where kind in ('handed_over','disposition')),0)
    into v_dispatched, v_pos_received, v_pos_used
    from public.dms_entries
    where campaign_id = new.campaign_id and location_name = new.location_name;
    if new.kind = 'pos_received' and new.quantity > v_dispatched - v_pos_received then
      raise exception 'Jumlah diterima pos melebihi surat jalan';
    end if;
    if new.kind in ('handed_over','disposition') and new.quantity > v_pos_received - v_pos_used then
      raise exception 'Stok fisik di pos tidak mencukupi';
    end if;
  end if;
  if new.kind = 'disposition' and (now() at time zone 'Asia/Jakarta')::date <= v_campaign.end_on + v_campaign.voucher_days then
    raise exception 'Disposisi menunggu seluruh masa voucher berakhir';
  end if;
  if new.kind = 'report_issued' then
    new.reference_no := 'DB/LPJ/' || to_char(now() at time zone 'Asia/Jakarta','YYYY') || '/' || upper(substr(replace(new.campaign_id::text,'-',''),1,8));
    if not exists(select 1 from public.dms_entries where campaign_id = new.campaign_id and kind = 'review_approved') then
      raise exception 'Kajian program belum disetujui';
    end if;
    if (now() at time zone 'Asia/Jakarta')::date <= v_campaign.end_on + v_campaign.voucher_days then
      raise exception 'LPJ menunggu seluruh masa voucher berakhir';
    end if;
    if (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind = 'dispatch') <>
      (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind = 'pos_received') then
      raise exception 'Selesaikan penerimaan seluruh surat jalan sebelum LPJ';
    end if;
    if (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind = 'pos_received') <
      (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind in ('handed_over','disposition')) then
      raise exception 'Selisih stok pos harus diselesaikan sebelum LPJ';
    end if;
    if (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind = 'pos_received') <>
      (select coalesce(sum(quantity),0) from public.dms_entries
      where campaign_id = new.campaign_id and kind in ('handed_over','disposition')) then
      raise exception 'Disposisikan sisa paket pos sebelum LPJ';
    end if;
  end if;
  return new;
end;
$$;
create trigger dms_entry_guard before insert on public.dms_entries
for each row execute function dms_private.check_entry();

create table public.dms_kader_assignments (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.dms_campaigns(id) on delete restrict,
  kader_user_id uuid not null references auth.users(id),
  duty_code text not null unique default ('KDR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),
  location_name text not null check (length(btrim(location_name)) >= 2),
  duty_on date not null,
  instructions text not null check (length(btrim(instructions)) between 3 and 1000),
  assigned_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (campaign_id, kader_user_id, location_name, duty_on)
);

create function dms_private.stamp_assignment()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.created_at := now();
  new.duty_code := 'KDR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  return new;
end;
$$;
create trigger dms_assignment_stamp before insert on public.dms_kader_assignments
for each row execute function dms_private.stamp_assignment();

alter table public.dms_campaigns enable row level security;
alter table public.dms_entries enable row level security;
alter table public.dms_kader_assignments enable row level security;
revoke all on public.dms_campaigns, public.dms_entries, public.dms_kader_assignments from anon, authenticated;
grant select, insert on public.dms_campaigns, public.dms_entries, public.dms_kader_assignments to authenticated;
grant update on public.dms_campaigns to authenticated;

create policy dms_campaign_read on public.dms_campaigns for select to authenticated
using ((select dms_private.is_staff()));
create policy dms_campaign_create on public.dms_campaigns for insert to authenticated
with check ((select dms_private.is_staff()) and created_by = (select auth.uid()));
create policy dms_campaign_owner_update on public.dms_campaigns for update to authenticated
using ((select dms_private.is_owner()))
with check ((select dms_private.is_owner()));
create policy dms_entry_read on public.dms_entries for select to authenticated
using ((select dms_private.is_staff()));
create policy dms_entry_create on public.dms_entries for insert to authenticated
with check ((select dms_private.is_staff()) and actor_user_id = (select auth.uid())
  and (kind not in ('adjustment_in','adjustment_out') or (select dms_private.is_owner())));
create policy dms_assignment_read on public.dms_kader_assignments for select to authenticated
using ((select dms_private.is_staff()) or kader_user_id = (select auth.uid()));
create policy dms_assignment_create on public.dms_kader_assignments for insert to authenticated
with check ((select dms_private.is_staff()) and assigned_by = (select auth.uid())
  and dms_private.is_kader(kader_user_id));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('dms-evidence','dms-evidence',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy dms_evidence_insert on storage.objects for insert to authenticated
with check (bucket_id = 'dms-evidence' and (select dms_private.is_staff()));
create policy dms_evidence_read on storage.objects for select to authenticated
using (bucket_id = 'dms-evidence' and (select dms_private.is_staff()));
create policy dms_evidence_delete on storage.objects for delete to authenticated
using (bucket_id = 'dms-evidence' and (select dms_private.is_staff()) and owner_id = (select auth.uid())::text);
