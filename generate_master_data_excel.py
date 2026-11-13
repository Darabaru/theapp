import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

# Create workbook
wb = openpyxl.Workbook()
wb.remove(wb.active) # Remove default sheet

# Colors & Styling Palette (DaraBaru Cobalt Blue Theme)
NAVY_HEADER = "1E3A8A"      # Blue 900
BLUE_SUBHEADER = "2563EB"   # Blue 600
LIGHT_BG = "F8FAFC"         # Slate 50
BORDER_COLOR = "CBD5E1"     # Slate 300
ACCENT_GREEN = "16A34A"     # Green 600
ACCENT_AMBER = "D97706"     # Amber 600

font_title = Font(name="Segoe UI", size=14, bold=True, color="FFFFFF")
font_section = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
font_header = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
font_data = Font(name="Segoe UI", size=9)
font_data_bold = Font(name="Segoe UI", size=9, bold=True)
font_req_yes = Font(name="Segoe UI", size=9, bold=True, color="DC2626") # Red
font_req_no = Font(name="Segoe UI", size=9, color="64748B")

fill_title = PatternFill(start_color=NAVY_HEADER, end_color=NAVY_HEADER, fill_type="solid")
fill_header = PatternFill(start_color=BLUE_SUBHEADER, end_color=BLUE_SUBHEADER, fill_type="solid")
fill_zebra = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
fill_white = PatternFill(start_color="FFFFFF", end_color="FFFFFF", fill_type="solid")

thin_border = Border(
    left=Side(style='thin', color=BORDER_COLOR),
    right=Side(style='thin', color=BORDER_COLOR),
    top=Side(style='thin', color=BORDER_COLOR),
    bottom=Side(style='thin', color=BORDER_COLOR)
)

def style_table(ws, title, headers, data, start_row=1):
    # Title Banner
    ws.merge_cells(start_row=start_row, start_column=1, end_row=start_row, end_column=len(headers))
    title_cell = ws.cell(row=start_row, column=1, value=title)
    title_cell.font = font_title
    title_cell.fill = fill_title
    title_cell.alignment = Alignment(horizontal="left", vertical="center", indent=1)
    ws.row_dimensions[start_row].height = 35
    
    # Header Row
    header_row = start_row + 1
    ws.row_dimensions[header_row].height = 24
    for col_idx, h in enumerate(headers, 1):
        c = ws.cell(row=header_row, column=col_idx, value=h)
        c.font = font_header
        c.fill = fill_header
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        c.border = thin_border
        
    # Data Rows
    current_row = header_row + 1
    for r_idx, row_values in enumerate(data):
        ws.row_dimensions[current_row].height = 20
        is_even = (r_idx % 2 == 0)
        row_fill = fill_white if is_even else fill_zebra
        
        for col_idx, val in enumerate(row_values, 1):
            c = ws.cell(row=current_row, column=col_idx, value=val)
            c.font = font_data
            c.fill = row_fill
            c.border = thin_border
            
            # Alignments
            if col_idx in [1, 3]: # No or Tipe
                c.alignment = Alignment(horizontal="center", vertical="center")
            elif col_idx == 4 and val in ["YA", "TIDAK"]: # Wajib?
                c.alignment = Alignment(horizontal="center", vertical="center")
                c.font = font_req_yes if val == "YA" else font_req_no
            elif col_idx == 2: # Field name
                c.alignment = Alignment(horizontal="left", vertical="center")
                c.font = font_data_bold
            else:
                c.alignment = Alignment(horizontal="left", vertical="center")
        current_row += 1
        
    # Auto-fit column widths
    for col in ws.columns:
        max_len = max(len(str(cell.value or '')) for cell in col)
        col_letter = get_column_letter(col[0].column)
        ws.column_dimensions[col_letter].width = min(max(max_len + 3, 12), 55)
        
    return current_row + 1

# ==========================================
# SHEET 1: RINGKASAN ROLE (00_Ringkasan_Role)
# ==========================================
ws0 = wb.create_sheet(title="00_Ringkasan_Role")
headers0 = ["No", "Kode Role", "Nama Role", "Tanggung Jawab Utama", "Antarmuka Akses", "Tabel Master Utama"]
data0 = [
    [1, "WARGA", "Warga / Consumer", "Penerima manfaat sembako & gizi, wajib isi aspirasi, klaim voucher, tebus di warung.", "Mobile PWA Warga", "users_warga"],
    [2, "CALON_DEWAN", "Calon Dewan (Kandidat)", "Funder program voucher, profil Instagram-style, feed 4:3, story 24j, serap aspirasi.", "Mobile Dashboard Dewan", "users_calon_dewan"],
    [3, "KADER_VERIFIKATOR", "Kader Lapangan (3 Sub-Role)", "Survei rumah, validasi KTP offline, beban pembuktian sanggahan, serah terima.", "Mobile App Petugas", "users_kader"],
    [4, "WARUNG_UMKM", "Warung Mitra UMKM", "Stok fisik sembako, scan dynamic QR voucher warga, terima pencairan saldo.", "Merchant Partner App", "users_merchants"],
    [5, "PARTAI_VERIFIED", "Partai Politik Verified", "Master tenant zonasi caleg, pengawasan perolehan dapil, cegah kanibalisasi internal.", "Web Portal Partai", "parties_verified"],
    [6, "PERUSAHAAN_CSR", "Korporasi Funder CSR", "Penyalur dana CSR non-APBD, pelaporan audit insentif pajak PP 93/2010.", "Web Portal CSR", "corporate_csr_funders"],
    [7, "KELURAHAN_POSYANDU", "Fasilitas Publik (Posyandu)", "Pengusul program gizi balita stunting & lansia berbasis data penimbangan.", "Web/Mobile Admin", "public_service_hosts"],
    [8, "SUPERADMIN", "DaraBaru Core (Russell)", "Pusat kliring kuota voucher, arbitrase sengketa, deteksi fraud, monitor kas & margin.", "Central Web Panel", "superadmin_users"]
]
style_table(ws0, "MASTER RINGKASAN 8 ROLE UTAMA DARABARU", headers0, data0)

# ==========================================
# SHEET 2: WARGA (01_Warga_Consumer)
# ==========================================
ws1 = wb.create_sheet(title="01_Warga_Consumer")
headers_dict = ["No", "Nama Kolom (Field)", "Tipe Data", "Wajib?", "Deskripsi & Kegunaan", "Aturan Bisnis & Validasi"]
data1 = [
    [1, "warga_id", "UUID (PK)", "YA", "Kunci unik akun warga", "Auto-generated UUIDv4"],
    [2, "phone_number", "VARCHAR(15)", "YA", "Nomor WhatsApp aktif", "Unique, kredensial login OTP WA"],
    [3, "full_name", "VARCHAR(150)", "YA", "Nama lengkap sesuai KTP", "Wajib huruf kapital/standar KTP"],
    [4, "avatar_url", "TEXT", "TIDAK", "Foto profil tampilan", "Format JPG/PNG, maks 2MB"],
    [5, "selfie_verification_url", "TEXT", "YA", "Foto selfie biometrik", "Wajah tampak jelas tanpa kacamata hitam"],
    [6, "house_photo_url", "TEXT", "YA", "Foto tampak depan rumah", "Wajib terlihat plang/nomor rumah"],
    [7, "household_cluster_id", "UUID (FK)", "YA", "ID pengelompokan 1 atap", "Irisan GPS + Alamat (Anti dobel klaim)"],
    [8, "nik_hash", "CHAR(64)", "YA", "SHA-256 Hash NIK", "Unique satu arah, NIK mentah di Cold Vault"],
    [9, "birth_date", "DATE", "YA", "Tanggal lahir", "Kalkulasi umur otomatis di sistem"],
    [10, "gender", "CHAR(1)", "YA", "Jenis kelamin", "Nilai 'L' atau 'P'"],
    [11, "marital_status", "VARCHAR(20)", "YA", "Status pernikahan", "BELUM_MENIKAH / MENIKAH / CERAI_HIDUP / CERAI_MATI"],
    [12, "employment_status", "VARCHAR(30)", "YA", "Status pekerjaan", "BEKERJA / PENGANGGURAN / WIRAUSAHA / IBU_RT"],
    [13, "workplace_sector", "VARCHAR(100)", "TIDAK", "Sektor pekerjaan", "Contoh: Buruh Pabrik, Ojol, Guru Honor"],
    [14, "address_street", "TEXT", "YA", "Nama jalan & patokan", "Alamat domisili fisik"],
    [15, "rt", "VARCHAR(3)", "YA", "Nomor RT", "Format 3 digit angka (contoh: '003')"],
    [16, "rw", "VARCHAR(3)", "YA", "Nomor RW", "Format 3 digit angka (contoh: '002')"],
    [17, "kelurahan", "VARCHAR(100)", "YA", "Kelurahan domisili", "Contoh: 'Cipondoh Indah'"],
    [18, "kecamatan", "VARCHAR(100)", "YA", "Kecamatan domisili", "Contoh: 'Cipondoh'"],
    [19, "latitude", "DECIMAL(10,8)", "YA", "Koordinat GPS Latitude", "Akurasi titik rumah < 10 meter"],
    [20, "longitude", "DECIMAL(11,8)", "YA", "Koordinat GPS Longitude", "Akurasi titik rumah < 10 meter"],
    [21, "family_dependents_count", "INT", "YA", "Jumlah jiwa keluarga", "Minimal 1 jiwa"],
    [22, "has_toddler_or_pregnant", "BOOLEAN", "YA", "Ada balita / ibu hamil?", "True = Prioritas voucher gizi Posyandu"],
    [23, "has_elderly", "BOOLEAN", "YA", "Ada lansia >= 60 tahun?", "True = Prioritas bansos sembako"],
    [24, "is_mobility_impaired", "BOOLEAN", "YA", "Hambatan fisik / difabel", "True = Otomatis dikunci opsi DELIVERY"],
    [25, "emergency_contact_phone", "VARCHAR(15)", "TIDAK", "Nomor kontak kerabat", "HP anak/tetangga pendamping lansia"],
    [26, "personal_qr_secret", "VARCHAR(64)", "YA", "Token QR identitas warga", "Random string untuk discan kader di rumah"],
    [27, "referral_code", "VARCHAR(12)", "YA", "Kode rujukan unik", "Unique, format: RUS-CP-XXX"],
    [28, "referred_by_code", "VARCHAR(12)", "TIDAK", "Kode pengundang", "Validasi kode warga yang mengajak"],
    [29, "referral_balance_idr", "NUMERIC(12,2)", "YA", "Poin reward referral", "Non-tunai, hanya bisa ditebus ke voucher"],
    [30, "verification_status", "VARCHAR(20)", "YA", "Status kelayakan warga", "DRAFT -> TERJADWAL -> VERIFIED_ELIGIBLE -> DITOLAK"],
    [31, "is_active", "BOOLEAN", "YA", "Status akun", "Default: True"]
]
style_table(ws1, "MASTER TABEL 01: PENGGUNA WARGA (users_warga)", headers_dict, data1)

# ==========================================
# SHEET 3: CALON DEWAN (02_Calon_Dewan)
# ==========================================
ws2 = wb.create_sheet(title="02_Calon_Dewan")
data2 = [
    [1, "dewan_id", "UUID (PK)", "YA", "Kunci unik calon dewan", "Auto-generated UUIDv4"],
    [2, "phone_number", "VARCHAR(15)", "YA", "Nomor WhatsApp login", "Unique, akses mobile dashboard dewan"],
    [3, "full_name_with_title", "VARCHAR(150)", "YA", "Nama lengkap & gelar", "Contoh: Andi Pratama, S.E."],
    [4, "popular_name", "VARCHAR(100)", "YA", "Nama sapaan kampanye", "Nama di spanduk / baliho"],
    [5, "political_party_id", "UUID (FK)", "YA", "Partai pengusung", "Relasi ke Master parties_verified"],
    [6, "electoral_level", "VARCHAR(20)", "YA", "Tingkatan dewan", "DPRD_KOTA / DPRD_PROV / DPR_RI"],
    [7, "plain_level_title", "VARCHAR(100)", "YA", "Bahasa rakyat dewan", "'Dewan Urusan Kota Kita' / 'Dewan Nasional'"],
    [8, "dapil_name", "VARCHAR(150)", "YA", "Nama Daerah Pemilihan", "Contoh: 'Dapil 3 Kota Tangerang'"],
    [9, "dapil_covered_districts", "TEXT", "YA", "Kecamatan cakupan", "'Kec. Cipondoh & Kec. Pinang'"],
    [10, "dapil_covered_villages", "JSONB", "YA", "Daftar kelurahan dapil", "Array nama 16 kelurahan di Dapil 3"],
    [11, "ballot_number", "INT", "YA", "Nomor urut caleg", "Nomor di kertas suara resmi KPU"],
    [12, "commission_focus", "VARCHAR(100)", "YA", "Bahasa rakyat komisi", "'Komisi IV: Beras Murah & Posyandu'"],
    [13, "what_can_help_desc", "TEXT", "YA", "Edukasi wewenang warga", "1 paragraf bantuan nyata yang bisa diperjuangkan"],
    [14, "avatar_url", "TEXT", "YA", "Foto profil resmi", "Format rasio 1:1 formal"],
    [15, "cover_banner_url", "TEXT", "TIDAK", "Banner sampul profil", "Format rasio 16:9 banner"],
    [16, "bio_summary", "VARCHAR(255)", "YA", "Bio profil dewan", "Maks. 250 karakter visi & komitmen"],
    [17, "external_link_url", "TEXT", "TIDAK", "Tautan aspirasi resmi", "Website pemenangan / WhatsApp Center"],
    [18, "office_address_public", "TEXT", "TIDAK", "Alamat posko fisik", "Alamat rumah aspirasi konstituen"],
    [19, "total_quota_purchased", "INT", "YA", "Total kuota dibeli", "Akumulasi kuota paket voucher didanai"],
    [20, "total_quota_redeemed", "INT", "YA", "Total kuota terserap", "Jumlah paket yang sampai di tangan warga"],
    [21, "total_unique_voters", "INT", "YA", "Total pemilih unik", "Jumlah kepala keluarga terverifikasi"],
    [22, "service_rating_score", "DECIMAL(3,2)", "YA", "Skor kepuasan warga", "Rata-rata rating testimoni (1.00 - 5.00)"],
    [23, "is_verified_candidate", "BOOLEAN", "YA", "Verifikasi KPU/Partai", "Default: True"]
]
style_table(ws2, "MASTER TABEL 02: CALON DEWAN (users_calon_dewan)", headers_dict, data2)

# ==========================================
# SHEET 4: KADER VERIFIKATOR (03_Kader)
# ==========================================
ws3 = wb.create_sheet(title="03_Kader_Verifikator")
data3 = [
    [1, "kader_id", "UUID (PK)", "YA", "Kunci unik akun kader", "Auto-generated UUIDv4"],
    [2, "phone_number", "VARCHAR(15)", "YA", "Nomor WhatsApp login", "Unique, kredensial login aplikasi petugas"],
    [3, "full_name", "VARCHAR(150)", "YA", "Nama lengkap kader", "Sesuai KTP"],
    [4, "avatar_url", "TEXT", "TIDAK", "Foto berseragam DaraBaru", "Identitas visual resmi relawan"],
    [5, "sub_role", "VARCHAR(30)", "YA", "Sub-spesialisasi tugas", "KADER_POSYANDU / KADER_TERITORIAL / KADER_DONASI"],
    [6, "assigned_kelurahan", "VARCHAR(100)", "YA", "Kelurahan penugasan", "Wilayah tugas survei (misal: Cipondoh Indah)"],
    [7, "assigned_rw", "VARCHAR(3)", "YA", "RW binaan survei", "Nomor RW fokus tugas"],
    [8, "badge_id_number", "VARCHAR(50)", "YA", "Nomor ID lencana", "Nomor registrasi relawan terakreditasi"],
    [9, "total_surveys_approved", "INT", "YA", "Total warga lolos", "Rumah yang divalidasi sah"],
    [10, "total_surveys_rejected", "INT", "YA", "Total penolakan", "Sanggahan data fiktif berbukti otentik"],
    [11, "is_active", "BOOLEAN", "YA", "Status keaktifan tugas", "Default: True"]
]
style_table(ws3, "MASTER TABEL 03: KADER VERIFIKATOR (users_kader)", headers_dict, data3)

# ==========================================
# SHEET 5: WARUNG UMKM (04_Warung_UMKM)
# ==========================================
ws4 = wb.create_sheet(title="04_Warung_UMKM")
data4 = [
    [1, "merchant_id", "UUID (PK)", "YA", "Kunci unik warung", "Auto-generated UUIDv4"],
    [2, "phone_number", "VARCHAR(15)", "YA", "Nomor WhatsApp pemilik", "Unique, login Merchant Partner App"],
    [3, "store_name", "VARCHAR(150)", "YA", "Nama warung kelontong", "Contoh: Warung Sumber Rezeki"],
    [4, "owner_name", "VARCHAR(150)", "YA", "Nama pemilik warung", "Sesuai KTP"],
    [5, "owner_nik_hash", "CHAR(64)", "YA", "Hash SHA-256 NIK pemilik", "Kredensial tersimpan aman"],
    [6, "store_photo_url", "TEXT", "YA", "Foto tampak depan toko", "Menampilkan plang toko & etalase beras"],
    [7, "address_text", "TEXT", "YA", "Alamat fisik lengkap", "Lokasi penukaran sembako"],
    [8, "rt", "VARCHAR(3)", "YA", "Nomor RT warung", "Format 3 digit"],
    [9, "rw", "VARCHAR(3)", "YA", "Nomor RW warung", "Format 3 digit"],
    [10, "kelurahan", "VARCHAR(100)", "YA", "Kelurahan warung", "Contoh: Cipondoh Indah"],
    [11, "latitude", "DECIMAL(10,8)", "YA", "GPS Latitude Warung", "Pencarian radius terdekat warga"],
    [12, "longitude", "DECIMAL(11,8)", "YA", "GPS Longitude Warung", "Pencarian radius terdekat warga"],
    [13, "physical_stock_quota", "INT", "YA", "Stok fisik sembako di toko", "Beras/paket siap tebus di warung"],
    [14, "wallet_balance_idr", "NUMERIC(14,2)", "YA", "Saldo siap cairkan", "Bertambah otomatis setiap scan voucher sukses"],
    [15, "bank_name", "VARCHAR(50)", "YA", "Nama bank pencairan", "BCA, BRI, Mandiri, BNI, dll"],
    [16, "bank_account_number", "VARCHAR(50)", "YA", "Nomor rekening bank", "Tujuan transfer pencairan dana"],
    [17, "bank_account_holder", "VARCHAR(150)", "YA", "Nama pemilik rekening", "Wajib cocok dengan nama pemilik warung"],
    [18, "total_packages_redeemed", "INT", "YA", "Total paket ditebus", "Akumulasi transaksi sukses"],
    [19, "is_store_open", "BOOLEAN", "YA", "Jam operasional buka", "Toggle aktif/nonaktif di Merchant App"]
]
style_table(ws4, "MASTER TABEL 04: WARUNG MITRA UMKM (users_merchants)", headers_dict, data4)

# ==========================================
# SHEET 6: TRANSAKSI & VOUCHER (05_Voucher_Transaksi)
# ==========================================
ws5 = wb.create_sheet(title="05_Voucher_Transaksi")
data5 = [
    [1, "voucher_id", "UUID (PK)", "YA", "Kunci unik voucher", "Auto-generated UUIDv4"],
    [2, "voucher_code", "VARCHAR(32)", "YA", "Kode tiket alfanumerik", "Unique, contoh: DB-CP-202601"],
    [3, "program_id", "UUID (FK)", "YA", "Program asal voucher", "Relasi ke voucher_programs"],
    [4, "warga_id", "UUID (FK)", "YA", "Penerima manfaat", "Relasi ke users_warga"],
    [5, "household_cluster_id", "UUID (FK)", "YA", "ID rumah tangga", "Kunci anti-dobel klaim per rumah"],
    [6, "fulfillment_choice", "VARCHAR(20)", "YA", "Metode penyerahan", "PICKUP_MERCHANT / DELIVERY_RELAWAN"],
    [7, "assigned_merchant_id", "UUID (FK)", "TIDAK", "Warung tujuan ambil", "Null jika opsi delivery"],
    [8, "dynamic_qr_token", "VARCHAR(64)", "YA", "Token QR dinamis", "Berputar acak setiap 60 detik (Anti-screenshot)"],
    [9, "claim_status", "VARCHAR(20)", "YA", "Status klaim", "CLAIMED -> REDEEMED / DELIVERED / EXPIRED"],
    [10, "claimed_at", "TIMESTAMP", "YA", "Waktu warga klaim", "Tercatat presisi jam:menit:detik"],
    [11, "redeemed_at", "TIMESTAMP", "TIDAK", "Waktu barang diserahkan", "Diisi saat scan warung/kurir sukses"],
    [12, "expires_at", "TIMESTAMP", "YA", "Batas waktu tebus", "Maks. 2 x 24 jam sebelum kuota di-refund"]
]
style_table(ws5, "MASTER TABEL 05: TRANSAKSI E-VOUCHER (claimed_vouchers)", headers_dict, data5)

# Save workbook
excel_path = r"E:\darabaru\Master_tabel_darabaru\MASTER_DATA_DICTIONARY_DARABARU.xlsx"
wb.save(excel_path)
print(f"SUCCESS: Saved to {excel_path}")
