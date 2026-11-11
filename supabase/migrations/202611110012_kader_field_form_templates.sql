-- Formulir Resmi Kader Lapangan DaraBaru: Posyandu ILP, STBM 5 Pilar, SPM Pendidikan, TPK Stunting, RTLH, dan DTKS Bansos

CREATE TABLE IF NOT EXISTS public.kader_form_templates (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('standar_nasional', 'kota_tangerang', 'spesifik_wilayah')),
  agency text NOT NULL,
  description text NOT NULL,
  schema_json jsonb NOT NULL,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.kader_form_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id uuid REFERENCES public.kader_tasks(id) ON DELETE SET NULL,
  registration_case_id uuid REFERENCES public.registration_cases(id) ON DELETE CASCADE,
  template_id text NOT NULL REFERENCES public.kader_form_templates(id),
  kader_user_id uuid NOT NULL REFERENCES auth.users(id),
  responses jsonb NOT NULL,
  summary_text text NOT NULL CHECK (length(btrim(summary_text)) > 0),
  followup_needed boolean NOT NULL DEFAULT false,
  followup_note text,
  submitted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS kader_form_subs_task_idx ON public.kader_form_submissions(task_id);
CREATE INDEX IF NOT EXISTS kader_form_subs_case_idx ON public.kader_form_submissions(registration_case_id);
CREATE INDEX IF NOT EXISTS kader_form_subs_kader_idx ON public.kader_form_submissions(kader_user_id, submitted_at);

-- RLS
ALTER TABLE public.kader_form_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.kader_form_submissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY templates_select_all ON public.kader_form_templates
  FOR SELECT TO authenticated
  USING (active = true);

CREATE POLICY submissions_select ON public.kader_form_submissions
  FOR SELECT TO authenticated
  USING (
    kader_user_id = auth.uid() OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
    )
  );

CREATE POLICY submissions_insert ON public.kader_form_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    kader_user_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

-- Seed 6 Master Formulir Resmi
INSERT INTO public.kader_form_templates (id, title, category, agency, description, schema_json) VALUES
(
  'kader_posyandu_ilp',
  'Kunjungan Rumah Kader ILP (Siklus Hidup)',
  'standar_nasional',
  'Kementerian Kesehatan RI & Puskesmas Cipondoh',
  'Instrumen resmi Kemenkes untuk pemantauan kesehatan keluarga siklus hidup: Ibu hamil, Balita/KMS, Usia sekolah, Usia produktif, dan Lansia.',
  '{
    "sections": [
      {
        "title": "Ibu Hamil",
        "fields": [
          {"key": "ibu_hamil_ada", "label": "Terdapat Ibu Hamil di Rumah", "type": "select", "options": ["Tidak Ada", "Ada"]},
          {"key": "anc_rutin", "label": "Pemeriksaan Kehamilan (ANC) Rutin", "type": "select", "options": ["Rutin di Nakes", "Belum Rutin", "Tidak Berlaku"]}
        ]
      },
      {
        "title": "Kesehatan Balita",
        "fields": [
          {"key": "balita_ada", "label": "Terdapat Balita (0-59 Bulan)", "type": "select", "options": ["Tidak Ada", "Ada"]},
          {"key": "status_kms", "label": "Status Pertumbuhan Buku KIA/KMS", "type": "select", "options": ["Garis Hijau (Normal)", "Garis Kuning (Waspada)", "Garis Merah / BGM", "Tidak Berlaku"]},
          {"key": "imunisasi_dasar", "label": "Kelengkapan Imunisasi Dasar", "type": "select", "options": ["Lengkap Sesuai Usia", "Belum Lengkap", "Tidak Berlaku"]}
        ]
      },
      {
        "title": "Lansia & Tindak Lanjut",
        "fields": [
          {"key": "lansia_kemandirian", "label": "Kemandirian Warga Lansia", "type": "select", "options": ["Mandiri", "Butuh Bantuan Fisik", "Tirah Baring (Bedridden)", "Tidak Ada Lansia"]},
          {"key": "rekomendasi_layanan", "label": "Rekomendasi Tindak Lanjut", "type": "select", "options": ["Kondisi Normal / Sehat", "Rujuk ke Posyandu / Puskesmas", "Perlu Bantuan Pengantaran Sembako", "Perlu Kunjungan Nakes"]}
        ]
      }
    ]
  }'::jsonb
),
(
  'kader_stbm_rumah_sehat',
  'Monitoring 5 Pilar STBM Rumah Sehat',
  'kota_tangerang',
  'Dinas Kesehatan Kota Tangerang',
  'Instrumen pemantauan 5 Pilar Sanitasi Total Berbasis Masyarakat (STBM): Stop BABS, Cuci Tangan Pakai Sabun, Pengelolaan Air Minum, Sampah, dan SPAL.',
  '{
    "sections": [
      {
        "title": "5 Pilar Sanitasi",
        "fields": [
          {"key": "pilar_1_jamban", "label": "Pilar 1: Akses Jamban Sehat & Septic Tank", "type": "select", "options": ["Milik Sendiri dengan Septic Tank", "Jamban Komunal / Bersama", "BABS / Saluran Terbuka"]},
          {"key": "pilar_2_ctps", "label": "Pilar 2: Sarana Cuci Tangan Pakai Sabun & Air Mengalir", "type": "select", "options": ["Tersedia Lengkap dengan Sabun", "Ada Air Tanpa Sabun", "Tidak Tersedia"]},
          {"key": "pilar_3_air_minum", "label": "Pilar 3: Pengelolaan Air Minum dan Makanan Rumah Tangga", "type": "select", "options": ["Air Bersih Dimasak / Higienis", "Belum Dikelola Baik"]},
          {"key": "pilar_4_sampah", "label": "Pilar 4: Pengelolaan Sampah Rumah Tangga", "type": "select", "options": ["Dipilah & Dibuang ke TPS", "Dibakar / Dibuang ke Lahan Terbuka"]},
          {"key": "pilar_5_spal", "label": "Pilar 5: Saluran Pembuangan Air Limbah (SPAL)", "type": "select", "options": ["Tertutup Mengalir ke Drainase", "Tergenang / Bau", "Saluran Terbuka Masuk Gang"]}
        ]
      },
      {
        "title": "Kesimpulan Sanitasi",
        "fields": [
          {"key": "status_rumah", "label": "Status Kelayakan Rumah", "type": "select", "options": ["Rumah Sehat Memenuhi STBM", "Belum Memenuhi Sehat (Perlu Bantuan)"]},
          {"key": "usulan_intervensi", "label": "Usulan Program Prioritas", "type": "select", "options": ["Tidak Perlu", "Pembangunan Septic Tank Komunal", "Normalisasi Drainase Got RT", "Penyuluhan CTPS"]}
        ]
      }
    ]
  }'::jsonb
),
(
  'kader_spm_pendidikan',
  'Pemantauan SPM Pendidikan (Wajar Dikdas 12 Tahun)',
  'kota_tangerang',
  'Dinas Pendidikan Kota Tangerang & TP PKK',
  'Verifikasi pemenuhan Standar Pelayanan Minimal (SPM) pendidikan untuk memastikan anak usia 6-18 tahun bersekolah.',
  '{
    "sections": [
      {
        "title": "Keberlanjutan Sekolah",
        "fields": [
          {"key": "anak_usia_sekolah", "label": "Jumlah Anak Usia 6-18 Tahun", "type": "select", "options": ["1 Anak", "2 Anak", "3 Anak atau Lebih", "Tidak Ada"]},
          {"key": "status_sekolah", "label": "Status Bersekolah Saat Ini", "type": "select", "options": ["Semua Bersekolah Aktif", "Rentan Putus Sekolah (Terkendala Biaya)", "Putus Sekolah (DO)"]},
          {"key": "kendala_utama", "label": "Kendala Utama Pendidikan", "type": "select", "options": ["Tidak Ada Kendala", "Biaya Seragam/LKS/Buku", "Jarak Sekolah / Transportasi", "Anak Bekerja Membantu Keluarga"]},
          {"key": "usulan_bantuan_pendidikan", "label": "Rekomendasi Bantuan", "type": "select", "options": ["Tidak Perlu", "Bantuan Perlengkapan Sekolah / Seragam", "Rujukan Beasiswa Kota Tangerang", "Paket Kejar Paket A/B/C"]}
        ]
      }
    ]
  }'::jsonb
),
(
  'kader_tpk_stunting',
  'Pendampingan TPK Percepatan Penurunan Stunting',
  'standar_nasional',
  'BKKBN & Tim Percepatan Penurunan Stunting (TPPS)',
  'Instrumen pendampingan sasaran keluarga berisiko stunting oleh Tim Pendamping Keluarga (Kader PKK, Kader KB, dan Bidan).',
  '{
    "sections": [
      {
        "title": "Sasaran Dampingan",
        "fields": [
          {"key": "kategori_sasaran", "label": "Kategori Sasaran Dampingan", "type": "select", "options": ["Calon Pengantin (Catin)", "Ibu Hamil KEK / Risiko Tinggi", "Ibu Pasca Salin", "Baduta (0-23 Bulan)"]},
          {"key": "asupan_gizi", "label": "Pemenuhan Protein Hewani Harian", "type": "select", "options": ["Cukup (Telur/Ikan/Daging Rutin)", "Kurang (Jarang Konsumsi Protein Hewani)"]},
          {"key": "rekomendasi_intervensi", "label": "Rekomendasi Dukungan Gizi", "type": "select", "options": ["Normal / Terpenuhi", "Prioritas Penerima PMT Sembako Gizi", "Rujukan Pemeriksaan Medis Puskesmas"]}
        ]
      }
    ]
  }'::jsonb
),
(
  'kader_rtlh_bedah_rumah',
  'Verifikasi RTLH (Rumah Tidak Layak Huni)',
  'kota_tangerang',
  'Dinas Perkim Kota Tangerang',
  'Instrumen verifikasi fisik kondisi atap, lantai, dinding, serta rasio luas per penghuni.',
  '{
    "sections": [
      {
        "title": "Kondisi Fisik Bangunan",
        "fields": [
          {"key": "atap_rumah", "label": "Kondisi Atap", "type": "select", "options": ["Layak (Genteng/Baja Ringan Baik)", "Bocor Ringan", "Lapuk / Rapuh / Rawan Ambruk"]},
          {"key": "dinding_rumah", "label": "Kondisi Dinding", "type": "select", "options": ["Tembok Permanen Baik", "Setengah Tembok / Papan Lapuk", "Bilik Bambu / Seng Bekas"]},
          {"key": "lantai_rumah", "label": "Kondisi Lantai", "type": "select", "options": ["Keramik / Ubin Baik", "Semen Rusak / Retak", "Tanah Langsung"]},
          {"key": "rekomendasi_rtlh", "label": "Rekomendasi Bantuan RTLH", "type": "select", "options": ["Tidak Layak Dibantu (Rumah Baik)", "Perbaikan Ringan Swadaya", "Prioritas Usulan Bedah Rumah RTLH"]}
        ]
      }
    ]
  }'::jsonb
),
(
  'kader_bansos_dtks',
  'Verifikasi Faktual Indikator Kemiskinan DTKS',
  'standar_nasional',
  'Kementerian Sosial RI & PSM Cipondoh Indah',
  'Verifikasi lapangan 14 indikator kemiskinan dan kelayakan bansos sembako, PKH, serta PBI JKN.',
  '{
    "sections": [
      {
        "title": "Sosial Ekonomi",
        "fields": [
          {"key": "pekerjaan_kepala_keluarga", "label": "Pekerjaan Utama Kepala Keluarga", "type": "select", "options": ["Tetap / Formal", "Buruh Harian / Serabutan", "Pedagang Keliling", "Tidak Bekerja / Lansia"]},
          {"key": "penghasilan_estimasi", "label": "Estimasi Penghasilan Rumah Tangga", "type": "select", "options": ["> Rp 3.000.000 / bulan", "Rp 1.500.000 - Rp 3.000.000", "< Rp 1.500.000 / bulan"]},
          {"key": "bantuan_diterima", "label": "Bantuan Sosial yang Sedang Aktif", "type": "select", "options": ["Belum Pernah Menerima", "PKH / BPNT", "Bansos Daerah", "PBI BPJS Kesehatan Saja"]},
          {"key": "kesimpulan_kelayakan", "label": "Verifikasi Kelayakan Bantuan DaraBaru", "type": "select", "options": ["Sangat Layak (Prioritas Utama)", "Layak (Prioritas Reguler)", "Kurang Layak (Mampu)"]}
        ]
      }
    ]
  }'::jsonb
)
ON CONFLICT (id) DO UPDATE SET
  title = EXCLUDED.title,
  category = EXCLUDED.category,
  agency = EXCLUDED.agency,
  description = EXCLUDED.description,
  schema_json = EXCLUDED.schema_json;
