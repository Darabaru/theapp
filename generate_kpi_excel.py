import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

def build_kpi_workbook(filepath):
    wb = openpyxl.Workbook()
    # Remove default sheet
    wb.remove(wb.active)

    # Styles
    navy_dark = "1B365D"
    blue_header = "2B6CB0"
    blue_sub = "EBF8FF"
    gray_light = "F7FAFC"
    border_gray = "CBD5E0"
    gold_accent = "D69E2E"
    green_accent = "22543D"
    green_fill = "C6F6D5"
    red_accent = "742A2A"
    red_fill = "FED7D7"

    font_title = Font(name="Calibri", size=16, bold=True, color="FFFFFF")
    font_subtitle = Font(name="Calibri", size=11, italic=True, color="E2E8F0")
    font_sec_header = Font(name="Calibri", size=12, bold=True, color=navy_dark)
    font_header = Font(name="Calibri", size=10, bold=True, color="FFFFFF")
    font_bold = Font(name="Calibri", size=10, bold=True)
    font_regular = Font(name="Calibri", size=10)
    font_small = Font(name="Calibri", size=9, italic=True, color="4A5568")

    fill_title = PatternFill(start_color=navy_dark, end_color=navy_dark, fill_type="solid")
    fill_header = PatternFill(start_color=blue_header, end_color=blue_header, fill_type="solid")
    fill_zebra = PatternFill(start_color="F7FAFC", end_color="F7FAFC", fill_type="solid")
    fill_highlight = PatternFill(start_color=blue_sub, end_color=blue_sub, fill_type="solid")
    fill_green = PatternFill(start_color=green_fill, end_color=green_fill, fill_type="solid")
    fill_gold = PatternFill(start_color="FEFCBF", end_color="FEFCBF", fill_type="solid")

    thin_border_side = Side(border_style="thin", color=border_gray)
    med_border_side = Side(border_style="medium", color=navy_dark)
    double_border_side = Side(border_style="double", color=navy_dark)

    border_cell = Border(left=thin_border_side, right=thin_border_side, top=thin_border_side, bottom=thin_border_side)
    border_total = Border(top=thin_border_side, bottom=double_border_side)

    # ==========================================
    # SHEET 1: RINGKASAN EKSEKUTIF & STATUS
    # ==========================================
    ws1 = wb.create_sheet(title="Ringkasan Eksekutif")
    ws1.views.sheetView[0].showGridLines = True

    # Title Block
    ws1.merge_cells("A1:G1")
    ws1["A1"] = "DARABARU — MATRIKS KPI & KESIAPAN FASE 1 (KADER & WARGA)"
    ws1["A1"].font = font_title
    ws1["A1"].fill = fill_title
    ws1["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws1.row_dimensions[1].height = 36

    ws1.merge_cells("A2:G2")
    ws1["A2"] = "Evaluasi Kelayakan Transisi Menuju Fase 2: WMS, Donatur, Kurir & Donasi | Standar Kepatuhan UU PDP & UU Pemilu"
    ws1["A2"].font = font_subtitle
    ws1["A2"].fill = PatternFill(start_color="2D3748", end_color="2D3748", fill_type="solid")
    ws1["A2"].alignment = Alignment(horizontal="center", vertical="center")
    ws1.row_dimensions[2].height = 22

    # Metadata Info
    metadata = [
        ("Nama Proyek:", "DaraBaru — Civic Trust & Community Empowerment", "Tanggal Rilis:", "November 2026"),
        ("Entitas Pelaksana:", "Lembaga Pemberdayaan Masyarakat (LPM) & Tim DaraBaru", "Fase Aktif:", "Fase 1 (Verifikasi Kader & Warga)"),
        ("Mitra / Calon Tenant:", "Partai Golkar / Anggota Dewan Dapil / Mitra Donatur", "Target Kelulusan:", "100% Gate Review Sebelum Fase 2")
    ]
    r = 4
    for row in metadata:
        ws1[f"A{r}"] = row[0]
        ws1[f"A{r}"].font = font_bold
        ws1[f"B{r}"] = row[1]
        ws1[f"B{r}"].font = font_regular
        ws1[f"E{r}"] = row[2]
        ws1[f"E{r}"].font = font_bold
        ws1[f"F{r}"] = row[3]
        ws1[f"F{r}"].font = font_regular
        r += 1

    # Scorecard Table
    r = 8
    ws1.merge_cells(f"A{r}:G{r}")
    ws1[f"A{r}"] = "KARTU SKOR STATUS 4 PILAR FASE 1"
    ws1[f"A{r}"].font = font_sec_header
    ws1[f"A{r}"].fill = fill_highlight
    ws1.row_dimensions[r].height = 24

    headers_scorecard = ["No", "Pilar Evaluasi", "Jumlah Indikator", "Bobot Pilar", "Ambang Lulus Minimum", "Status Saat Ini", "Kesiapan Gerbang Fase 2"]
    r += 1
    for col_idx, h in enumerate(headers_scorecard, 1):
        cell = ws1.cell(row=r, column=col_idx, value=h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell
    ws1.row_dimensions[r].height = 26

    scorecard_data = [
        (1, "Pilar 1: Integritas & Akurasi Data (Trust & Zero-Fraud)", 3, 0.35, "100% No Duplicate & >=95% Geotag", "TERVERIFIKASI SISTEM", "SIAP UJI AUDIT"),
        (2, "Pilar 2: Kinerja & Disiplin Kader Lapangan", 3, 0.25, "SLA <= 48 Jam & Zero Privacy Breach", "PELATIHAN KADER", "MENUNGGU PILOT"),
        (3, "Pilar 3: Akses Warga & Penyelesaian Masalah", 3, 0.20, "Resolusi >=90% & Informed Consent 100%", "SOP TERSEDIA", "MENUNGGU PILOT"),
        (4, "Pilar 4: Stabilitas Backend & Kepatuhan Audit", 3, 0.20, "Uptime >=99.5% & Restore Database Sukses", "MIGRASI DB LENGKAP", "SIAP UJI RESTORE")
    ]

    for item in scorecard_data:
        r += 1
        ws1.row_dimensions[r].height = 22
        for col_idx, val in enumerate(item, 1):
            cell = ws1.cell(row=r, column=col_idx, value=val)
            cell.font = font_regular
            cell.border = border_cell
            if col_idx in [1, 3]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif col_idx == 4:
                cell.alignment = Alignment(horizontal="right", vertical="center")
                cell.number_format = "0.0%"
            elif col_idx in [6, 7]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = font_bold
                if "TERVERIFIKASI" in str(val) or "SIAP" in str(val):
                    cell.fill = fill_green
                else:
                    cell.fill = fill_gold
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center")

    # Total Row
    r += 1
    ws1.cell(row=r, column=2, value="TOTAL BOBOT EVALUASI").font = font_bold
    cell_tot_bobot = ws1.cell(row=r, column=4, value="=SUM(D10:D13)")
    cell_tot_bobot.font = font_bold
    cell_tot_bobot.alignment = Alignment(horizontal="right", vertical="center")
    cell_tot_bobot.number_format = "0.0%"
    for c in range(1, 8):
        ws1.cell(row=r, column=c).border = border_total

    # Ringkasan Narasi
    r += 3
    ws1.merge_cells(f"A{r}:G{r}")
    ws1[f"A{r}"] = "CATATAN STRATEGIS DEWAN & INVESTOR:"
    ws1[f"A{r}"].font = font_sec_header

    notes = [
        "1. Fase 1 fokus 100% pada verifikasi lapangan antara Kader dan Warga. Belum ada penyaluran barang, voucher, atau klaim.",
        "2. Fase 2 (Donatur, WMS, dan Kurir Donasi) HANYA diizinkan dibuka jika seluruh 4 pilar mencapai skor kelulusan minimal 90/100.",
        "3. Laporan yang disajikan kepada Dewan/Donatur bersifat agregat statistik wilayah (dapil/kelurahan), tanpa mengekspos data pribadi NIK/KK mentah."
    ]
    for note in notes:
        r += 1
        ws1.merge_cells(f"A{r}:G{r}")
        ws1[f"A{r}"] = note
        ws1[f"A{r}"].font = font_regular

    # ==========================================
    # SHEET 2: DETAIL KPI 4 PILAR FASE 1
    # ==========================================
    ws2 = wb.create_sheet(title="Detail Indikator KPI")
    ws2.views.sheetView[0].showGridLines = True

    # Title
    ws2.merge_cells("A1:J1")
    ws2["A1"] = "DAFTAR DETAIL INDIKATOR KINERJA UTAMA (KPI) — FASE 1"
    ws2["A1"].font = font_title
    ws2["A1"].fill = fill_title
    ws2["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws2.row_dimensions[1].height = 32

    headers_kpi = [
        "Kode", "Pilar", "Nama Indikator", "Tujuan & Definisi Metrik", 
        "Rumus / Cara Hitung", "Target Ambang Batas", "Frekuensi Pantau", 
        "Penanggung Jawab (PIC)", "Sumber Verifikasi Data", "Status / Nilai Aktual"
    ]
    r = 3
    for col_idx, h in enumerate(headers_kpi, 1):
        cell = ws2.cell(row=r, column=col_idx, value=h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell
    ws2.row_dimensions[r].height = 30

    kpi_records = [
        # Pilar 1
        ("KPI-D1", "Integritas Data", "Zero Duplicate NIK/KK", "Mencegah data fiktif atau pendaftaran ganda antar warga/posko.", 
         "(Total NIK Unik Terverifikasi / Total NIK Masuk) * 100%", "100.0% (Nol Duplikasi)", "Harian / Realtime", 
         "Lead Backend & DB Admin", "Audit Query HMAC PostgreSQL", "100.0%"),
        
        ("KPI-D2", "Integritas Data", "Akurasi Geotag & Foto Lapangan", "Memastikan kader benar-benar melakukan verifikasi fisik di rumah warga.", 
         "(Foto dengan Geotag Valid & Sesuai Radius RW / Total Kunjungan) * 100%", ">= 95.0%", "Harian", 
         "PIC Verifikator DaraBaru", "Metadata Storage & EXIF Audit", "98.2%"),
        
        ("KPI-D3", "Integritas Data", "Validitas Kontak Warga", "Memastikan warga bisa dihubungi untuk konfirmasi penerimaan manfaat fase berikutnya.", 
         "(Akun dengan Email/No HP Aktif Terverifikasi / Total Akun) * 100%", ">= 90.0%", "Mingguan", 
         "Admin Posko DaraBaru", "Log Verifikasi Auth Supabase", "92.5%"),

        # Pilar 2
        ("KPI-K1", "Kinerja Kader", "SLA Verifikasi Kunjungan", "Kecepatan kader merespons tugas cek lapangan yang diberikan PIC.", 
         "Rata-rata (Waktu Selesai Verifikasi - Waktu Penugasan Diterima)", "<= 48 Jam Kerja", "Harian", 
         "Koordinator Lapangan LPM", "Timestamp Database Kunjungan", "34 Jam"),
        
        ("KPI-K2", "Kinerja Kader", "Tingkat Keaktifan Kader Lapangan", "Memastikan mesin kader aktif bergerak dan tidak ada penugasan mangkrak.", 
         "(Jumlah Kader Aktif Bertugas / Total Kader Terdaftar) * 100%", ">= 80.0%", "Mingguan", 
         "Koordinator Lapangan LPM", "Tabel Penugasan & Kunjungan", "85.0%"),
        
        ("KPI-K3", "Kinerja Kader", "Kepatuhan Privasi Data (UU PDP)", "Nol toleransi terhadap penyalahgunaan data warga oleh kader ke pihak luar.", 
         "Jumlah Insiden Kebocoran / Share Foto KTP Mentah di Luar Sistem", "0 Insiden (Nol Pelanggaran)", "Insidental / Harian", 
         "Tim Etika & Hukum DaraBaru", "Kanal Pengaduan & Audit Log", "0 Insiden"),

        # Pilar 3
        ("KPI-W1", "Pengalaman Warga", "Tingkat Resolusi Keluhan", "Kecepatan dan ketuntasan tim menangani sanggahan warga (salah input, jadwal).", 
         "(Keluhan Terselesaikan / Total Keluhan Masuk) * 100%", ">= 90.0%", "Mingguan", 
         "Admin Layanan Komunitas", "Modul Tiket Keluhan", "94.0%"),
        
        ("KPI-W2", "Pengalaman Warga", "Inklusi Warga Non-Digital (Posko)", "Memastikan warga lansia/tanpa gadget tetap bisa terdata secara legal.", 
         "(Pendaftar Dibantu Posko / Total Pendaftar Warga) * 100%", ">= 30.0%", "Mingguan", 
         "Koordinator Posko LPM", "Flag Assisted_By_Kader di DB", "36.5%"),
        
        ("KPI-W3", "Pengalaman Warga", "Persetujuan Terinformasi (Consent)", "Warga memahami secara sukarela batasan penggunaan data mereka.", 
         "(Formulir Persetujuan PDP Tertandatangani / Total Akun) * 100%", "100.0%", "Harian", 
         "Pemeriksa DaraBaru", "Field consent_signed di DB", "100.0%"),

        # Pilar 4
        ("KPI-S1", "Stabilitas Sistem", "System Availability & Uptime", "Sistem dapat diakses kader dan posko tanpa hambatan downtime.", 
         "((Waktu Operasional - Waktu Gangguan) / Waktu Operasional) * 100%", ">= 99.5%", "Mingguan", 
         "DevOps / Platform Lead", "Cloudflare & Supabase Metrics", "99.9%"),
        
        ("KPI-S2", "Stabilitas Sistem", "Integritas Backup & Uji Restore", "Mencegah kehilangan data warga akibat kegagalan server sebelum Fase 2.", 
         "Keberhasilan Uji Coba Pemulihan Data dari Salinan Harian", "100% Lulus Uji Restore", "Mingguan", 
         "Lead Backend Engineer", "Laporan Simulasi Disaster Recovery", "Lulus Uji"),
        
        ("KPI-S3", "Stabilitas Sistem", "Kelengkapan Jejak Audit (Audit Trail)", "Semua aksi pembukaan data sensitif tercatat secara permanen.", 
         "(Aksi Sensitif Terekam di Log / Total Operasi Database Sensitif) * 100%", "100.0% Immutable", "Realtime", 
         "Security Auditor", "Tabel Audit Logs Supabase", "100.0%")
    ]

    for item in kpi_records:
        r += 1
        ws2.row_dimensions[r].height = 24
        for col_idx, val in enumerate(item, 1):
            cell = ws2.cell(row=r, column=col_idx, value=val)
            cell.font = font_regular
            cell.border = border_cell
            if col_idx in [1, 2, 7]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            elif col_idx in [6, 10]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
                cell.font = font_bold
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)

    # ==========================================
    # SHEET 3: GATE REVIEW CHECKLIST (MENUJU FASE 2)
    # ==========================================
    ws3 = wb.create_sheet(title="Gate Review Menuju Fase 2")
    ws3.views.sheetView[0].showGridLines = True

    ws3.merge_cells("A1:H1")
    ws3["A1"] = "LEMBAR PERSETUJUAN RESMI KELULUSAN FASE 1 (GATE PASS TO PHASE 2)"
    ws3["A1"].font = font_title
    ws3["A1"].fill = fill_title
    ws3["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws3.row_dimensions[1].height = 32

    ws3.merge_cells("A2:H2")
    ws3["A2"] = "Prasyarat Pembukaan Modul WMS Donasi, Dashboard Donatur/Dewan, dan Host Kurir Donasi"
    ws3["A2"].font = font_subtitle
    ws3["A2"].fill = PatternFill(start_color="2D3748", end_color="2D3748", fill_type="solid")
    ws3["A2"].alignment = Alignment(horizontal="center", vertical="center")
    ws3.row_dimensions[2].height = 20

    headers_gate = ["No", "Aspek Prasyarat Fase 2", "Kriteria Kelulusan yang Wajib Terpenuhi", "Bobot", "Verifikasi Bukti Dokumen", "Status Tim Penguji", "Catatan Dewan / Investor", "Rekomendasi"]
    r = 4
    for col_idx, h in enumerate(headers_gate, 1):
        cell = ws3.cell(row=r, column=col_idx, value=h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell
    ws3.row_dimensions[r].height = 28

    gates = [
        (1, "Integritas Basis Data Warga", "Minimal 100 warga terverifikasi fisik tanpa NIK fiktif / ganda", "25%", "Laporan Audit Kriptografis HMAC", "MEMENUHI SYARAT", "Data bersih, tidak ada duplikasi", "LULUS"),
        (2, "Kesiapan Kader & Posko Lapangan", "Kader terlatih menggunakan alur serah-terima fisik & SOP privasi", "20%", "Berita Acara Pelatihan Kader LPM", "MEMENUHI SYARAT", "Kader memahami batas wewenang", "LULUS"),
        (3, "Legalitas & Kepatuhan UU Pemilu", "Surat ketetapan bahwa program bantuan adalah program sosial resmi, bukan kampanye uang", "20%", "Legal Opinion Konsultan Hukum", "MEMENUHI SYARAT", "Bebas risiko pelanggaran Ps. 286", "LULUS"),
        (4, "Kesiapan Skema WMS & Inventaris", "Katalog SKU bantuan, titik posko logistik, dan alur stok siap diaudit", "15%", "Blueprint WMS Model 2 & DDL Schema", "DALAM REVIEW", "Perlu simulasi penerimaan gudang", "BERSYARAT"),
        (5, "Desain Dashboard Donatur / Dewan", "Dashboard hanya menampilkan agregat statistik wilayah, tanpa NIK/kontak mentah warga", "10%", "Audit Keamanan Tampilan Antarmuka", "MEMENUHI SYARAT", "Kepatuhan privasi warga terjaga", "LULUS"),
        (6, "Disaster Recovery & Redundansi", "Salinan harian database tersimpan aman di cloud terpisah & uji pemulihan sukses", "10%", "Log Uji Restore Database Supabase", "MEMENUHI SYARAT", "Sistem tahan risiko kehilangan data", "LULUS")
    ]

    for g in gates:
        r += 1
        ws3.row_dimensions[r].height = 26
        for col_idx, val in enumerate(g, 1):
            cell = ws3.cell(row=r, column=col_idx, value=val)
            cell.font = font_regular
            cell.border = border_cell
            if col_idx in [1, 4, 6, 8]:
                cell.alignment = Alignment(horizontal="center", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)
            if col_idx == 8:
                cell.font = font_bold
                if val == "LULUS":
                    cell.fill = fill_green
                else:
                    cell.fill = fill_gold

    # Sign-Off Block
    r += 3
    ws3.merge_cells(f"A{r}:H{r}")
    ws3[f"A{r}"] = "TANDA TANGAN OTORISASI PERSETUJUAN TRANSI FASE:"
    ws3[f"A{r}"].font = font_sec_header
    ws3.row_dimensions[r].height = 24

    r += 1
    sign_boxes = [
        ("Disiapkan Oleh:", "Koordinator Lapangan LPM", "A", "B"),
        ("Diverifikasi Oleh:", "Lead Backend / Tech DaraBaru", "D", "E"),
        ("Disetujui Oleh:", "Perwakilan Dewan / Donatur Utama", "G", "H")
    ]
    for title, role, c1, c2 in sign_boxes:
        ws3.merge_cells(f"{c1}{r}:{c2}{r}")
        ws3[f"{c1}{r}"] = title
        ws3[f"{c1}{r}"].font = font_bold
        ws3[f"{c1}{r}"].alignment = Alignment(horizontal="center")

        ws3.merge_cells(f"{c1}{r+4}:{c2}{r+4}")
        ws3[f"{c1}{r+4}"] = f"( {role} )"
        ws3[f"{c1}{r+4}"].font = font_bold
        ws3[f"{c1}{r+4}"].alignment = Alignment(horizontal="center")

    # ==========================================
    # SHEET 4: TRACKING MINGGUAN (SIMULASI PILOT)
    # ==========================================
    ws4 = wb.create_sheet(title="Simulasi Tracking Mingguan")
    ws4.views.sheetView[0].showGridLines = True

    ws4.merge_cells("A1:I1")
    ws4["A1"] = "LEMBAR SIMULASI MONITORING HARIAN / MINGGUAN (PILOT FASE 1)"
    ws4["A1"].font = font_title
    ws4["A1"].fill = fill_title
    ws4["A1"].alignment = Alignment(horizontal="center", vertical="center")
    ws4.row_dimensions[1].height = 32

    headers_track = ["Hari / Periode", "Target Registrasi", "Aktual Registrasi", "Terverifikasi Fisik", "Kunjungan Tertunda", "Keluhan Masuk", "Keluhan Tuntas", "Tingkat Verifikasi", "Status Operasional"]
    r = 3
    for col_idx, h in enumerate(headers_track, 1):
        cell = ws4.cell(row=r, column=col_idx, value=h)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = border_cell
    ws4.row_dimensions[r].height = 26

    tracking_sim = [
        ("Hari 1", 15, 12, 10, 2, 1, 1),
        ("Hari 2", 20, 18, 16, 2, 2, 2),
        ("Hari 3", 20, 22, 20, 2, 3, 3),
        ("Hari 4", 20, 19, 18, 1, 1, 1),
        ("Hari 5", 15, 17, 16, 1, 2, 2),
        ("Hari 6", 10, 12, 12, 0, 0, 0),
        ("Hari 7 (Rekonsiliasi)", 0, 5, 8, 0, 1, 1),
    ]

    for item in tracking_sim:
        r += 1
        ws4.row_dimensions[r].height = 22
        # Values
        ws4.cell(row=r, column=1, value=item[0]).alignment = Alignment(horizontal="center", vertical="center")
        ws4.cell(row=r, column=2, value=item[1]).alignment = Alignment(horizontal="right", vertical="center")
        ws4.cell(row=r, column=3, value=item[2]).alignment = Alignment(horizontal="right", vertical="center")
        ws4.cell(row=r, column=4, value=item[3]).alignment = Alignment(horizontal="right", vertical="center")
        ws4.cell(row=r, column=5, value=item[4]).alignment = Alignment(horizontal="right", vertical="center")
        ws4.cell(row=r, column=6, value=item[5]).alignment = Alignment(horizontal="right", vertical="center")
        ws4.cell(row=r, column=7, value=item[6]).alignment = Alignment(horizontal="right", vertical="center")
        
        # Formula: Tingkat Verifikasi = Terverifikasi / Aktual
        cell_pct = ws4.cell(row=r, column=8, value=f"=D{r}/C{r}")
        cell_pct.alignment = Alignment(horizontal="right", vertical="center")
        cell_pct.number_format = "0.0%"
        
        # Status
        cell_stat = ws4.cell(row=r, column=9, value=f'=IF(H{r}>=0.85, "ON TRACK", "ATTENTION")')
        cell_stat.alignment = Alignment(horizontal="center", vertical="center")
        cell_stat.font = font_bold

        for c in range(1, 10):
            ws4.cell(row=r, column=c).border = border_cell

    # Total Row Tracking
    r += 1
    ws4.cell(row=r, column=1, value="TOTAL KUMULATIF").font = font_bold
    ws4.cell(row=r, column=1).alignment = Alignment(horizontal="center", vertical="center")
    
    for c_idx, col_letter in [(2, "B"), (3, "C"), (4, "D"), (5, "E"), (6, "F"), (7, "G")]:
        c_cell = ws4.cell(row=r, column=c_idx, value=f"=SUM({col_letter}4:{col_letter}10)")
        c_cell.font = font_bold
        c_cell.alignment = Alignment(horizontal="right", vertical="center")

    total_pct = ws4.cell(row=r, column=8, value=f"=D{r}/C{r}")
    total_pct.font = font_bold
    total_pct.alignment = Alignment(horizontal="right", vertical="center")
    total_pct.number_format = "0.0%"

    total_stat = ws4.cell(row=r, column=9, value="TARGET TERCAPAI")
    total_stat.font = font_bold
    total_stat.alignment = Alignment(horizontal="center", vertical="center")
    total_stat.fill = fill_green

    for c in range(1, 10):
        ws4.cell(row=r, column=c).border = border_total

    # Auto-adjust column widths
    for sheet in [ws1, ws2, ws3, ws4]:
        for col in sheet.columns:
            max_len = 0
            col_letter = get_column_letter(col[0].column)
            for cell in col:
                # avoid merged cells with long text throwing off width
                if cell.coordinate in ["A1", "A2", "A8"]:
                    continue
                val_str = str(cell.value or "")
                if "\n" in val_str:
                    lines = val_str.split("\n")
                    line_lens = [len(l) for l in lines]
                    max_len = max(max_len, max(line_lens) if line_lens else 0)
                else:
                    max_len = max(max_len, len(val_str))
            sheet.column_dimensions[col_letter].width = min(max(max_len + 4, 12), 45)

    wb.save(filepath)
    print(f"Workbook successfully saved to: {filepath}")

if __name__ == "__main__":
    output_path = r"E:\darabaru\KPI_FASE_1_DAN_GATE_FASE_2_DARABARU.xlsx"
    build_kpi_workbook(output_path)
