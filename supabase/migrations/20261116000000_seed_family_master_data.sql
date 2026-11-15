-- Migration: Seed master database records for Ruang Keluarga
-- Covers: Fitur Kabar Keluarga (Gambar 4) & Papan Kulkas Bersama (Gambar 5)

do $$
declare
  r record;
  v_user_id uuid;
begin
  for r in select id, primary_owner_user_id from public.households where status <> 'archived' loop
    v_user_id := coalesce(r.primary_owner_user_id, (select id from auth.users order by created_at limit 1));
    if v_user_id is not null then
      -- 1. Master Notes untuk Papan Kulkas (Gambar 5)
      if (select count(*) from public.family_notes where household_id = r.id and archived_at is null) < 3 then
        insert into public.family_notes (household_id, created_by, title, body, color, x, y, width, height, rotation, layer, content_revision)
        values
          (r.id, v_user_id, 'Titip Belanja Sore', 'Tolong belikan sayur bayam, telur 1 kg, dan buah pisang ya.', 'yellow', 24, 25, 220, 220, -2, 1, 1),
          (r.id, v_user_id, 'Jadwal Posyandu Balita', 'Hari Rabu jam 09:00 WIB di Posyandu Melati. Jangan lupa bawa KMS Rayyan!', 'mint', 270, 35, 220, 220, 2, 2, 1),
          (r.id, v_user_id, 'Makan Malam Bersama', 'Hari Sabtu kumpul keluarga di rumah kakek jam 18:30 WIB.', 'pink', 515, 25, 220, 220, -1, 3, 1)
        on conflict do nothing;
      end if;

      -- 2. Master Posts untuk Kabar Keluarga (Gambar 4)
      if (select count(*) from public.family_posts where household_id = r.id and deleted_at is null) < 2 then
        insert into public.family_posts (household_id, created_by, body, revision)
        values
          (r.id, v_user_id, 'Selamat pagi keluarga! Semoga hari ini lancar dan berkah selalu ☀️', 1),
          (r.id, v_user_id, 'Rayyan tadi pagi sudah sarapan bubur ayam habis sepiring, sekarang lagi tidur siang 👶💤', 1)
        on conflict do nothing;
      end if;
    end if;
  end loop;
end $$;
