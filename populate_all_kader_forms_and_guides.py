import os
import shutil
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

base_root = r"E:\darabaru\Master_tabel_darabaru\03_kader_verifikator\formulir_kader_resmi"
source_dir = r"E:\darabaru\formulir_kader_resmi"

# -----------------------------------------------------------------------------
# 1. COPY EXISTING FORMS TO THEIR DESTINATIONS
# -----------------------------------------------------------------------------
mapping_existing = [
    # Form 4 -> 00_STANDAR_NASIONAL\01_kader_posyandu_ilp
    (
        os.path.join(source_dir, "04_Formulir_Kunjungan_Rumah_Kader_ILP_plus_Rekapitulasi.docx"),
        os.path.join(base_root, r"00_STANDAR_NASIONAL\01_kader_posyandu_ilp", "Formulir_Kunjungan_Rumah_Kader_ILP.docx")
    ),
    (
        os.path.join(source_dir, "04_Formulir_Kunjungan_Rumah_Kader_ILP_plus_Rekapitulasi.pdf"),
        os.path.join(base_root, r"00_STANDAR_NASIONAL\01_kader_posyandu_ilp", "Formulir_Kunjungan_Rumah_Kader_ILP.pdf")
    ),
    # Form 1 -> 00_STANDAR_NASIONAL\02_kader_psm_pkh_bansos
    (
        os.path.join(source_dir, "01_Formulir_Pendataan_Bansos_DTKS.docx"),
        os.path.join(base_root, r"00_STANDAR_NASIONAL\02_kader_psm_pkh_bansos", "Formulir_Pendataan_Bansos_DTKS.docx")
    ),
    (
        os.path.join(source_dir, "01_Formulir_Pendataan_Bansos_DTKS.pdf"),
        os.path.join(base_root, r"00_STANDAR_NASIONAL\02_kader_psm_pkh_bansos", "Formulir_Pendataan_Bansos_DTKS.pdf")
    ),
    # Form 3 -> 01_BANTEN\KOTA_TANGERANG\02_kader_stbm_rumah_sehat
    (
        os.path.join(source_dir, "03_Formulir_Monitoring_5_Pilar_STBM_Rumah_Sehat.docx"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\02_kader_stbm_rumah_sehat", "Formulir_Monitoring_5_Pilar_STBM.docx")
    ),
    (
        os.path.join(source_dir, "03_Formulir_Monitoring_5_Pilar_STBM_Rumah_Sehat.pdf"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\02_kader_stbm_rumah_sehat", "Formulir_Monitoring_5_Pilar_STBM.pdf")
    ),
    # Form 2 -> 01_BANTEN\KOTA_TANGERANG\03_kader_posyandu_spm_pendidikan
    (
        os.path.join(source_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.docx"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\03_kader_posyandu_spm_pendidikan", "Daftar_Isian_SPM_Pendidikan_plus_Foto.docx")
    ),
    (
        os.path.join(source_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.pdf"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\03_kader_posyandu_spm_pendidikan", "Daftar_Isian_SPM_Pendidikan_plus_Foto.pdf")
    ),
    # Form 2 also in 01_kader_6_spm_tangerang
    (
        os.path.join(source_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.docx"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\01_kader_6_spm_tangerang", "Instrumen_6_SPM_Pendidikan_Tangerang.docx")
    ),
    (
        os.path.join(source_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.pdf"),
        os.path.join(base_root, r"01_BANTEN\KOTA_TANGERANG\01_kader_6_spm_tangerang", "Instrumen_6_SPM_Pendidikan_Tangerang.pdf")
    ),
    # Master Excel in root
    (
        os.path.join(source_dir, "Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx"),
        os.path.join(base_root, "Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx")
    )
]

for src, dst in mapping_existing:
    if os.path.exists(src):
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        shutil.copy2(src, dst)
        print(f"Copied: {src} -> {dst}")

# -----------------------------------------------------------------------------
# 2. WRITE GUIDE_AI_OPERASIONAL.md IN EVERY SUBFOLDER
# -----------------------------------------------------------------------------

def write_guide(subpath, title, kementerian, kader, target_instansi, trigger, json_schema, ai_instructions):
    md_path = os.path.join(base_root, subpath, "GUIDE_AI_OPERASIONAL.md")
    content = f"""# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## {title}

**Kementerian / Dinas Pengampu:** {kementerian}  
**Kader Pelaksana di Lapangan:** {kader}  
**Target Pengesahan & Pelaporan:** {target_instansi}  
**Lokasi Direktori:** `{subpath}`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh {kader} untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
{trigger}

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{json_schema}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
{ai_instructions}

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
"""
    with open(md_path, "w", encoding="utf-8") as f:
        f.write(content)
    print("Guide written:", md_path)

# Write Guides for all subfolders
# 1. Posyandu ILP
write_guide(
    r"00_STANDAR_NASIONAL\01_kader_posyandu_ilp",
    "FORMULIR KUNJUNGAN RUMAH KADER POSYANDU & REKAPITULASI RW (KEMENKES ILP)",
    "Kementerian Kesehatan RI & Dinas Kesehatan Kota/Kabupaten",
    "Kader Posyandu Integrasi Layanan Primer (ILP)",
    "Bidan Kelurahan, Kepala Puskesmas, dan Kasi Kemas Kelurahan",
    "- Kader melakukan kunjungan rumah door-to-door bulanan.\n- Ditemukan ibu hamil berisiko tinggi (Kekurangan Energi Kronis / Anemia).\n- Balita mengalami penurunan berat badan di KMS (garis kuning/merah) atau terindikasi stunting.\n- Warga lansia membutuhkan bantuan fisik / bedridden.",
    """{
  "form_type": "KEMENKES_ILP_KUNJUNGAN_RUMAH",
  "no_kk": "367104XXXXXXXXXX",
  "nama_kk": "String",
  "alamat": { "blok": "String", "rt": "Number", "rw": "Number" },
  "tanggal_kunjungan": "YYYY-MM-DD",
  "anggota_skrining": {
    "ibu_hamil": { "ada": true, "nama": "String", "usia_kehamilan_bln": 5, "anc_rutin": true, "ttd": true },
    "balita": { "ada": true, "nama": "String", "bb_kg": 9.2, "tb_cm": 78.5, "status_kms": "HIJAU|KUNING|MERAH", "imunisasi": "LENGKAP|BELUM" },
    "usia_sekolah": { "merokok": false, "batuk_2_minggu": false },
    "usia_produktif": { "hipertensi": true, "diabetes": false, "terkontrol_obat": true },
    "lansia": { "ada": true, "nama": "String", "kemandirian": "MANDIRI|BANTUAN|BEDRIDDEN", "sos_darurat_wajib": true }
  },
  "tindak_lanjut": "NORMAL | RUJUK_PUSKESMAS | PASANG_SOS_DARABARU"
}""",
    "1. Periksa apakah ada balita dengan berat badan di bawah garis merah (BGM). Jika ada, otomatis tandai status `RUJUK_PUSKESMAS` dan beri notifikasi ke TPK.\n2. Jika ada lansia bedridden, otomatis tawarkan pemasangan Tombol Darurat SOS Lansia di aplikasi DaraBaru.\n3. Hasilkan lembar PDF kunjungan dan update angka di tabel rekapitulasi RW."
)

# 2. Bansos DTKS
write_guide(
    r"00_STANDAR_NASIONAL\02_kader_psm_pkh_bansos",
    "FORMULIR PENDATAAN PENERIMA BANSOS & VERVAL DTKS (KEMENSOS)",
    "Kementerian Sosial RI & Dinas Sosial Kota Tangerang",
    "Kader PSM (Pekerja Sosial Masyarakat) & Pendamping PKH",
    "TKSK Kecamatan, Kasi Kemas Kelurahan, dan Dinas Sosial",
    "- Warga mengajukan permohonan bantuan sosial atau voucher sembako di aplikasi DaraBaru.\n- Kader PSM melakukan verifikasi faktual lapangan (ground check) kondisi kemiskinan.\n- Pemutakhiran berkala DTKS semesteran kelurahan.",
    """{
  "form_type": "KEMENSOS_VERVAL_DTKS",
  "no_kk": "367104XXXXXXXXXX",
  "nik_kepala": "367104XXXXXXXXXX",
  "nama_kepala": "String",
  "whatsapp": "String",
  "domisili": { "blok": "String", "rt": "Number", "rw": "Number" },
  "indikator_rumah": {
    "status_penguasaan": "MILIK_SENDIRI | SEWA_KONTRAK | MENUMPANG | LIAR",
    "luas_lantai_per_orang": "SEMPIT_KURANG_8M2 | CUKUP",
    "jenis_lantai": "TANAH | SEMEN | KERAMIK_RUSAK | KERAMIK_BAIK",
    "jenis_dinding": "BAMBU_SENG | TRIPLEK_KAYU | TEMBOK_UNPLASTERED | TEMBOK_BAIK",
    "daya_listrik": "NON_PLN | 450VA | 900VA | DIATAS_900VA",
    "jamban_bab": "BABS_KALI | BERSAMA | SENDIRI_SEPTIC_TANK",
    "bahan_bakar": "KAYU_MINYAK | GAS_3KG | GAS_12KG"
  },
  "ekonomi": {
    "pekerjaan": "String",
    "penghasilan_bln": "KURANG_1JT | 1JT_SD_2JT | DIATAS_2.5JT",
    "jumlah_tanggungan": "Number"
  },
  "bansos_sebelumnya": ["PKH", "BPNT", "PBI_BPJS", "TIDAK_ADA"],
  "skor_kelayakan_darabaru": "LAYAK_PRIORITAS_1 | LAYAK_PRIORITAS_2 | MAMPU"
}""",
    "1. Hitung skor kemiskinan: jika daya listrik <= 450 VA, penghasilan < Rp 1 Juta, dan jamban BABS, otomatis tetapkan `LAYAK_PRIORITAS_1`.\n2. Terbitkan voucher sembako digital DaraBaru yang terkunci ke NIK kepala keluarga.\n3. Masukkan data ke antrean ekspor file DTKS Excel resmi kelurahan."
)

# 3. TPK BKKBN
write_guide(
    r"00_STANDAR_NASIONAL\03_kader_tpk_bkkbn_stunting",
    "FORMULIR PENDAMPINGAN TIM PENDAMPING KELUARGA (TPK BKKBN STUNTING)",
    "Badan Kependudukan dan Keluarga Berencana Nasional (BKKBN) & DP3AP2KB",
    "Tim Pendamping Keluarga (Bidan Kelurahan + Kader PKK + Kader KB)",
    "Penyuluh KB (PKB) Kecamatan & Satgas Stunting Kota Tangerang",
    "- Calon Pengantin (Catin) mendaftar pernikahan di KUA/Kelurahan.\n- Ditemukan Ibu Hamil dengan LILA (Lingkar Lengan Atas) < 23.5 cm (risiko KEK).\n- Bayi Usia 0–23 Bulan (Baduta) dengan tinggi badan di bawah standar WHO.",
    """{
  "form_type": "BKKBN_TPK_STUNTING",
  "kategori_sasaran": "CATIN | BUMIL | BIFAS | BADUTA_0_23_BLN",
  "nik_sasaran": "367104XXXXXXXXXX",
  "nama_sasaran": "String",
  "nik_pasangan": "367104XXXXXXXXXX",
  "antropometri": {
    "hb_catin": 11.5,
    "lila_bumil_cm": 22.0,
    "bb_baduta_kg": 7.1,
    "tb_baduta_cm": 68.0,
    "z_score": -2.4
  },
  "risiko_stunting": true,
  "intervensi": ["TABLET_TAMBAH_DARAH", "PMT_PANGAN_GIZI_DARABARU", "RUJUKAN_FASKES"]
}""",
    "1. Deteksi Z-Score tinggi badan baduta: jika Z-Score < -2 SD, otomatis tandai `RISIKO_STUNTING_TINGGI`.\n2. Alokasikan paket bantuan pangan gizi telur/susu ke akun DaraBaru ibu balita.\n3. Rekap ke format laporan bulanan Elsimil BKKBN."
)

# 4. Dasawisma PKK
write_guide(
    r"00_STANDAR_NASIONAL\04_kader_dasawisma_pkk",
    "BUKU CATATAN DATA WARGA DASA WISMA (TP-PKK KEMENDAGRI)",
    "Kementerian Dalam Negeri RI & Tim Penggerak PKK",
    "Kader Dasa Wisma (Dawis) RT",
    "Ketua Pokja PKK RW & Ketua TP-PKK Kelurahan",
    "- Pemutakhiran buku catatan keluarga Dasa Wisma per 10–20 rumah tahunan.\n- Adanya perpindahan warga, kelahiran baru, atau kematian di wilayah RT.",
    """{
  "form_type": "PKK_DASAWISMA_CATATAN_KELUARGA",
  "nama_dasawisma": "DAWIS_CEMPAKA_03",
  "rt_rw": "02/03",
  "no_urut_rumah": 12,
  "kepala_keluarga": "String",
  "jumlah_anggota_keluarga": { "laki": 2, "perempuan": 3, "total": 5 },
  "kriteria_rumah": { "sehat": true, "punya_tempat_sampah": true, "punya_spal": true, "jamban_keluarga": true },
  "kegiatan_warga": { "up2k_umkm": true, "toga_tanaman_obat": false, "ikut_arisan_pkk": true }
}""",
    "1. Catat seluruh profil 10-20 rumah binaan kader Dawis.\n2. Sinkronkan dengan data KTP/KK yang tersimpan di DaraBaru.\n3. Hasilkan format rekap Dasa Wisma (Buku Catatan Data Warga TP-PKK)."
)

# 5. Jumantik
write_guide(
    r"00_STANDAR_NASIONAL\05_kader_jumantik",
    "KARTU PEMERIKSAAN JENTIK NYAMUK (PJB) & REKAPITULASI ABJ",
    "Kementerian Kesehatan RI & Seksi P2P Dinas Kesehatan",
    "Kader Jumantik (Juru Pemantau Jentik) RW",
    "Sanitarian Puskesmas Cipondoh & Kasie Kemas Kelurahan",
    "- Kegiatan rutin PSN (Pemberantasan Sarang Nyamuk) setiap Jumat pagi.\n- Laporan kasus Demam Berdarah Dengue (DBD) di salah satu blok pemukiman.",
    """{
  "form_type": "KEMENKES_JUMANTIK_PJB",
  "tanggal_pemeriksaan": "YYYY-MM-DD",
  "rt_rw": "01/03",
  "total_rumah_diperiksa": 25,
  "rumah_positif_jentik": [
    { "no_rumah": "Blok D No 14", "pemilik": "String", "lokasi_jentik": "BAK_MANDI | POT_BUNGA | DISPENSER | PENAMPUNGAN_AIR" }
  ],
  "angka_bebas_jentik_abj": 96.0
}""",
    "1. Hitung Angka Bebas Jentik (ABJ) otomatis: `(Rumah Negatif / Total Diperiksa) * 100%`.\n2. Jika ABJ < 95%, beri sinyal peringatan waspada DBD ke grup WhatsApp RW dan Puskesmas.\n3. Kirim notifikasi rekomendasi abate/fogging ke Kasie Trantib Kelurahan."
)

# 6. Linmas Trantib
write_guide(
    r"00_STANDAR_NASIONAL\06_kader_linmas_trantib",
    "BUKU JURNAL POS KAMLING & LAPORAN GANGGUAN KAMTIBMAS",
    "Kementerian Dalam Negeri RI & Satpol PP / Seksi Trantib Kelurahan",
    "Anggota Satgas Linmas (Hansip) & Petugas Pos Ronda RW",
    "Kasi Trantib Kelurahan, Babinsa, dan Bhabinkamtibmas",
    "- Terjadi insiden darurat keamanan, tawuran pemuda, atau pencurian.\n- Laporan absensi dan mutasi penjagaan pos kamling malam.\n- Panggilan SOS darurat dari aplikasi warga.",
    """{
  "form_type": "TRANTIB_JURNAL_KAMTIBMAS",
  "tanggal": "YYYY-MM-DD",
  "regu_jaga": ["Nama 1", "Nama 2"],
  "lokasi_posko": "Pos Ronda Blok D RW 03",
  "insiden_keamanan": [
    { "jam": "02:15", "jenis_kejadian": "PENCURIAN | TAWURAN | KEBOCORAN_GAS | MEDIASI_WARGA", "lokasi": "String", "status_penyelesaian": "SELESAI_DAMAI | DILIMPAHKAN_POLSEK" }
  ],
  "kondisi_posko_lora": "AKTIF_ONLINE"
}""",
    "1. Catat kejadian harian dan integrasikan dengan log tombol SOS DaraBaru.\n2. Jika insiden kriminal eskalasi, kirim alert langsung ke kontak WhatsApp SPKT Polsek Cipondoh.\n3. Siapkan rekap trantibum mingguan untuk Kasie Trantib."
)

# 7. 6 SPM Tangerang
write_guide(
    r"01_BANTEN\KOTA_TANGERANG\01_kader_6_spm_tangerang",
    "INSTRUMEN 6 STANDAR PELAYANAN MINIMAL (SPM) KOTA TANGERANG",
    "Pemerintah Kota Tangerang (Sekretariat Bersama SPM Bappeda Kota Tangerang)",
    "Kader 6 SPM Kelurahan Cipondoh Indah",
    "Camat Cipondoh, Bappeda Kota Tangerang, dan Walikota",
    "- Pendataan warga yang belum terpenuhi hak 6 layanan dasar wajib Pemkot Tangerang (Pendidikan, Kesehatan, Pekerjaan Umum, Perumahan, Trantibum, Sosial).\n- Pemutakhiran target capaian SPM Kota Tangerang tahunan.",
    """{
  "form_type": "PEMKOT_TANGERANG_6_SPM",
  "wilayah": "KELURAHAN_CIPONDOH_INDAH",
  "blok_rw": "BLOK_D_RW_03",
  "indikator_6_spm": {
    "1_pendidikan": { "anak_usia_7_15_putus_sekolah": 2, "anak_usia_5_6_belum_paud": 1 },
    "2_kesehatan": { "bumil_kurang_anc": 1, "penderita_hipertensi_belum_obat": 7, "odgj_terlantar": 0 },
    "3_pekerjaan_umum": { "rumah_belum_akses_air_minum_layak": 3, "akses_sanitasi_tidak_layak": 4 },
    "4_perumahan_rakyat": { "rumah_tidak_layak_huni_rtlh": 2 },
    "5_trantibum": { "rawan_banjir_genangan": true, "rawan_kebakaran": false },
    "6_sosial": { "lansia_terlantar_butuh_bantuan": 1, "penyandang_disabilitas_berat": 1 }
  },
  "usulan_anggaran_pokir": ["BEDAH_RUMAH_RTLH", "PERBAIKAN_DRAINASE_PU", "BEASISWA_TANGERANG_CERDAS"]
}""",
    "1. Petakan 6 pilar SPM ke wilayah RT/RW.\n2. Tampilkan dashboard merah/kuning/hijau capaian SPM untuk Kasi Kemas dan Lurah.\n3. Jadikan bahan proposal Pokir Dewan RI/DPRD Kota Tangerang."
)

# 8. STBM Tangerang
write_guide(
    r"01_BANTEN\KOTA_TANGERANG\02_kader_stbm_rumah_sehat",
    "MONITORING 5 PILAR STBM RUMAH SEHAT KOTA TANGERANG",
    "Dinas Kesehatan Kota Tangerang & Puskesmas Cipondoh",
    "Kader Kesling (Kesehatan Lingkungan) Posyandu RW",
    "Sanitarian Puskesmas Cipondoh & Kasie Kemas",
    "- Survei sanitasi lingkungan berkala kelurahan sehat.\n- Usulan intervensi bantuan tangki septik komunal atau bedah drainase.",
    """{
  "form_type": "STBM_TANGERANG_5_PILAR",
  "nama_kk": "String",
  "alamat": "Blok D RT 02/03",
  "pilar_1_stop_babs": "LOLOS | GAGAL",
  "pilar_2_ctps": "LOLOS | GAGAL",
  "pilar_3_pamm_rt": "LOLOS | GAGAL",
  "pilar_4_psrt_sampah": "LOLOS | GAGAL",
  "pilar_5_spal_limbah": "LOLOS | GAGAL",
  "status_akhir": "RUMAH_SEHAT | BELUM_SEHAT",
  "rekomendasi_pokir": "PEMBANGUNAN_SEPTIC_TANK | PERBAIKAN_GOT"
}""",
    "1. Catat status 5 pilar per rumah.\n2. Buat peta sebaran rumah belum ber-septic-tank di Blok D Cipondoh Indah.\n3. Hasilkan file ekspor Excel resmi format Dinkes Kota Tangerang."
)

# 9. SPM Pendidikan
write_guide(
    r"01_BANTEN\KOTA_TANGERANG\03_kader_posyandu_spm_pendidikan",
    "DAFTAR ISIAN PESERTA POSYANDU SPM PENDIDIKAN (+ FOTO BUKTI)",
    "Dinas Pendidikan Kota Tangerang & Tim Penggerak PKK",
    "Kader SPM Pendidikan & Kader Posyandu Remaja",
    "Dinas Pendidikan Kota Tangerang & Koordinator SPM Kelurahan",
    "- Ditemukan anak usia 7-18 tahun yang putus sekolah (DO), rawan DO, atau ijazah tertahan di swasta.\n- Pengajuan beasiswa Tangerang Cerdas atau program kejar paket PKBM.",
    """{
  "form_type": "SPM_PENDIDIKAN_INDIVIDU",
  "nik_anak": "367104XXXXXXXXXX",
  "nama_anak": "String",
  "usia": 14,
  "status_sekolah": "BELUM_PERNAH | AKTIF | RAWAN_DO | PUTUS_SEKOLAH | LULUS_TIDAK_LANJUT",
  "sekolah_asal": "String",
  "alasan_do": "BIAYA | IJAZAH_TERTAHAN | BEKERJA | ZONASI | NIKAH_DINI | ABK",
  "lampiran_foto": {
    "foto_kk_akta": "URL_IMAGE_1",
    "foto_anak_ortu": "URL_IMAGE_2",
    "foto_rumah": "URL_IMAGE_3",
    "foto_raport_ijazah": "URL_IMAGE_4"
  },
  "rekomendasi": "BEASISWA_TANGERANG_CERDAS | ADVOKASI_IJAZAH | PAKET_B"
}""",
    "1. Validasi foto lampiran: pastikan 4 foto bukti lapangan terunggah sempurna.\n2. Susun berkas individu 2 halaman (Halaman 1 data isian, Halaman 2 foto bukti).\n3. Kirimkan laporan ke antrean print Rumah DaraBaru."
)

# 10. RTLH Bedah Rumah Tangerang
write_guide(
    r"01_BANTEN\KOTA_TANGERANG\04_kader_rtlh_bedah_rumah",
    "FORMULIR VERIFIKASI BEDAH RUMAH / RTLH KOTA TANGERANG",
    "Dinas Perumahan dan Permukiman (Perkim) Kota Tangerang",
    "Kader Pokja IV PKK & Tim Bedah Rumah Kelurahan",
    "Dinas Perkim Kota Tangerang & Fraksi DPRD/DPR RI (Pokir)",
    "- Pengusulan rumah warga tidak layak huni untuk program Bedah Rumah APBD / Pokir Dewan.\n- Verifikasi fisik kondisi atap, lantai, dan dinding rumah reyot.",
    """{
  "form_type": "PERKIM_RTLH_BEDAH_RUMAH",
  "nik_pemilik": "367104XXXXXXXXXX",
  "nama_pemilik": "String",
  "alamat": "Blok D RT 04/RW 03",
  "legalitas_tanah": "SERTIFIKAT_HAK_MILIK | AKTA_JUAL_BELI | GIRIK_TIDAK_SENGKETA",
  "kondisi_kerusakan": {
    "atap": "BOCOR_PARAH_KAYU_LAPUK",
    "dinding": "BILIK_BAMBU_REOT_SENG_BEKAS",
    "lantai": "TANAH_SEMEN_HANCUR"
  },
  "estimasi_bantuan_diperlukan": 25000000,
  "sumber_usulan": "POKIR_DEWAN_RI | APBD_KOTA_TANGERANG"
}""",
    "1. Pastikan tanah tidak sengketa (syarat mutlak bedah rumah).\n2. Susun proposal bedah rumah lengkap dengan foto fisik dan estimasi anggaran Rp 25 Juta per unit.\n3. Masukkan ke portofolio Pokir Dewan RI sponsor."
)

# 11. Carik Jakarta
write_guide(
    r"02_DKI_JAKARTA\PROVINSI_DKI\01_kader_carik_jakarta_dasawisma",
    "INSTRUMEN PENDATAAN KELUARGA SATU PINTU CARIK JAKARTA",
    "Dinas PPAPP Provinsi DKI Jakarta & Bappeda DKI",
    "Kader Dasa Wisma PKK Provinsi DKI Jakarta",
    "Lurah, Camat se-DKI Jakarta, dan Gubernur DKI",
    "- Pendataan terpadu tahunan seluruh warga DKI Jakarta.\n- Skrining multi-sektor (kependudukan, kesehatan, pendidikan, bansos KLJ/KPDJ).",
    """{
  "form_type": "DKI_CARIK_JAKARTA_DASAWISMA",
  "nomor_bangunan": "String",
  "nik_kepala": "317XXXXXXXXXXXXX",
  "status_kesejahteraan": "DESIL_1 | DESIL_2 | DESIL_3 | DESIL_4",
  "bansos_dki": ["KJP_PLUS", "KLJ_LANSIA", "KPDJ_DISABILITAS", "KARTU_ANAK_JAKARTA"]
}""",
    "1. Kompatibel penuh dengan skema Dasawisma DKI Jakarta untuk ekspansi DaraBaru ke Jakarta Barat/Selatan.\n2. Hasilkan laporan siap ekspor ke sistem Carik Jakarta."
)

# 12. KJP Plus
write_guide(
    r"02_DKI_JAKARTA\PROVINSI_DKI\02_kader_kjp_plus_pendidikan",
    "VERIFIKASI FAKTUALL KELAYAKAN KJP PLUS & KJMU DKI JAKARTA",
    "Dinas Pendidikan Provinsi DKI Jakarta & UPT P4OP",
    "Kader PKK / Tim Pendamping Sosial Sekolah",
    "Dinas Pendidikan DKI Jakarta & Bank DKI",
    "- Pendaftaran dan verifikasi ulang penerima Kartu Jakarta Pintar (KJP Plus) dan Kartu Jakarta Mahasiswa Unggul (KJMU).",
    """{
  "form_type": "DKI_VERVAL_KJP_PLUS",
  "nik_siswa": "317XXXXXXXXXXXXX",
  "nama_siswa": "String",
  "nama_sekolah": "String",
  "rekomendasi_kelayakan": "LAYAK_TERIMA | TIDAK_LAYAK_MAMPU"
}""",
    "1. Lakukan verifikasi faktual lapangan apakah siswa benar-benar dari keluarga tidak mampu.\n2. Hasilkan surat keterangan verifikasi kelurahan untuk Bank DKI."
)

print("ALL 12 GUIDES SUCCESSFULLY POPULATED!")
