-- Access required by the donor, citizen, and kader frontends. Keep the original DDL intact.
insert into public.ref_donation_categories(category_code,category_name,description) values
  ('pangan','Pangan','Bantuan kebutuhan pangan'),
  ('kesehatan','Kesehatan','Bantuan layanan kesehatan'),
  ('pendidikan','Pendidikan','Bantuan pendidikan')
on conflict (category_code) do nothing;

insert into public.ref_distribution_points(point_code,point_name,point_type,provinsi,kota_kabupaten,kecamatan,kelurahan,rw,rt,address_detail,latitude,longitude)
select p.code,p.name,'posyandu','BANTEN',upper(p.city),upper(p.district),upper(p.subdistrict),p.rw,p.rt,p.address,p.latitude,p.longitude
from public.posyandu_units p
where p.status='verified' and p.latitude is not null and p.longitude is not null and p.code is not null and p.rw is not null and p.address is not null
on conflict (point_code) do nothing;

grant select, insert, update on public.donors_profiles, public.donor_campaigns, public.donor_ad_sets, public.donor_ad_creatives, public.donor_ad_quizzes to authenticated;
grant delete on public.donor_campaigns to authenticated;
grant select on public.donor_financial_ledger, public.donor_kader_assignments, public.citizen_vouchers, public.citizen_quiz_attempts, public.ref_distribution_points, public.ref_donation_categories to authenticated;
grant select, insert on public.citizen_satisfaction_surveys to authenticated;

create policy "Citizens read active donor campaigns" on public.donor_campaigns for select to authenticated using (status = 'active');
create policy "Donors create own campaigns" on public.donor_campaigns for insert to authenticated with check (exists (select 1 from public.donors_profiles p where p.id=donor_id and p.citizen_user_id=auth.uid()));
create policy "Donors delete own drafts" on public.donor_campaigns for delete to authenticated using (status='draft' and exists (select 1 from public.donors_profiles p where p.id=donor_id and p.citizen_user_id=auth.uid()));
create policy "Donors read own ad sets and citizens read active ad sets" on public.donor_ad_sets for select to authenticated using (exists (select 1 from public.donor_campaigns c where c.id=campaign_id and (c.status='active' or exists (select 1 from public.donors_profiles p where p.id=c.donor_id and p.citizen_user_id=auth.uid()))));
create policy "Donors insert own ad sets" on public.donor_ad_sets for insert to authenticated with check (exists (select 1 from public.donor_campaigns c join public.donors_profiles p on p.id=c.donor_id where c.id=campaign_id and c.status='draft' and p.citizen_user_id=auth.uid()));
create policy "Read published or own creatives" on public.donor_ad_creatives for select to authenticated using (exists (select 1 from public.donor_campaigns c where c.id=campaign_id and (c.status='active' or exists (select 1 from public.donors_profiles p where p.id=c.donor_id and p.citizen_user_id=auth.uid()))));
create policy "Donors insert own creatives" on public.donor_ad_creatives for insert to authenticated with check (exists (select 1 from public.donor_campaigns c join public.donors_profiles p on p.id=c.donor_id where c.id=campaign_id and c.status='draft' and p.citizen_user_id=auth.uid()));
create policy "Read published or own quizzes" on public.donor_ad_quizzes for select to authenticated using (exists (select 1 from public.donor_campaigns c where c.id=campaign_id and (c.status='active' or exists (select 1 from public.donors_profiles p where p.id=c.donor_id and p.citizen_user_id=auth.uid()))));
create policy "Donors insert own quizzes" on public.donor_ad_quizzes for insert to authenticated with check (exists (select 1 from public.donor_campaigns c join public.donors_profiles p on p.id=c.donor_id where c.id=campaign_id and c.status='draft' and p.citizen_user_id=auth.uid()));
create policy "Donors read own ledger" on public.donor_financial_ledger for select to authenticated using (exists (select 1 from public.donors_profiles p where p.id=donor_id and p.citizen_user_id=auth.uid()));
create policy "Kader read own assignments" on public.donor_kader_assignments for select to authenticated using (kader_user_id=auth.uid());
create policy "Citizens read own surveys" on public.citizen_satisfaction_surveys for select to authenticated using (exists (select 1 from public.citizen_vouchers v where v.id=voucher_id and v.citizen_user_id=auth.uid()));

alter table public.donor_ad_creatives drop constraint if exists donor_ad_creatives_slide_index_check;
alter table public.donor_ad_creatives add constraint donor_ad_creatives_slide_index_check check (slide_index between 1 and 11);

-- The report never reads auth.users. Every row is constrained by the caller's donor profile.
create or replace view public.v_donor_redemption_reports as
select v.id as voucher_id,v.campaign_id,c.title as campaign_title,ads.ad_set_name,
       'Warga Penerima'::text as masked_citizen_name,
       pt.point_name as distribution_point_name,pt.kecamatan,pt.kelurahan,pt.rw,
       v.status as voucher_status,v.claimed_at,v.redeemed_at,v.expires_at,
       ev.proof_photo_url,ev.distance_to_point_meters,ka.duty_code as verified_by_duty_code,
       cs.rating_emoticon,cs.numeric_score as satisfaction_score,null::varchar(150) as citizen_aspirasi_text
from public.citizen_vouchers v
join public.donor_campaigns c on c.id=v.campaign_id
join public.donor_ad_sets ads on ads.id=v.ad_set_id
join public.ref_distribution_points pt on pt.id=v.point_id
left join public.citizen_redemption_evidences ev on ev.voucher_id=v.id
left join public.donor_kader_assignments ka on ka.id=ev.kader_assignment_id
left join public.citizen_satisfaction_surveys cs on cs.voucher_id=v.id
where exists (select 1 from public.donors_profiles dp where dp.id=c.donor_id and dp.citizen_user_id=auth.uid());
alter view public.v_donor_redemption_reports set (security_barrier=true);
revoke all on public.v_donor_redemption_reports from public,anon;
grant select on public.v_donor_redemption_reports to authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('donor-media','donor-media',true,52428800,array['image/jpeg','image/png','image/webp','video/mp4','video/webm']),
       ('redemption-evidence','redemption-evidence',false,10485760,array['image/jpeg'])
on conflict (id) do nothing;
create policy "Donor uploads own creative media" on storage.objects for insert to authenticated with check (bucket_id='donor-media' and exists (select 1 from public.donors_profiles p where p.id::text=(storage.foldername(name))[1] and p.citizen_user_id=auth.uid()));
create policy "Donor removes own creative media" on storage.objects for delete to authenticated using (bucket_id='donor-media' and exists (select 1 from public.donors_profiles p where p.id::text=(storage.foldername(name))[1] and p.citizen_user_id=auth.uid()));
create policy "Kader uploads live proof" on storage.objects for insert to authenticated with check (bucket_id='redemption-evidence' and (storage.foldername(name))[1]=auth.uid()::text and exists(select 1 from public.donor_kader_assignments a where a.kader_user_id=auth.uid() and a.is_active));
create policy "Kader reads own proof" on storage.objects for select to authenticated using (bucket_id='redemption-evidence' and (storage.foldername(name))[1]=auth.uid()::text);
create policy "Donor reads assigned proof" on storage.objects for select to authenticated using (bucket_id='redemption-evidence' and exists(select 1 from public.v_donor_redemption_reports r where r.proof_photo_url=name));
create policy "Kader removes failed proof" on storage.objects for delete to authenticated using (bucket_id='redemption-evidence' and (storage.foldername(name))[1]=auth.uid()::text);

-- Bind each privileged RPC to the authenticated caller and a real proof object.
CREATE OR REPLACE FUNCTION public.rpc_submit_citizen_quiz_answer(
    p_campaign_id UUID,
    p_quiz_id UUID,
    p_chosen_option CHAR(1),
    p_viewing_seconds INTEGER,
    p_citizen_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_quiz public.donor_ad_quizzes%ROWTYPE;
    v_last_attempt public.citizen_quiz_attempts%ROWTYPE;
    v_next_attempt INTEGER := 1;
    v_is_correct BOOLEAN := FALSE;
    v_lock_until TIMESTAMPTZ := NULL;
BEGIN
    IF auth.uid() IS NULL OR auth.uid() <> p_citizen_user_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses kuis ditolak.');
    END IF;
    -- 1. Validasi Kuis Ada
    SELECT * INTO v_quiz FROM public.donor_ad_quizzes WHERE id = p_quiz_id AND campaign_id = p_campaign_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUIZ_NOT_FOUND', 'message', 'Soal kuis tidak ditemukan.');
    END IF;

    -- 2. Cek Riwayat Upaya Terakhir
    SELECT * INTO v_last_attempt 
    FROM public.citizen_quiz_attempts 
    WHERE campaign_id = p_campaign_id AND quiz_id = p_quiz_id AND citizen_user_id = p_citizen_user_id 
    ORDER BY created_at DESC LIMIT 1;

    IF FOUND THEN
        -- Cek Apakah Sedang Terkunci
        IF v_last_attempt.locked_until IS NOT NULL AND v_last_attempt.locked_until > NOW() THEN
            RETURN jsonb_build_object(
                'success', false, 
                'error_code', 'STILL_LOCKED', 
                'locked_until', v_last_attempt.locked_until,
                'message', 'Tombol terkunci. Silakan simak kembali materi edukasi selama 30 detik.'
            );
        END IF;

        IF v_last_attempt.is_correct THEN
            RETURN jsonb_build_object('success', true, 'already_passed', true, 'message', 'Anda sudah berhasil menyelesaikan kuis ini.');
        END IF;

        IF v_last_attempt.attempt_number >= 3 AND (v_last_attempt.created_at + INTERVAL '24 hours') > NOW() THEN
            RETURN jsonb_build_object(
                'success', false, 
                'error_code', 'MAX_ATTEMPTS_EXCEEDED', 
                'message', 'Batas 3 kali percobaan terlampaui. Anda baru dapat mencoba kembali setelah 24 jam.'
            );
        END IF;

        IF v_last_attempt.attempt_number < 3 THEN
            v_next_attempt := v_last_attempt.attempt_number + 1;
        ELSE
            v_next_attempt := 1; -- Reset setelah 24 jam
        END IF;
    END IF;

    -- 3. Cek Durasi Menyimak Materi (Wajib Minimal 30 Detik)
    IF p_viewing_seconds < 30 THEN
        RETURN jsonb_build_object(
            'success', false, 
            'error_code', 'VIEWING_TOO_SHORT', 
            'message', 'Anda wajib mempelajari materi karosel minimal 30 detik sebelum menjawab kuis.'
        );
    END IF;

    -- 4. Validasi Kunci Jawaban
    IF UPPER(p_chosen_option) = UPPER(v_quiz.correct_option) THEN
        v_is_correct := TRUE;
        v_lock_until := NULL;
    ELSE
        v_is_correct := FALSE;
        IF v_next_attempt < 3 THEN
            -- Kunci ulang 30 detik untuk percobaan berikutnya
            v_lock_until := NOW() + INTERVAL '30 seconds';
        ELSE
            -- Kunci 24 jam jika gagal pada percobaan ke-3
            v_lock_until := NOW() + INTERVAL '24 hours';
        END IF;
    END IF;

    -- 5. Rekam Log Pengerjaan Kuis
    INSERT INTO public.citizen_quiz_attempts (
        campaign_id, quiz_id, citizen_user_id, attempt_number, chosen_option, is_correct, viewing_duration_seconds, locked_until
    ) VALUES (
        p_campaign_id, p_quiz_id, p_citizen_user_id, v_next_attempt, UPPER(p_chosen_option), v_is_correct, p_viewing_seconds, v_lock_until
    );

    IF v_is_correct THEN
        RETURN jsonb_build_object(
            'success', true, 
            'is_correct', true, 
            'attempt_number', v_next_attempt, 
            'message', 'Jawaban tepat! Anda berhak mengklaim voucher bantuan.'
        );
    ELSE
        RETURN jsonb_build_object(
            'success', false, 
            'is_correct', false, 
            'attempt_number', v_next_attempt, 
            'remaining_attempts', (3 - v_next_attempt),
            'locked_until', v_lock_until,
            'message', CASE 
                WHEN v_next_attempt < 3 THEN 'Jawaban belum tepat. Silakan pelajari kembali slide karosel selama 30 detik.'
                ELSE 'Batas 3 kali percobaan terlampaui. Silakan coba kembali besok.'
            END
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.rpc_claim_donor_voucher(
    p_ad_set_id UUID,
    p_citizen_nik_hash VARCHAR,
    p_citizen_kk_hash VARCHAR,
    p_citizen_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_ad_set public.donor_ad_sets%ROWTYPE;
    v_campaign public.donor_campaigns%ROWTYPE;
    v_quiz_passed BOOLEAN := FALSE;
    v_existing_claim public.citizen_vouchers%ROWTYPE;
    v_today_claimed_count INTEGER := 0;
    v_expires_at TIMESTAMPTZ;
    v_qr_token VARCHAR(120);
    v_emergency_code CHAR(6);
    v_new_voucher_id UUID;
    v_identity JSONB;
    v_expected_nik_hash TEXT;
    v_expected_kk_hash TEXT;
BEGIN
    IF auth.uid() IS NULL OR auth.uid() <> p_citizen_user_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses klaim ditolak.');
    END IF;
    SELECT extensions.pgp_sym_decrypt(i.payload,k.secret)::jsonb INTO v_identity
      FROM private.identity_profiles i CROSS JOIN private.identity_key k WHERE i.user_id=auth.uid();
    v_expected_nik_hash := encode(extensions.digest(v_identity->>'nik','sha256'),'hex');
    IF v_identity->>'kk_number' ~ '^[0-9]{16}$' THEN
        v_expected_kk_hash := encode(extensions.digest(v_identity->>'kk_number','sha256'),'hex');
    END IF;
    IF v_identity IS NULL OR v_identity->>'nik' !~ '^[0-9]{16}$'
       OR p_citizen_nik_hash IS DISTINCT FROM v_expected_nik_hash
       OR p_citizen_kk_hash IS DISTINCT FROM v_expected_kk_hash THEN
        RETURN jsonb_build_object('success', false, 'message', 'Identitas klaim tidak sesuai akun.');
    END IF;
    -- 1. Kunci Baris Kuota Ad Set Secara Atomik (FOR UPDATE)
    SELECT * INTO v_ad_set FROM public.donor_ad_sets WHERE id = p_ad_set_id AND is_active = TRUE FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'AD_SET_NOT_FOUND', 'message', 'Paket program penukaran tidak ditemukan.');
    END IF;
    IF v_ad_set.claim_frequency_rule='1_per_kk' AND p_citizen_kk_hash IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Nomor KK terverifikasi wajib untuk program ini.');
    END IF;

    -- 2. Ambil Data Kampanye Induk
    SELECT * INTO v_campaign FROM public.donor_campaigns WHERE id = v_ad_set.campaign_id;
    IF v_campaign.status <> 'active' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'CAMPAIGN_NOT_ACTIVE', 'message', 'Program belum atau sudah tidak aktif.');
    END IF;

    -- 3. Cek Ketersediaan Kuota Fisik
    IF v_ad_set.claimed_quota >= v_ad_set.allocated_quota THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUOTA_EXHAUSTED', 'message', 'Mohon maaf, kuota voucher untuk wilayah ini telah habis.');
    END IF;

    -- 4. Cek Drip-Feeding Harian (Jika Dijadwalkan Bertahap)
    IF v_ad_set.drip_schedule_type = 'daily_drip' AND v_ad_set.daily_quota_limit > 0 THEN
        SELECT COUNT(*) INTO v_today_claimed_count 
        FROM public.citizen_vouchers 
        WHERE ad_set_id = p_ad_set_id AND claimed_at >= CURRENT_DATE;

        IF v_today_claimed_count >= v_ad_set.daily_quota_limit THEN
            RETURN jsonb_build_object('success', false, 'error_code', 'DAILY_QUOTA_REACHED', 'message', 'Kuota hari ini telah penuh. Kuota baru akan dibuka besok pagi.');
        END IF;
    END IF;

    -- 5. Validasi Kelulusan Kuis
    SELECT EXISTS (
        SELECT 1 FROM public.citizen_quiz_attempts 
        WHERE campaign_id = v_campaign.id AND citizen_user_id = p_citizen_user_id AND is_correct = TRUE
    ) INTO v_quiz_passed;

    IF NOT v_quiz_passed THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUIZ_NOT_PASSED', 'message', 'Anda wajib menjawab kuis pemahaman materi terlebih dahulu.');
    END IF;

    -- 6. Validasi Aturan Frekuensi Klaim (Anti-Spam NIK & KK)
    IF v_ad_set.claim_frequency_rule = '1_per_nik' THEN
        SELECT * INTO v_existing_claim 
        FROM public.citizen_vouchers 
        WHERE campaign_id = v_campaign.id AND citizen_nik_hash = p_citizen_nik_hash AND status IN ('claimed', 'redeemed');

        IF FOUND THEN
            RETURN jsonb_build_object('success', false, 'error_code', 'NIK_ALREADY_CLAIMED', 'message', 'NIK Anda sudah pernah mengklaim voucher pada program ini.');
        END IF;
    ELSIF v_ad_set.claim_frequency_rule = '1_per_kk' THEN
        IF p_citizen_kk_hash IS NOT NULL THEN
            SELECT * INTO v_existing_claim 
            FROM public.citizen_vouchers 
            WHERE campaign_id = v_campaign.id AND citizen_kk_hash = p_citizen_kk_hash AND status IN ('claimed', 'redeemed');

            IF FOUND THEN
                RETURN jsonb_build_object('success', false, 'error_code', 'KK_ALREADY_CLAIMED', 'message', 'Kartu Keluarga (KK) Anda sudah pernah mengklaim kuota pada program ini.');
            END IF;
        END IF;
    END IF;

    -- 7. Hitung Waktu Kedaluwarsa (Default 21 Hari atau Custom Range)
    IF v_campaign.expiry_mode = 'custom_fixed_date' AND v_campaign.custom_expiry_date IS NOT NULL THEN
        v_expires_at := (v_campaign.custom_expiry_date::text || ' 23:59:59')::timestamptz;
    ELSE
        v_expires_at := NOW() + (COALESCE(v_campaign.expiry_days, 21) || ' days')::interval;
    END IF;

    -- 8. Generate Token QR & Kode Darurat 6-Karakter
    v_qr_token := 'DBV-' || UPPER(encode(gen_random_bytes(16), 'hex'));
    v_emergency_code := UPPER(substring(encode(gen_random_bytes(4), 'hex') from 1 for 6));

    -- 9. Insert Voucher Baru
    INSERT INTO public.citizen_vouchers (
        campaign_id, ad_set_id, point_id, citizen_user_id, citizen_nik_hash, citizen_kk_hash,
        voucher_qr_token, emergency_code_6digit, expires_at, status
    ) VALUES (
        v_campaign.id, v_ad_set.id, v_ad_set.target_point_id, p_citizen_user_id, p_citizen_nik_hash, p_citizen_kk_hash,
        v_qr_token, v_emergency_code, v_expires_at, 'claimed'
    ) RETURNING id INTO v_new_voucher_id;

    -- 10. Update Kuota Terklaim pada Ad Set
    UPDATE public.donor_ad_sets SET claimed_quota = claimed_quota + 1, updated_at = NOW() WHERE id = v_ad_set.id;

    RETURN jsonb_build_object(
        'success', true, 
        'voucher_id', v_new_voucher_id,
        'voucher_qr_token', v_qr_token,
        'emergency_code', v_emergency_code,
        'expires_at', v_expires_at,
        'message', 'Voucher berhasil diklaim! Tunjukkan QR Code ini di pos layanan sebelum masa berlaku habis.'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.rpc_redeem_citizen_voucher(
    p_voucher_qr VARCHAR,
    p_proof_photo_url TEXT,
    p_is_live_camera BOOLEAN,
    p_scan_lat DOUBLE PRECISION,
    p_scan_lng DOUBLE PRECISION,
    p_gps_accuracy DOUBLE PRECISION,
    p_kader_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_voucher public.citizen_vouchers%ROWTYPE;
    v_point public.ref_distribution_points%ROWTYPE;
    v_kader_assign public.donor_kader_assignments%ROWTYPE;
    v_dist DOUBLE PRECISION;
BEGIN
    IF auth.uid() IS NULL OR auth.uid() <> p_kader_user_id THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akses petugas ditolak.');
    END IF;
    IF p_gps_accuracy IS NULL OR p_gps_accuracy > 20 OR p_gps_accuracy < 0
       OR p_scan_lat NOT BETWEEN -90 AND 90 OR p_scan_lng NOT BETWEEN -180 AND 180 THEN
        RETURN jsonb_build_object('success', false, 'message', 'Akurasi atau koordinat GPS tidak valid.');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='redemption-evidence'
       AND o.name=p_proof_photo_url AND o.owner_id=auth.uid()::text) THEN
        RETURN jsonb_build_object('success', false, 'message', 'Bukti foto kamera tidak ditemukan.');
    END IF;
    -- 1. Cari Voucher Berdasarkan QR
    SELECT * INTO v_voucher FROM public.citizen_vouchers WHERE voucher_qr_token = p_voucher_qr FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'VOUCHER_NOT_FOUND', 'message', 'QR Voucher tidak dikenali.');
    END IF;

    -- 2. Cek Status Voucher
    IF v_voucher.status = 'redeemed' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'ALREADY_REDEEMED', 'message', 'Voucher ini sudah pernah ditebus.');
    ELSIF v_voucher.status = 'expired' OR v_voucher.expires_at < NOW() THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'EXPIRED_VOUCHER', 'message', 'Masa berlaku voucher telah kedaluwarsa.');
    ELSIF v_voucher.status <> 'claimed' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'INVALID_STATUS', 'message', 'Status voucher tidak valid untuk penebusan.');
    END IF;

    -- 3. Cek Kamera Live (Dilarang Galeri)
    IF p_is_live_camera IS NOT TRUE THEN
        INSERT INTO public.voucher_fraud_detection_logs (voucher_id, kader_user_id, fraud_type)
        VALUES (v_voucher.id, p_kader_user_id, 'gallery_upload_blocked');
        RETURN jsonb_build_object('success', false, 'error_code', 'CAMERA_NOT_LIVE', 'message', 'Wajib jepret langsung dari kamera!');
    END IF;

    -- 4. Ambil Koordinat Pos Layanan Terdaftar
    SELECT * INTO v_point FROM public.ref_distribution_points WHERE id = v_voucher.point_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'POINT_NOT_FOUND', 'message', 'Titik penukaran tidak ditemukan.');
    END IF;

    -- 5. Hitung Jarak Geofence ke Pos
    v_dist := public.calculate_distance_meters(p_scan_lat, p_scan_lng, v_point.latitude, v_point.longitude);

    IF v_dist > 20.0 THEN
        -- Catat Log Fraud Pelanggaran Radius Geofence
        INSERT INTO public.voucher_fraud_detection_logs (voucher_id, point_id, kader_user_id, fraud_type, detected_distance_meters)
        VALUES (v_voucher.id, v_point.id, p_kader_user_id, 'geofence_breach_gt_20m', v_dist);

        RETURN jsonb_build_object(
            'success', false, 
            'error_code', 'OUTSIDE_GEOFENCE', 
            'message', format('Anda berada di luar radius posyandu (Jarak: %s m, Maksimal: 20 m).', round(v_dist::numeric, 1))
        );
    END IF;

    -- 6. Cari Assignment Kader Aktif
    SELECT * INTO v_kader_assign FROM public.donor_kader_assignments 
    WHERE campaign_id = v_voucher.campaign_id AND point_id = v_voucher.point_id AND kader_user_id = p_kader_user_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'KADER_UNAUTHORIZED', 'message', 'Petugas tidak ditugaskan di pos layanan ini.');
    END IF;

    -- 7. Update Status Voucher Menjadi Redeemed
    UPDATE public.citizen_vouchers 
    SET status = 'redeemed', redeemed_at = NOW()
    WHERE id = v_voucher.id;

    -- 8. Simpan Bukti Serah Terima
    INSERT INTO public.citizen_redemption_evidences (
        voucher_id, point_id, kader_assignment_id, proof_photo_url, 
        is_live_camera_capture, scan_latitude, scan_longitude, gps_accuracy_meters, distance_to_point_meters
    ) VALUES (
        v_voucher.id, v_point.id, v_kader_assign.id, p_proof_photo_url, 
        TRUE, p_scan_lat, p_scan_lng, p_gps_accuracy, v_dist
    );

    -- 9. Update Counter Kuota Ad Set & Alokasi WMS
    UPDATE public.donor_ad_sets SET redeemed_quota = redeemed_quota + 1 WHERE id = v_voucher.ad_set_id;
    UPDATE public.wms_campaign_allocations SET redeemed_quantity = redeemed_quantity + 1 WHERE ad_set_id = v_voucher.ad_set_id;

    RETURN jsonb_build_object(
        'success', true, 
        'voucher_id', v_voucher.id,
        'duty_code', v_kader_assign.duty_code,
        'redeemed_at', NOW(),
        'distance_meters', round(v_dist::numeric, 1)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

alter function public.rpc_submit_citizen_quiz_answer(uuid,uuid,character,integer,uuid) set search_path = public,extensions,pg_temp;
alter function public.rpc_claim_donor_voucher(uuid,character varying,character varying,uuid) set search_path = public,extensions,pg_temp;
alter function public.rpc_redeem_citizen_voucher(character varying,text,boolean,double precision,double precision,double precision,uuid) set search_path = public,extensions,pg_temp;
revoke execute on function public.rpc_submit_citizen_quiz_answer(uuid,uuid,character,integer,uuid) from public,anon;
revoke execute on function public.rpc_claim_donor_voucher(uuid,character varying,character varying,uuid) from public,anon;
revoke execute on function public.rpc_redeem_citizen_voucher(character varying,text,boolean,double precision,double precision,double precision,uuid) from public,anon;
grant execute on function public.rpc_submit_citizen_quiz_answer(uuid,uuid,character,integer,uuid) to authenticated;
grant execute on function public.rpc_claim_donor_voucher(uuid,character varying,character varying,uuid) to authenticated;
grant execute on function public.rpc_redeem_citizen_voucher(character varying,text,boolean,double precision,double precision,double precision,uuid) to authenticated;
revoke execute on function public.rpc_auto_expire_vouchers() from public,anon,authenticated;
