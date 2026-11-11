alter table public.registration_cases add column photo_consent_at timestamptz;

-- Move the implementation out of the exposed API and require recorded consent.
alter function public.confirm_case_identity(uuid,uuid,text,text,text,text)
  set schema private;
revoke all on function private.confirm_case_identity(uuid,uuid,text,text,text,text)
  from public, anon, authenticated;

create function public.confirm_case_identity(p_token uuid, p_photo_id uuid,
  p_full_name text, p_guardian_name text, p_contact_phone text,
  p_visit_address text, p_photo_consent boolean) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_case uuid;
begin
  if p_photo_consent is distinct from true then
    raise exception 'Photo consent required' using errcode='22023'; end if;
  v_case := private.confirm_case_identity(p_token,p_photo_id,p_full_name,
    p_guardian_name,p_contact_phone,p_visit_address);
  update public.registration_cases set photo_consent_at=now() where id=v_case;
  return v_case;
end;
$$;
revoke all on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean)
  from public, anon, authenticated;
grant execute on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean)
  to authenticated;

create function private.clear_identity_after_correction()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.status='needs_correction' and new.status='pending' then
    new.identity_confirmed_at:=null;
    new.identity_confirmed_by:=null;
    new.identity_photo_id:=null;
    new.photo_consent_at:=null;
  end if;
  return new;
end;
$$;
create trigger clear_identity_after_correction before update on public.registration_cases
for each row execute function private.clear_identity_after_correction();

-- Clear the case's photo reference before deleting its task and proof photo.
create or replace function private.purge_due_registrations()
returns integer
language plpgsql security definer set search_path = ''
as $$
declare v_count integer; v_ids uuid[];
begin
  select array_agg(r.id) into v_ids from public.registration_cases r
  where r.retention_due_at <= now() and r.status = 'verified';
  if v_ids is null then return 0; end if;
  select array_length(v_ids, 1) into v_count;
  update public.registration_cases set identity_photo_id=null where id=any(v_ids);
  delete from public.audit_events where object_type='registration' and object_id=any(v_ids);
  delete from public.field_reports where task_id in (
    select id from public.kader_tasks where registration_id=any(v_ids));
  delete from public.kader_tasks where registration_id=any(v_ids);
  delete from public.registration_cases where id=any(v_ids);
  return v_count;
end;
$$;

drop function public.delete_due_registrations();

insert into public.privacy_notices(version,title,body,published_at) values
('2026-11-11-v2','Pemberitahuan privasi pendaftaran dan verifikasi DaraBaru',
 $notice$
DaraBaru mengelola data akun dan pendaftaran untuk menghubungi warga, menugaskan kader, memeriksa identitas secara langsung, mencatat kunjungan, dan memutuskan status verifikasi. Layanan awal tersedia di Cipondoh Indah, Kota Tangerang.
Kami meminta nama, telepon, alamat kunjungan, dan wilayah. Jika pendaftaran untuk anak, orang tua atau wali memberikan namanya. Kader memeriksa KTP secara langsung tanpa menyalin NIK atau memotret KTP. Kader mengambil satu foto bersama warga atau wali setelah mendapatkan persetujuan dan memindai QR sementara dari akun warga. QR berlaku 10 menit dan satu kali pakai. Perubahan data oleh kader dicatat bersama waktu dan akun petugas.
Data kasus dapat dilihat pemilik akun, kader yang ditugaskan, dan tim DaraBaru yang berwenang. Foto tersimpan privat dan hanya tim DaraBaru yang berwenang dapat melihatnya. Akun petugas memerlukan verifikasi dua langkah. Supabase memproses penyimpanan serta autentikasi dan Cloudflare menyajikan aplikasi.
Pendaftaran anak harus diajukan oleh orang tua atau wali yang berwenang. Foto bersama dan pemeriksaan identitas dilakukan saat warga atau wali hadir. Tidak ada pencocokan wajah otomatis atau keputusan otomatis dari foto.
Kasus yang telah diverifikasi ditutup. Data kasus, jejak perubahan, laporan, dan foto dihapus oleh proses harian setelah 90 hari dari penutupan. Kasus yang belum ditutup tetap disimpan selama proses berlangsung dan akan ditinjau oleh tim. Akun autentikasi dapat tetap ada hingga pemilik meminta penghapusan akun.
Anda dapat meminta akses, perbaikan, atau penghapusan data melalui madspacecompany@gmail.com. Permintaan penghapusan kasus yang masih diproses akan ditinjau sesuai kebutuhan layanan dan kewajiban yang berlaku.
 $notice$,now());
