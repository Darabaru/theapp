import json
import urllib.request
import urllib.error
from pathlib import Path

root = Path(__file__).resolve().parents[1]
env = {}
for line in (root / '.env').read_text(encoding='utf-8').splitlines():
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1)
        env[k.strip()] = v.strip()

ref = env['SUPABASE_PROJECT_REF']
secret_key = env['SUPABASE_SECRET_KEY']

spm_template = {
    'id': 'kader_posyandu_aduan_spm',
    'title': 'Pencatatan Aduan SPM & Aspirasi Warga Posyandu',
    'category': 'kota_tangerang',
    'agency': 'Pemerintah Kota Tangerang & Posyandu Kelurahan Cipondoh Indah',
    'description': 'Instrumen resmi pencatatan keluhan warga di meja posyandu untuk 6 Bidang SPM Kota Tangerang (Sosial/Alat Bantu, PU/Drainase, Pendidikan/Kejar Paket, Trantibum, Kesehatan).',
    'schema_json': {
        'sections': [
            {
                'title': 'Klasifikasi Bidang SPM Kota Tangerang',
                'fields': [
                    {
                        'key': 'bidang_spm',
                        'label': 'Bidang Standar Pelayanan Minimal (SPM) yang Diadukan',
                        'type': 'select',
                        'options': [
                            'SPM Sosial (Permohonan Kursi Roda, Kruk, Disabilitas, Bantuan Lansia Sakit/Stroke)',
                            'SPM Pekerjaan Umum (Drainase / Got Mampet, Genangan Banjir, Pengangkutan Sampah)',
                            'SPM Pendidikan (Anak/Remaja Putus Sekolah, Kejar Paket A/B/C, Kebutuhan Khusus)',
                            'SPM Trantibumlinmas (Ketertiban Lingkungan, Lampu Jalan PJU Mati, Keamanan Warga)',
                            'SPM Kesehatan & Lingkungan (Pemeriksaan Jentik Nyamuk DBD / Jumantik, Kasus Penyakit Menular)',
                            'SPM Perumahan Rakyat (Kondisi Rumah Tidak Layak Huni / Bedah Rumah)'
                        ]
                    },
                    {
                        'key': 'kategori_urgensi',
                        'label': 'Tingkat Urgensi Keluhan Warga',
                        'type': 'select',
                        'options': [
                            'Mendesak / Kritis (Butuh Intervensi Cepat dalam 1-3 Hari: Lansia Sakit, Saluran Meluap)',
                            'Tinggi (Perlu Penjadwalan Tindak Lanjut OPD / DKP / Dinsos / Disdik)',
                            'Sedang (Aspirasi & Usulan Prioritas Musrenbang Kelurahan)'
                        ]
                    },
                    {
                        'key': 'penerima_manfaat',
                        'label': 'Penerima Manfaat Utama Aduan',
                        'type': 'select',
                        'options': [
                            'Diri Sendiri (Warga Pelapor Langsung)',
                            'Anggota Keluarga (Istri / Suami / Orang Tua Sakit / Anak)',
                            'Warga Sekitar Lingkungan RT / RW'
                        ]
                    }
                ]
            },
            {
                'title': 'Rekomendasi Tindak Lanjut & Integrasi Dewan / Pemda',
                'fields': [
                    {
                        'key': 'saluran_eskalasi',
                        'label': 'Rekomendasi Saluran Eskalasi Tindak Lanjut',
                        'type': 'select',
                        'options': [
                            'Eskalasi ke Dashboard Aspirasi Calon Dewan RI / DPRD (Advokasi Langsung)',
                            'Diteruskan ke Kasi Kemas / Ekbang Kelurahan Cipondoh Indah',
                            'Rujukan Penanganan Cepat Puskesmas Ketapang / Dinas Sosial Kota Tangerang'
                        ]
                    },
                    {
                        'key': 'status_pembahasan_notulen',
                        'label': 'Status Pencatatan di Notulen Posyandu',
                        'type': 'select',
                        'options': [
                            'Sudah Dibahas dalam Notulen Posyandu & Didukung Pengurus RT',
                            'Aduan Baru Disampaikan Saat Meja Konseling Posyandu',
                            'Temuan Faktual Saat Kunjungan Rumah Kader'
                        ]
                    }
                ]
            }
        ]
    },
    'active': True
}

ilp_template = {
    'id': 'kader_posyandu_ilp',
    'title': 'Kunjungan Rumah Kader ILP (Siklus Hidup)',
    'category': 'standar_nasional',
    'agency': 'Kementerian Kesehatan RI & Puskesmas Ketapang',
    'description': 'Instrumen resmi Kemenkes untuk pemantauan kesehatan keluarga siklus hidup: Ibu Hamil/Nifas, Bayi & Balita (0-71 bln), Anak Sekolah/Remaja, Usia Produktif, dan Lansia (SKILAS).',
    'schema_json': {
        'sections': [
            {
                'title': '1. Ibu Hamil & Ibu Nifas / Menyusui',
                'fields': [
                    {
                        'key': 'ibu_hamil_status',
                        'label': 'Status Keberadaan Ibu Hamil / Nifas di Keluarga',
                        'type': 'select',
                        'options': [
                            'Tidak Ada Sasaran Ibu Hamil/Nifas di Rumah Ini',
                            'Ada Ibu Hamil',
                            'Ada Ibu Nifas / Menyusui (Bayi < 6 Bulan)'
                        ]
                    },
                    {
                        'key': 'lila_bumil',
                        'label': 'Pemeriksaan Lingkar Lengan Atas (LiLA)',
                        'type': 'select',
                        'options': [
                            'Normal (LiLA ≥ 23.5 cm - Pita Hijau)',
                            'Kurang Energi Kronis / KEK (LiLA < 23.5 cm - Pita Merah)',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'tensi_darah_bumil',
                        'label': 'Pemeriksaan Tekanan Darah Ibu Hamil',
                        'type': 'select',
                        'options': [
                            'Tekanan Darah Normal (<140/90 mmHg)',
                            'Tinggi / Indikasi Hipertensi Kehamilan (≥140/90 mmHg)',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'kepatuhan_ttd_mt',
                        'label': 'Kepatuhan Tablet Tambah Darah (TTD) / Makanan Tambahan',
                        'type': 'select',
                        'options': [
                            'Patuh Konsumsi TTD / MT Setiap Hari',
                            'Belum Rutin / Tidak Patuh Konsumsi',
                            'Tidak Berlaku'
                        ]
                    }
                ]
            },
            {
                'title': '2. Bayi & Balita (Usia 0–71 Bulan)',
                'fields': [
                    {
                        'key': 'balita_status',
                        'label': 'Status Sasaran Bayi / Balita di Keluarga',
                        'type': 'select',
                        'options': [
                            'Tidak Ada Balita di Rumah Ini',
                            'Ada Bayi (0-12 Bulan)',
                            'Ada Balita / Apras (13-71 Bulan)'
                        ]
                    },
                    {
                        'key': 'kenaikan_bb_balita',
                        'label': 'Kenaikan Berat Badan Dibandingkan Bulan Lalu',
                        'type': 'select',
                        'options': [
                            'Berat Badan Naik Sesuai Kurva (N)',
                            'Berat Badan Tidak Naik (T) / Bawah Garis Merah / Kuning',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'skrining_stunting_pbu',
                        'label': 'Skrining Stunting: Panjang/Tinggi Badan menurut Umur (PB/U atau TB/U)',
                        'type': 'select',
                        'options': [
                            'Normal Sesuai Usia',
                            'Pendek atau Sangat Pendek (Indikasi Stunting - Rujuk Nakes)',
                            'Tinggi Melebihi Normal',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'status_gizi_bbpb',
                        'label': 'Status Gizi: Berat Badan menurut Panjang/Tinggi (BB/PB atau BB/TB)',
                        'type': 'select',
                        'options': [
                            'Gizi Baik (Normal)',
                            'Berisiko Gizi Kurang',
                            'Gizi Buruk (Perlu Intervensi PMT Pemulihan Cepat)',
                            'Gizi Lebih / Obesitas',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'lingkar_kepala_balita',
                        'label': 'Hasil Pengukuran Lingkar Kepala Bayi/Balita',
                        'type': 'select',
                        'options': [
                            'Normal Sesuai Kurva Hijau',
                            'Kurang dari Normal (Mikrosefali - Rujuk Puskesmas)',
                            'Melebihi Normal (Makrosefali - Rujuk Puskesmas)',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'asi_dan_mpasi',
                        'label': 'Pola Pemberian ASI & MP-ASI',
                        'type': 'select',
                        'options': [
                            'ASI Eksklusif (Bayi 0-6 Bulan)',
                            'MP-ASI Bergizi Seimbang dengan Protein Hewani (Telur/Ikan/Daging)',
                            'Belum Sesuai Panduan Gizi Seimbang',
                            'Tidak Berlaku'
                        ]
                    },
                    {
                        'key': 'imunisasi_dan_vit_a',
                        'label': 'Kelengkapan Imunisasi Dasar & Vitamin A',
                        'type': 'select',
                        'options': [
                            'Lengkap Sesuai Usia & Sudah Dapat Vitamin A / Obat Cacing',
                            'Belum Lengkap / Terlewat Jadwal',
                            'Tidak Berlaku'
                        ]
                    }
                ]
            },
            {
                'title': '3. Dewasa, Lansia & Skrining Penyakit (PTM & TBC)',
                'fields': [
                    {
                        'key': 'skrining_tbc_keluarga',
                        'label': 'Skrining Gejala TBC Keluarga (Batuk >2 minggu / Demam / Kontak TBC)',
                        'type': 'select',
                        'options': [
                            'Sehat / Tidak Ada Gejala TBC di Keluarga',
                            'Ditemukan ≥2 Gejala TBC (Batuk Kronis, BB Turun) - Rujuk Uji Dahak',
                            'Ada Anggota Keluarga Pasien TBC Aktif dalam Pengobatan'
                        ]
                    },
                    {
                        'key': 'faktor_risiko_ptm',
                        'label': 'Pemeriksaan Tekanan Darah, Gula Darah & Obesitas Sentral',
                        'type': 'select',
                        'options': [
                            'Tekanan Darah & Gula Darah Terkontrol Normal',
                            'Tekanan Darah Tinggi (Hipertensi) Belum Terkontrol',
                            'Gula Darah Sewaktu Tinggi (Indikasi Diabetes)',
                            'Perokok Aktif Usia ≥40 Thn dengan Gejala Sesak (Skor PUMA Tinggi)',
                            'Tidak Ada Masalah PTM'
                        ]
                    },
                    {
                        'key': 'skilas_kemandirian_lansia',
                        'label': 'Skrining Lansia Sederhana (SKILAS: Kognitif, Keseimbangan, Depresi)',
                        'type': 'select',
                        'options': [
                            'Lansia Mandiri, Sehat, dan Kognitif Baik',
                            'Mengalami Penurunan Kognitif / Gangguan Orientasi Waktu-Tempat',
                            'Keterbatasan Keseimbangan / Sulit Berdiri dari Kursi',
                            'Tirah Baring (Bedridden) Butuh Pendampingan Penuh',
                            'Tidak Ada Warga Lansia di Rumah Ini'
                        ]
                    },
                    {
                        'key': 'rekomendasi_layanan',
                        'label': 'Rekomendasi Tindak Lanjut Kader',
                        'type': 'select',
                        'options': [
                            'Kondisi Sehat / Cukup Edukasi Posyandu Rutin',
                            'Rujuk ke Puskesmas Ketapang / Pustu Terdekat',
                            'Perlu Kunjungan Rumah Nakes / Perawat Kelurahan',
                            'Perlu Bantuan Sosial Khusus / PMT Pemulihan Gizi'
                        ]
                    }
                ]
            }
        ]
    },
    'active': True
}

headers = {
    'apikey': secret_key,
    'Authorization': f'Bearer {secret_key}',
    'Content-Type': 'application/json',
    'Prefer': 'resolution=merge-duplicates'
}

for tmpl in [spm_template, ilp_template]:
    url = f'https://{ref}.supabase.co/rest/v1/kader_form_templates'
    req = urllib.request.Request(url, json.dumps(tmpl).encode('utf-8'), headers, method='POST')
    try:
        with urllib.request.urlopen(req) as resp:
            print(f"Successfully upserted: {tmpl['id']}")
    except urllib.error.HTTPError as e:
        print(f"Error upserting {tmpl['id']}: {e.code} {e.read().decode()}")
