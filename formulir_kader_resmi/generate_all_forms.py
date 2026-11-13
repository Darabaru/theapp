import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
import openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

out_dir = r"E:\darabaru\formulir_kader_resmi"
os.makedirs(out_dir, exist_ok=True)

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill_hex)
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=150, right=150):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

# ==============================================================================
# 1. GENERATE FORM 1 DOCX: PENDATAAN BANSOS / DTKS KELURAHAN
# ==============================================================================
def create_form1_docx():
    doc = docx.Document()
    # Set Margins
    for section in doc.sections:
        section.top_margin = Inches(0.6)
        section.bottom_margin = Inches(0.6)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    # Kop Surat Resmi
    p_kop = doc.add_paragraph()
    p_kop.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r_kop1 = p_kop.add_run("PEMERINTAH KOTA TANGERANG\n")
    r_kop1.bold = True
    r_kop1.font.size = Pt(11)
    r_kop2 = p_kop.add_run("KECAMATAN CIPONDOH — KELURAHAN CIPONDOH INDAH\n")
    r_kop2.bold = True
    r_kop2.font.size = Pt(12)
    r_kop3 = p_kop.add_run("SEKRETARIAT PEMBERDAYAAN MASYARAKAT & KESEJAHTERAAN SOSIAL (KEMAS)\n")
    r_kop3.font.size = Pt(9)
    r_kop4 = p_kop.add_run("Alamat: Jl. Poris Indah Raya No. 1, Cipondoh Indah, Kota Tangerang 15148\n")
    r_kop4.font.size = Pt(8)
    r_kop4.font.italic = True
    
    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_after = Pt(8)
    p_line_run = p_line.add_run("―" * 65)
    p_line_run.bold = True
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(10)
    rt = p_title.add_run("FORMULIR PENDATAAN & VERIFIKASI CALON PENERIMA BANTUAN SOSIAL (BANSOS)\nDAN PEMUTAKHIRAN DTKS KELURAHAN CIPONDOH INDAH TAHUN 2026")
    rt.bold = True
    rt.font.size = Pt(11)

    # I. Identitas
    h1 = doc.add_paragraph()
    h1.paragraph_format.space_before = Pt(6)
    h1.paragraph_format.space_after = Pt(4)
    r = h1.add_run("I. DATA IDENTITAS KEPALA KELUARGA & ALAMAT DOMISILI")
    r.bold = True
    r.font.size = Pt(9.5)

    tbl = doc.add_table(rows=6, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_widths = [Inches(2.2), Inches(4.8)]
    
    rows_data1 = [
        ("Nomor Kartu Keluarga (No. KK)", ": ................................................................................................"),
        ("Nama Lengkap Kepala Keluarga", ": ................................................................................................"),
        ("Nomor Induk Kependudukan (NIK)", ": ................................................................................................"),
        ("Nomor Handphone / WhatsApp", ": ................................................................................................"),
        ("Alamat Rumah Sesuai KTP", ": ................................................................................................"),
        ("Alamat Domisili Nyata di Wilayah", ": Blok / Jl. ......................................... RT ..... / RW ..... Kel. Cipondoh Indah")
    ]
    for i, (label, val) in enumerate(rows_data1):
        cell_lbl = tbl.rows[i].cells[0]
        cell_val = tbl.rows[i].cells[1]
        cell_lbl.width = col_widths[0]
        cell_val.width = col_widths[1]
        cell_lbl.text = label
        cell_val.text = val
        cell_lbl.paragraphs[0].runs[0].font.size = Pt(8.5)
        cell_val.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(cell_lbl, "F1F5F9")
        set_cell_margins(cell_lbl, 60, 60, 100, 100)
        set_cell_margins(cell_val, 60, 60, 100, 100)

    # II. Kondisi Rumah & Sosial Ekonomi
    h2 = doc.add_paragraph()
    h2.paragraph_format.space_before = Pt(8)
    h2.paragraph_format.space_after = Pt(4)
    r = h2.add_run("II. KONDISI TEMPAT TINGGAL & SOSIAL EKONOMI (INDIKATOR KEMISKINAN)")
    r.bold = True
    r.font.size = Pt(9.5)

    tbl2 = doc.add_table(rows=7, cols=2)
    tbl2.alignment = WD_TABLE_ALIGNMENT.CENTER
    rows_data2 = [
        ("Status Penguasaan Bangunan Rumah", "[  ] Milik Sendiri    [  ] Sewa / Kontrak Bulanan    [  ] Menumpang Famili    [  ] Lahan Liar"),
        ("Luas Lantai Bangunan Rumah", "[  ] Sangat Sempit (< 8 m² per orang)          [  ] Cukup Luas (> 8 m² per orang)"),
        ("Jenis Lantai Bangunan Terluas", "[  ] Tanah    [  ] Semen Kasar    [  ] Ubin / Keramik Retak    [  ] Keramik Baik"),
        ("Jenis Dinding Rumah Terluas", "[  ] Bambu / Seng    [  ] Kayu Murah / Triplek    [  ] Tembok Tanpa Plester    [  ] Tembok Plester"),
        ("Sumber Penerangan & Daya PLN", "[  ] Non-PLN / Numpang Tetangga    [  ] PLN 450 VA    [  ] PLN 900 VA    [  ] > 900 VA"),
        ("Fasilitas Buang Air Besar (BAB)", "[  ] Tidak Punya (BABS / Jamban Kali)    [  ] Jamban Bersama Warga    [  ] Jamban Sendiri (Septic Tank)"),
        ("Bahan Bakar Utama Memasak", "[  ] Kayu Bakar / Arang    [  ] Minyak Tanah    [  ] Gas Elpiji 3 Kg Bersubsidi    [  ] Gas 12 Kg")
    ]
    for i, (label, val) in enumerate(rows_data2):
        cell_lbl = tbl2.rows[i].cells[0]
        cell_val = tbl2.rows[i].cells[1]
        cell_lbl.width = col_widths[0]
        cell_val.width = col_widths[1]
        cell_lbl.text = label
        cell_val.text = val
        cell_lbl.paragraphs[0].runs[0].font.size = Pt(8.5)
        cell_val.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(cell_lbl, "F1F5F9")
        set_cell_margins(cell_lbl, 50, 50, 100, 100)
        set_cell_margins(cell_val, 50, 50, 100, 100)

    # III. Pekerjaan & Penghasilan
    h3 = doc.add_paragraph()
    h3.paragraph_format.space_before = Pt(8)
    h3.paragraph_format.space_after = Pt(4)
    r = h3.add_run("III. PEKERJAAN & PENGHASILAN KELUARGA")
    r.bold = True
    r.font.size = Pt(9.5)

    tbl3 = doc.add_table(rows=3, cols=2)
    tbl3.alignment = WD_TABLE_ALIGNMENT.CENTER
    rows_data3 = [
        ("Pekerjaan Utama Kepala Keluarga", "[  ] Tidak Bekerja / Lansia    [  ] Buruh Harian / Cuci    [  ] Ojek / Pedagang Keliling    [  ] Karyawan"),
        ("Rata-rata Penghasilan per Bulan", "[  ] Kurang dari Rp 1.000.000       [  ] Rp 1.000.000 s/d Rp 2.000.000       [  ] Di atas Rp 2.500.000"),
        ("Jumlah Tanggungan dalam Rumah", "......... Orang (Balita: ..... Anak, Anak Sekolah: ..... Anak, Lansia/Sakit: ..... Jiwa)")
    ]
    for i, (label, val) in enumerate(rows_data3):
        c0 = tbl3.rows[i].cells[0]
        c1 = tbl3.rows[i].cells[1]
        c0.width, c1.width = col_widths[0], col_widths[1]
        c0.text, c1.text = label, val
        c0.paragraphs[0].runs[0].font.size = Pt(8.5)
        c1.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, 50, 50, 100, 100)
        set_cell_margins(c1, 50, 50, 100, 100)

    # IV. Riwayat Bantuan
    h4 = doc.add_paragraph()
    h4.paragraph_format.space_before = Pt(8)
    h4.paragraph_format.space_after = Pt(4)
    r = h4.add_run("IV. RIWAYAT BANTUAN SOSIAL YANG PERNAH DITERIMA")
    r.bold = True
    r.font.size = Pt(9.5)

    p_bansos = doc.add_paragraph()
    p_bansos.paragraph_format.space_after = Pt(8)
    rb = p_bansos.add_run(
        "[  ] PKH (Program Keluarga Harapan)          [  ] BPNT / Program Kartu Sembako\n"
        "[  ] PBI-JK (BPJS Kesehatan Gratis APBN/APBD) [  ] Bantuan Beras Cadangan Pangan (CBP)\n"
        "[  ] BELUM PERNAH MENERIMA BANSOS APAPUN SAMA SEKALI"
    )
    rb.font.size = Pt(8.5)

    # Signatures
    h_sig = doc.add_paragraph()
    h_sig.paragraph_format.space_before = Pt(10)
    h_sig.paragraph_format.space_after = Pt(4)
    r_sig = h_sig.add_run("V. LEMBAR PENGESAHAN & VERIFIKASI LAPANGAN")
    r_sig.bold = True
    r_sig.font.size = Pt(9.5)

    tbl_sig = doc.add_table(rows=2, cols=3)
    tbl_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    w_sig = Inches(2.33)
    
    tbl_sig.rows[0].cells[0].text = "Kepala Keluarga / Pemohon,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[1].text = "Kader PSM / Petugas Pendata,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[2].text = "Mengetahui,\nKetua RT ..... / RW .....\n\n\n( .................................................... )"
    
    for c in tbl_sig.rows[0].cells:
        c.width = w_sig
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8)

    tbl_sig.rows[1].cells[1].text = "Mengetahui & Terverifikasi:\nKASI KEMAS KELURAHAN CIPONDOH INDAH\n\n\n\n( ..................................................................... )\nNIP. ............................................................."
    tbl_sig.rows[1].cells[1].paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
    for run in tbl_sig.rows[1].cells[1].paragraphs[0].runs:
        run.font.size = Pt(8)

    file_path = os.path.join(out_dir, "01_Formulir_Pendataan_Bansos_DTKS.docx")
    doc.save(file_path)
    print("Form 1 DOCX Saved:", file_path)

# ==============================================================================
# 2. GENERATE FORM 2 DOCX: SPM PENDIDIKAN + LAMPIRAN FOTO BUKTI
# ==============================================================================
def create_form2_docx():
    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    # Header
    p_kop = doc.add_paragraph()
    p_kop.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p_kop.add_run("PEMERINTAH KOTA TANGERANG\nTIM KOORDINASI STANDAR PELAYANAN MINIMAL (SPM) PENDIDIKAN\n")
    r1.bold = True
    r1.font.size = Pt(11)
    r2 = p_kop.add_run("POKJA PENDIDIKAN KELURAHAN CIPONDOH INDAH — KECAMATAN CIPONDOH\n")
    r2.bold = True
    r2.font.size = Pt(10)
    p_kop.add_run("Sekretariat: Kantor Kelurahan Cipondoh Indah / Posyandu RW Cipondoh Indah\n").font.size = Pt(8)

    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_after = Pt(6)
    p_line.add_run("―" * 65).bold = True
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(8)
    rt = p_title.add_run("DAFTAR ISIAN PESERTA POSYANDU — SPM PENDIDIKAN KOTA TANGERANG\n(PENDATAAN KHUSUS INDIVIDU ANAK USIA SEKOLAH / PUTUS SEKOLAH / RAWAN DO)")
    rt.bold = True
    rt.font.size = Pt(10.5)

    # I. Identitas Anak
    h1 = doc.add_paragraph("I. IDENTITAS ANAK / CALON PENERIMA INTERVENSI SPM PENDIDIKAN")
    h1.paragraph_format.space_before = Pt(4)
    h1.paragraph_format.space_after = Pt(3)
    h1.runs[0].bold = True
    h1.runs[0].font.size = Pt(9)

    tbl = doc.add_table(rows=6, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w = [Inches(2.2), Inches(4.8)]
    rows_d1 = [
        ("Nama Lengkap Anak (Sesuai Akta)", ": ................................................................................................"),
        ("Nomor Induk Kependudukan (NIK Anak)", ": ................................................................................................"),
        ("Tempat, Tanggal Lahir / Usia", ": .................................................... / Usia: ........ Tahun (L / P)"),
        ("Nama Lengkap Ibu Kandung", ": ................................................................................................"),
        ("Nomor Handphone / WA Orang Tua", ": ................................................................................................"),
        ("Alamat Domisili Tempat Tinggal", ": Blok / Jl. ......................................... RT ..... / RW ..... Kel. Cipondoh Indah")
    ]
    for i, (lbl, val) in enumerate(rows_d1):
        c0, c1 = tbl.rows[i].cells[0], tbl.rows[i].cells[1]
        c0.width, c1.width = col_w[0], col_w[1]
        c0.text, c1.text = lbl, val
        c0.paragraphs[0].runs[0].font.size = Pt(8.5)
        c1.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, 40, 40, 80, 80)
        set_cell_margins(c1, 40, 40, 80, 80)

    # II. Status Pendidikan
    h2 = doc.add_paragraph("II. STATUS PENDIDIKAN & RIWAYAT SEKOLAH")
    h2.paragraph_format.space_before = Pt(6)
    h2.paragraph_format.space_after = Pt(3)
    h2.runs[0].bold = True
    h2.runs[0].font.size = Pt(9)

    tbl2 = doc.add_table(rows=4, cols=2)
    tbl2.alignment = WD_TABLE_ALIGNMENT.CENTER
    rows_d2 = [
        ("Status Keberadaan Sekolah Saat Ini", 
         "[  ] Belum Pernah Sekolah (Usia 5-6 blm PAUD)     [  ] Bersekolah Aktif\n"
         "[  ] Rawan Putus Sekolah (Sering Bolos/Nunggak)   [  ] Putus Sekolah (DO)\n"
         "[  ] Lulus Tidak Melanjutkan (Lulus SD tdk ke SMP / Lulus SMP tdk ke SMA)"),
        ("Jenjang Pendidikan Terakhir", "[  ] PAUD / TK      [  ] SD / MI      [  ] SMP / MTs      [  ] SMA / SMK / MA"),
        ("Nama & Alamat Sekolah Terakhir", ": ................................................................................................"),
        ("Alasan Utama Putus Sekolah / Tidak Lanjut", 
         "[  ] Ketiadaan Biaya Sekolah / Ekonomi           [  ] Bekerja Membantu Orang Tua\n"
         "[  ] Ijazah Ditahan Sekolah Asal                [  ] Masalah Zonasi / Tidak Lolos PPDB\n"
         "[  ] Menikah Dini / Masalah Pribadi             [  ] Penyandang Disabilitas (ABK)")
    ]
    for i, (lbl, val) in enumerate(rows_d2):
        c0, c1 = tbl2.rows[i].cells[0], tbl2.rows[i].cells[1]
        c0.width, c1.width = col_w[0], col_w[1]
        c0.text, c1.text = lbl, val
        c0.paragraphs[0].runs[0].font.size = Pt(8.5)
        c1.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, 40, 40, 80, 80)
        set_cell_margins(c1, 40, 40, 80, 80)

    # III. Rekomendasi
    h3 = doc.add_paragraph("III. RENCANA USULAN INTERVENSI KADER SPM PENDIDIKAN")
    h3.paragraph_format.space_before = Pt(6)
    h3.paragraph_format.space_after = Pt(2)
    h3.runs[0].bold = True
    h3.runs[0].font.size = Pt(9)

    p_rek = doc.add_paragraph()
    p_rek.paragraph_format.space_after = Pt(6)
    p_rek.add_run(
        "[  ] Usulan Bantuan Beasiswa Tangerang Cerdas / Bantuan Seragam & Sepatu\n"
        "[  ] Rekomendasi Pendaftaran PKBM Pendidikan Kesetaraan (Paket A / Paket B / Paket C)\n"
        "[  ] Advokasi Penebusan Ijazah Tertahan ke Dinas Pendidikan Kota Tangerang\n"
        "[  ] Pelatihan Kerja Keterampilan Karang Taruna / Balai Latihan Kerja (BLK)"
    ).font.size = Pt(8.5)

    # Signatures
    tbl_sig = doc.add_table(rows=1, cols=3)
    tbl_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_sig.rows[0].cells[0].text = "Orang Tua / Wali Murid,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[1].text = "Kader 6 SPM Pendata,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[2].text = "Mengetahui,\nKoordinator SPM Kelurahan\n\n\n( .................................................... )"
    for c in tbl_sig.rows[0].cells:
        c.width = Inches(2.33)
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8)

    # Page Break for Lembar Foto Bukti di Belakang
    doc.add_page_break()

    p_f_title = doc.add_paragraph()
    p_f_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rf = p_f_title.add_run("LAMPIRAN LEMBAR FOTO DOKUMENTASI BUKTI LAPANGAN\nSPM PENDIDIKAN KELURAHAN CIPONDOH INDAH")
    rf.bold = True
    rf.font.size = Pt(11)

    p_anak = doc.add_paragraph(f"Nama Anak: .................................................................. | NIK: .................................................. | RT/RW: ..... / .....")
    p_anak.runs[0].bold = True
    p_anak.runs[0].font.size = Pt(9)

    tbl_foto = doc.add_table(rows=2, cols=2)
    tbl_foto.alignment = WD_TABLE_ALIGNMENT.CENTER
    wf = Inches(3.5)

    foto_boxes = [
        ("KOTAK 1: FOTO DOKUMEN KK / AKTA KELAHIRAN", "\n\n\n[ TEMPELKAN FOTO / SCAN KTP & KK DI SINI ]\n\n\n"),
        ("KOTAK 2: FOTO ANAK BERSAMA ORANG TUA DI RUMAH", "\n\n\n[ TEMPELKAN FOTO KUNJUNGAN RUMAH DI SINI ]\n\n\n"),
        ("KOTAK 3: FOTO KONDISI RUMAH TINGGAL / KAMAR", "\n\n\n[ TEMPELKAN FOTO DINDING/LANTAI RUMAH DI SINI ]\n\n\n"),
        ("KOTAK 4: FOTO RAPORT TERAKHIR / SURAT KETERANGAN", "\n\n\n[ TEMPELKAN FOTO IJAZAH / BUKTI DO DI SINI ]\n\n\n")
    ]
    idx = 0
    for r in range(2):
        for c in range(2):
            cell = tbl_foto.rows[r].cells[c]
            cell.width = wf
            title_b, body_b = foto_boxes[idx]
            cell.text = f"{title_b}\n{body_b}"
            cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
            cell.paragraphs[0].runs[0].font.size = Pt(8)
            set_cell_background(cell, "F8FAFC")
            set_cell_margins(cell, 150, 150, 150, 150)
            idx += 1

    file_path2 = os.path.join(out_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.docx")
    doc.save(file_path2)
    print("Form 2 DOCX Saved:", file_path2)

# ==============================================================================
# 3. GENERATE FORM 3 DOCX: 5 PILAR STBM RUMAH SEHAT
# ==============================================================================
def create_form3_docx():
    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    # Header
    p_kop = doc.add_paragraph()
    p_kop.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p_kop.add_run("DINAS KESEHATAN KOTA TANGERANG — PUSKESMAS CIPONDOH\n")
    r1.bold = True
    r1.font.size = Pt(11)
    r2 = p_kop.add_run("TIM POKJA DESA/KELURAHAN SEHAT (KADER KESLING) CIPONDOH INDAH\n")
    r2.bold = True
    r2.font.size = Pt(10)
    p_kop.add_run("Sekretariat: Kelurahan Cipondoh Indah, Kec. Cipondoh, Kota Tangerang\n").font.size = Pt(8)

    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_after = Pt(6)
    p_line.add_run("―" * 65).bold = True
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(8)
    rt = p_title.add_run("FORMULIR MONITORING & VERIFIKASI 5 PILAR STBM MENUJU RUMAH SEHAT\n(SANITASI TOTAL BERBASIS MASYARAKAT KOTA TANGERANG TAHUN 2026)")
    rt.bold = True
    rt.font.size = Pt(10.5)

    # Identitas Rumah
    tbl_id = doc.add_table(rows=2, cols=2)
    tbl_id.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w = [Inches(2.2), Inches(4.8)]
    rows_id = [
        ("Nama Kepala Rumah Tangga / KK", ": ................................................................................................"),
        ("Alamat Rumah / Lokasi", ": Blok / Jl. ......................................... RT ..... / RW ..... No. Rumah: ........")
    ]
    for i, (lbl, val) in enumerate(rows_id):
        c0, c1 = tbl_id.rows[i].cells[0], tbl_id.rows[i].cells[1]
        c0.width, c1.width = col_w[0], col_w[1]
        c0.text, c1.text = lbl, val
        c0.paragraphs[0].runs[0].font.size = Pt(8.5)
        c1.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, 40, 40, 80, 80)
        set_cell_margins(c1, 40, 40, 80, 80)

    # 5 Pilar Questions Table
    doc.add_paragraph("INDIKATOR PEMERIKSAAN 5 PILAR STBM:").runs[0].bold = True
    
    tbl_pilar = doc.add_table(rows=6, cols=3)
    tbl_pilar.alignment = WD_TABLE_ALIGNMENT.CENTER
    w_pil = [Inches(1.8), Inches(4.2), Inches(1.0)]
    
    # Header
    hdr = tbl_pilar.rows[0]
    hdr.cells[0].text = "PILAR STBM"
    hdr.cells[1].text = "PERTANYAAN / KONDISI LAPANGAN"
    hdr.cells[2].text = "STATUS"
    for c in hdr.cells:
        set_cell_background(c, "1E3A8A")
        c.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        c.paragraphs[0].runs[0].font.size = Pt(8)
        c.paragraphs[0].runs[0].bold = True

    pilar_data = [
        ("PILAR 1:\nStop Buang Air Besar Sembarangan (Stop BABS)",
         "• Apakah rumah memiliki jamban/toilet sendiri? [  ] Ya   [  ] Menumpang   [  ] Tidak\n"
         "• Jenis kloset: [  ] Leher Angsa   [  ] Plengsengan   [  ] Cemplung Terbuka\n"
         "• Pembuangan tinja: [  ] Tangki Septik Standar Kedap Air   [  ] Saluran Got / Kali Poris",
         "[  ] LOLOS\n[  ] GAGAL"),
        ("PILAR 2:\nCuci Tangan Pakai Sabun (CTPS)",
         "• Tersedia sarana cuci tangan dengan air bersih mengalir di dekat toilet/dapur? [  ] Ya  [  ] Tidak\n"
         "• Tersedia sabun pembersih tangan di lokasi tersebut? [  ] Ya  [  ] Tidak",
         "[  ] LOLOS\n[  ] GAGAL"),
        ("PILAR 3:\nPengelolaan Air Minum & Makanan (PAMM-RT)",
         "• Sumber air minum: [  ] PDAM   [  ] Air Isi Ulang Galon   [  ] Sumur Bor\n"
         "• Apakah air minum dimasak hingga mendidih sebelum diminum? [  ] Ya   [  ] Tidak\n"
         "• Apakah makanan matang selalu ditutup tudung saji bebas lalat? [  ] Ya   [  ] Tidak",
         "[  ] LOLOS\n[  ] GAGAL"),
        ("PILAR 4:\nPengamanan Sampah Rumah Tangga (PSRT)",
         "• Apakah sampah rumah tangga dipilah (organik & anorganik)? [  ] Ya   [  ] Tidak\n"
         "• Apakah tempat sampah tertutup rapat? [  ] Ya   [  ] Tidak\n"
         "• Pembuangan akhir: [  ] Diangkut Petugas RW/Bentor   [  ] Dibakar Sendiri   [  ] Dibuang Liar",
         "[  ] LOLOS\n[  ] GAGAL"),
        ("PILAR 5:\nPengamanan Limbah Cair Rumah Tangga (SPAL)",
         "• Sarana Pembuangan Air Limbah (SPAL) kamar mandi/dapur: [  ] Pipa Tertutup ke Got Lingkungan   [  ] Dibiarkan Menggenang di Halaman/Pekarangan\n"
         "• Apakah ada genangan air limbah bau yang menjadi sarang nyamuk? [  ] Ada   [  ] Bebas Genangan",
         "[  ] LOLOS\n[  ] GAGAL")
    ]
    for i, (p_title, p_desc, p_stat) in enumerate(pilar_data):
        row = tbl_pilar.rows[i+1]
        row.cells[0].width, row.cells[1].width, row.cells[2].width = w_pil[0], w_pil[1], w_pil[2]
        row.cells[0].text = p_title
        row.cells[1].text = p_desc
        row.cells[2].text = p_stat
        row.cells[0].paragraphs[0].runs[0].font.size = Pt(8)
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].paragraphs[0].runs[0].font.size = Pt(7.5)
        row.cells[2].paragraphs[0].runs[0].font.size = Pt(8)
        row.cells[2].paragraphs[0].runs[0].bold = True
        set_cell_background(row.cells[0], "F8FAFC")
        set_cell_margins(row.cells[0], 40, 40, 60, 60)
        set_cell_margins(row.cells[1], 40, 40, 60, 60)
        set_cell_margins(row.cells[2], 40, 40, 60, 60)

    # Rekomendasi & TTD
    p_kes = doc.add_paragraph()
    p_kes.paragraph_format.space_before = Pt(6)
    p_kes.add_run(
        "KESIMPULAN AKHIR KADER SANITARIAN:\n"
        "[  ] RUMAH SEHAT LENGKAP 5 PILAR STBM\n"
        "[  ] RUMAH BELUM SEHAT — PERLU INTERVENSI POKIR: [  ] Pembangunan Septic Tank   [  ] Perbaikan Saluran Got / SPAL"
    ).font.size = Pt(8.5)

    tbl_sig = doc.add_table(rows=1, cols=3)
    tbl_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_sig.rows[0].cells[0].text = "Penghuni Rumah Tinggal,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[1].text = "Kader Kesling / Pendata,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[2].text = "Mengetahui,\nSanitarian Puskesmas Cipondoh\n\n\n( .................................................... )"
    for c in tbl_sig.rows[0].cells:
        c.width = Inches(2.33)
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8)

    file_path3 = os.path.join(out_dir, "03_Formulir_Monitoring_5_Pilar_STBM_Rumah_Sehat.docx")
    doc.save(file_path3)
    print("Form 3 DOCX Saved:", file_path3)

# ==============================================================================
# 4. GENERATE FORM 4 DOCX: FORM KUNJUNGAN RUMAH ILP & REKAPITULASI RW
# ==============================================================================
def create_form4_docx():
    doc = docx.Document()
    for section in doc.sections:
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.7)
        section.right_margin = Inches(0.7)

    # Kop
    p_kop = doc.add_paragraph()
    p_kop.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = p_kop.add_run("KEMENTERIAN KESEHATAN RI — DINAS KESEHATAN KOTA TANGERANG\n")
    r1.bold = True
    r1.font.size = Pt(11)
    r2 = p_kop.add_run("INTEGRASI PELAYANAN PRIMER (ILP) — POSYANDU KELURAHAN CIPONDOH INDAH\n")
    r2.bold = True
    r2.font.size = Pt(10)
    p_kop.add_run("Wilayah Kerja: Puskesmas Cipondoh, Kota Tangerang\n").font.size = Pt(8)

    p_line = doc.add_paragraph()
    p_line.paragraph_format.space_after = Pt(6)
    p_line.add_run("―" * 65).bold = True
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Title
    p_title = doc.add_paragraph()
    p_title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_title.paragraph_format.space_after = Pt(8)
    rt = p_title.add_run("FORMULIR KUNJUNGAN RUMAH OLEH KADER POSYANDU (CHECKLIST KELUARGA ILP)")
    rt.bold = True
    rt.font.size = Pt(11)

    # Identitas Keluarga
    tbl_id = doc.add_table(rows=2, cols=2)
    tbl_id.alignment = WD_TABLE_ALIGNMENT.CENTER
    col_w = [Inches(2.2), Inches(4.8)]
    rows_id = [
        ("Nama Kepala Keluarga / No. KK", ": ..................................................................... / No. KK: ....................................................."),
        ("Alamat Rumah Dikunjungi", ": Blok / Jl. ......................................... RT ..... / RW ..... Tanggal Kunjungan: ........................")
    ]
    for i, (lbl, val) in enumerate(rows_id):
        c0, c1 = tbl_id.rows[i].cells[0], tbl_id.rows[i].cells[1]
        c0.width, c1.width = col_w[0], col_w[1]
        c0.text, c1.text = lbl, val
        c0.paragraphs[0].runs[0].font.size = Pt(8.5)
        c1.paragraphs[0].runs[0].font.size = Pt(8.5)
        set_cell_background(c0, "F1F5F9")
        set_cell_margins(c0, 40, 40, 80, 80)
        set_cell_margins(c1, 40, 40, 80, 80)

    # Checklist Siklus Hidup
    doc.add_paragraph("CHECKLIST PEMERIKSAAN ANGGOTA KELUARGA (SIKLUS HIDUP):").runs[0].bold = True
    
    tbl_life = doc.add_table(rows=6, cols=3)
    tbl_life.alignment = WD_TABLE_ALIGNMENT.CENTER
    w_life = [Inches(1.8), Inches(4.2), Inches(1.0)]
    
    hdr = tbl_life.rows[0]
    hdr.cells[0].text = "KELOMPOK SASARAN"
    hdr.cells[1].text = "HASIL SKRINING KADER DI RUMAH"
    hdr.cells[2].text = "TINDAK LANJUT"
    for c in hdr.cells:
        set_cell_background(c, "047857")
        c.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        c.paragraphs[0].runs[0].font.size = Pt(8)
        c.paragraphs[0].runs[0].bold = True

    life_data = [
        ("1. IBU HAMIL / NIFAS",
         "Nama Ibu: ....................................... Usia Kehamilan: ........ Bulan\n"
         "• Periksa kehamilan (ANC) teratur di Puskesmas? [  ] Ya  [  ] Tidak\n"
         "• Minum Tablet Tambah Darah (TTD)? [  ] Teratur  [  ] Tidak\n"
         "• Tanda bahaya (kaki bengkak / pusing hebat / perdarahan)? [  ] Ada  [  ] Normal",
         "[  ] Normal\n[  ] Rujuk Puskesmas"),
        ("2. BAYI & BALITA\n(Usia 0 - 59 Bulan)",
         "Nama Anak: ....................................... Usia: ........ Bulan (BB: ...... kg, TB: ...... cm)\n"
         "• Status Timbangan KMS: [  ] Naik (Hijau)   [  ] Tidak Naik (Kuning)   [  ] Garis Merah (BGM)\n"
         "• Status Imunisasi: [  ] Lengkap Sesuai Usia   [  ] Belum Lengkap   [  ] Drop-Out\n"
         "• Tanda Stunting / Gizi Kurang: [  ] Ada Tanda   [  ] Tumbuh Sehat",
         "[  ] Sehat\n[  ] Rujuk TPK / Puskesmas"),
        ("3. USIA SEKOLAH &\nREMAJA (7 - 18 Thn)",
         "• Remaja Putri minum Tablet Tambah Darah di sekolah? [  ] Ya  [  ] Tidak\n"
         "• Apakah ada anggota keluarga usia sekolah yang merokok? [  ] Ya  [  ] Tidak\n"
         "• Riwayat batuk berdahak > 2 minggu di keluarga? [  ] Ada  [  ] Tidak Ada",
         "[  ] Sehat\n[  ] Rujuk Edukasi"),
        ("4. USIA PRODUKTIF\n(19 - 59 Tahun)",
         "• Skrining Penyakit Tidak Menular (PTM) rutin? [  ] Ya  [  ] Belum Pernah\n"
         "• Riwayat Hipertensi / Tekanan Darah Tinggi: [  ] Ada Obat Rutin  [  ] Tidak Terkontrol\n"
         "• Riwayat Kencing Manis / Diabetes: [  ] Ada  [  ] Tidak",
         "[  ] Terkontrol\n[  ] Rujuk Posbindu"),
        ("5. LANSIA (>= 60 Thn)",
         "Nama Lansia: ..................................... Usia: ........ Tahun\n"
         "• Tingkat Kemandirian: [  ] Mandiri Penuh   [  ] Perlu Bantuan   [  ] Terbaring Sakit\n"
         "• Keluhan penyakit menahun: [  ] Stroke   [  ] Sendi/Lumpuh   [  ] Pikun Berat",
         "[  ] Pasang Tombol SOS DaraBaru")
    ]
    for i, (p_title, p_desc, p_stat) in enumerate(life_data):
        row = tbl_life.rows[i+1]
        row.cells[0].width, row.cells[1].width, row.cells[2].width = w_life[0], w_life[1], w_life[2]
        row.cells[0].text = p_title
        row.cells[1].text = p_desc
        row.cells[2].text = p_stat
        row.cells[0].paragraphs[0].runs[0].font.size = Pt(8)
        row.cells[0].paragraphs[0].runs[0].bold = True
        row.cells[1].paragraphs[0].runs[0].font.size = Pt(7.5)
        row.cells[2].paragraphs[0].runs[0].font.size = Pt(8)
        row.cells[2].paragraphs[0].runs[0].bold = True
        set_cell_background(row.cells[0], "F8FAFC")
        set_cell_margins(row.cells[0], 35, 35, 50, 50)
        set_cell_margins(row.cells[1], 35, 35, 50, 50)
        set_cell_margins(row.cells[2], 35, 35, 50, 50)

    # Signatures
    doc.add_paragraph().paragraph_format.space_before = Pt(4)
    tbl_sig = doc.add_table(rows=1, cols=3)
    tbl_sig.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_sig.rows[0].cells[0].text = "Kepala Keluarga / Sasaran,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[1].text = "Kader Posyandu Pendata,\n\n\n\n( .................................................... )"
    tbl_sig.rows[0].cells[2].text = "Mengetahui,\nBidan Pembina Kelurahan\n\n\n( .................................................... )"
    for c in tbl_sig.rows[0].cells:
        c.width = Inches(2.33)
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8)

    # Page Break for Rekapitulasi Tingkat RW
    doc.add_page_break()

    p_rk_kop = doc.add_paragraph()
    p_rk_kop.alignment = WD_ALIGN_PARAGRAPH.CENTER
    rrk = p_rk_kop.add_run("REKAPITULASI LAPORAN BULANAN KUNJUNGAN RUMAH KADER POSYANDU\nWILAYAH KELURAHAN CIPONDOH INDAH — KOTA TANGERANG\nBULAN: ....................................... TAHUN 2026")
    rrk.bold = True
    rrk.font.size = Pt(10.5)

    tbl_rekap = doc.add_table(rows=7, cols=9)
    tbl_rekap.alignment = WD_TABLE_ALIGNMENT.CENTER
    
    headers_rk = ["NO", "RT/RW", "JUMLAH KK\nDIKUNJUNGI", "IBU HAMIL\nRISIKO TINGGI", "BALITA\nBGM / STUNTING", "USIA SEKOLAH\nMEROKOK", "PTM HIPERTENSI\n/ DIABETES", "LANSIA\nBEDRIDDEN", "TOTAL RUJUKAN\nPUSKESMAS"]
    for c_idx, htext in enumerate(headers_rk):
        cell = tbl_rekap.rows[0].cells[c_idx]
        cell.text = htext
        set_cell_background(cell, "0F172A")
        cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
        cell.paragraphs[0].runs[0].font.size = Pt(7)
        cell.paragraphs[0].runs[0].bold = True
        cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    sample_rows = [
        ("1", "RT 01 / Blok D", "24 KK", "1 Orang", "2 Anak", "4 Jiwa", "6 Jiwa", "1 Orang", "3 Pasien"),
        ("2", "RT 02 / Blok D", "28 KK", "0 Orang", "1 Anak", "5 Jiwa", "8 Jiwa", "2 Orang", "2 Pasien"),
        ("3", "RT 03 / Blok D", "30 KK", "2 Orang", "3 Anak", "3 Jiwa", "7 Jiwa", "0 Orang", "4 Pasien"),
        ("4", "RT 04 / Blok D", "22 KK", "1 Orang", "0 Anak", "2 Jiwa", "4 Jiwa", "1 Orang", "1 Pasien"),
        ("5", "RT 05 / Blok D", "26 KK", "0 Orang", "2 Anak", "4 Jiwa", "9 Jiwa", "2 Orang", "3 Pasien"),
        ("TOTAL", "BLOK D", "130 KK", "4 Orang", "8 Anak", "18 Jiwa", "34 Jiwa", "6 Orang", "13 Pasien")
    ]
    for r_idx, sdata in enumerate(sample_rows):
        row = tbl_rekap.rows[r_idx+1]
        for c_idx, val in enumerate(sdata):
            cell = row.cells[c_idx]
            cell.text = val
            cell.paragraphs[0].runs[0].font.size = Pt(7.5)
            cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
            if r_idx == len(sample_rows) - 1:
                set_cell_background(cell, "FEF3C7")
                cell.paragraphs[0].runs[0].bold = True

    # Signatures
    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(15)
    tbl_sig2 = doc.add_table(rows=1, cols=2)
    tbl_sig2.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl_sig2.rows[0].cells[0].text = "Koordinator Kader Posyandu RW,\n\n\n\n( ................................................................ )"
    tbl_sig2.rows[0].cells[1].text = "Mengetahui,\nKASI KEMAS KELURAHAN CIPONDOH INDAH\n\n\n\n( ................................................................ )\nNIP. ............................................................"
    for c in tbl_sig2.rows[0].cells:
        c.width = Inches(3.5)
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8.5)

    file_path4 = os.path.join(out_dir, "04_Formulir_Kunjungan_Rumah_Kader_ILP_plus_Rekapitulasi.docx")
    doc.save(file_path4)
    print("Form 4 DOCX Saved:", file_path4)

# ==============================================================================
# 5. GENERATE MASTER EXCEL WORKBOOK (4 SHEETS WITH FORMULAS)
# ==============================================================================
def create_master_excel():
    wb = openpyxl.Workbook()
    # Remove default sheet
    default_sheet = wb.active
    
    border_thin = Border(
        left=Side(style='thin', color='CBD5E1'),
        right=Side(style='thin', color='CBD5E1'),
        top=Side(style='thin', color='CBD5E1'),
        bottom=Side(style='thin', color='CBD5E1')
    )
    
    header_fill = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    total_fill = PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid")
    font_header = Font(name="Arial", size=10, bold=True, color="FFFFFF")
    font_bold = Font(name="Arial", size=9, bold=True)
    font_data = Font(name="Arial", size=9)

    # -------------------------------------------------------------
    # SHEET 1: DTKS BANSOS
    # -------------------------------------------------------------
    ws1 = wb.create_sheet(title="01_DTKS_Bansos_Warga")
    ws1.views.sheetView[0].showGridLines = True
    
    ws1["A1"] = "DATA INDUK CALON PENERIMA BANSOS & DTKS KELURAHAN CIPONDOH INDAH TAHUN 2026"
    ws1["A1"].font = Font(name="Arial", size=12, bold=True, color="0F172A")
    ws1["A2"] = "Sumber: Kader PSM & Verifikasi RW | Terintegrasi Ekosistem DaraBaru"
    ws1["A2"].font = Font(name="Arial", size=9, italic=True, color="475569")

    headers1 = [
        "NO", "NO_KK", "NIK_KEPALA_KELUARGA", "NAMA_KEPALA_KELUARGA", "NO_WHATSAPP", 
        "BLOK_RT_RW", "STATUS_RUMAH", "LUAS_LANTAI", "DAYA_LISTRIK", "PENGHASILAN_BULANAN", 
        "STATUS_BANSOS_SEBELUMNYA", "REKOMENDASI_INTERVENSI", "STATUS_VERIFIKASI"
    ]
    for col_idx, h in enumerate(headers1, 1):
        cell = ws1.cell(row=4, column=col_idx, value=h)
        cell.fill = header_fill
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    dummy_bansos = [
        (1, "367104120300001", "3671041505780002", "Ahmad Subagyo", "081289123401", "Blok D RT 01/RW 03", "Sewa/Kontrak", "< 8 m2", "450 VA", "Rp 850.000", "Belum Pernah", "Voucher Sembako DaraBaru", "TERVERIFIKASI"),
        (2, "367104120300002", "3671042001810005", "Budi Santoso", "081398765402", "Blok D RT 02/RW 03", "Milik Sendiri", "> 8 m2", "900 VA", "Rp 1.500.000", "BPNT Pangan", "Subsidi Warung RW", "TERVERIFIKASI"),
        (3, "367104120300003", "3671040809650001", "Ibu Maimunah (Lansia)", "081908123403", "Blok D RT 03/RW 03", "Menumpang", "< 8 m2", "450 VA", "Rp 400.000", "Belum Pernah", "Tombol SOS + Pangan Lansia", "PRIORITAS TINGGI"),
        (4, "367104120300004", "3671041111900008", "Dedi Kurniawan", "085712349004", "Blok D RT 04/RW 03", "Sewa/Kontrak", "< 8 m2", "900 VA", "Rp 1.200.000", "PBI BPJS", "Voucher Sembako DaraBaru", "TERVERIFIKASI"),
        (5, "367104120300005", "3671042512750003", "Siti Aminah", "081298112205", "Blok D RT 05/RW 03", "Milik Sendiri", "< 8 m2", "450 VA", "Rp 950.000", "Belum Pernah", "Voucher Sembako DaraBaru", "TERVERIFIKASI")
    ]
    for row_idx, rdata in enumerate(dummy_bansos, 5):
        for col_idx, val in enumerate(rdata, 1):
            cell = ws1.cell(row=row_idx, column=col_idx, value=val)
            cell.font = font_data
            cell.border = border_thin
            if col_idx in [1, 2, 3, 5, 6, 9, 13]:
                cell.alignment = Alignment(horizontal="center", vertical="center")

    # -------------------------------------------------------------
    # SHEET 2: SPM PENDIDIKAN
    # -------------------------------------------------------------
    ws2 = wb.create_sheet(title="02_SPM_Pendidikan_Anak")
    ws2.views.sheetView[0].showGridLines = True
    
    ws2["A1"] = "DATA BASE MONITORING PESERTA POSYANDU — SPM PENDIDIKAN KOTA TANGERANG"
    ws2["A1"].font = Font(name="Arial", size=12, bold=True, color="0F172A")
    ws2["A2"] = "Pendataan Anak Usia Sekolah Putus Sekolah / Rawan DO — Kelurahan Cipondoh Indah"
    ws2["A2"].font = Font(name="Arial", size=9, italic=True, color="475569")

    headers2 = [
        "NO", "NIK_ANAK", "NAMA_LENGKAP_ANAK", "JK", "USIA", "NAMA_IBU", "NO_WA_ORTU",
        "ALAMAT_BLOK_RT_RW", "STATUS_SEKOLAH", "JENJANG_TERAKHIR", "NAMA_SEKOLAH_ASAL",
        "ALASAN_PUTUS_SEKOLAH", "REKOMENDASI_KADER_SPM", "STATUS_FOTO_LAMPIRAN"
    ]
    for col_idx, h in enumerate(headers2, 1):
        cell = ws2.cell(row=4, column=col_idx, value=h)
        cell.fill = PatternFill(start_color="1D4ED8", end_color="1D4ED8", fill_type="solid")
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    dummy_spm = [
        (1, "3671045501100001", "Muhammad Rizky", "L", 15, "Siti Rohmah", "081234567801", "Blok D RT 01/RW 03", "Putus Sekolah (DO)", "SMP Kelas 2", "SMP Swasta Cipondoh", "Biaya & Ijazah Tertahan", "Beasiswa Tangerang Cerdas", "LENGKAP (Ada Foto)"),
        (2, "3671046205120002", "Anisa Rahmawati", "P", 13, "Nurhasanah", "081987654302", "Blok D RT 02/RW 03", "Rawan DO", "SD Kelas 6", "SD Negeri Poris 2", "Orang Tua Di-PHK", "Subsidi Perlengkapan Sekolah", "LENGKAP (Ada Foto)"),
        (3, "3671044408080003", "Bagas Saputra", "L", 17, "Karyati", "085612349003", "Blok D RT 03/RW 03", "Lulus Tdk Lanjut", "Lulus SMP", "SMP Negeri 18", "Bantu Jualan di Pasar", "Daftar PKBM Paket C + Kursus", "LENGKAP (Ada Foto)"),
        (4, "3671045912190004", "Kenzo Alfaro", "L", 5, "Dewi Lestari", "081345678904", "Blok D RT 04/RW 03", "Belum Pernah PAUD", "Belum Sekolah", "―", "Ketiadaan Biaya PAUD", "Masuk PAUD Binaan Posyandu", "LENGKAP (Ada Foto)")
    ]
    for row_idx, rdata in enumerate(dummy_spm, 5):
        for col_idx, val in enumerate(rdata, 1):
            cell = ws2.cell(row=row_idx, column=col_idx, value=val)
            cell.font = font_data
            cell.border = border_thin
            if col_idx in [1, 2, 4, 5, 7, 8, 14]:
                cell.alignment = Alignment(horizontal="center", vertical="center")

    # -------------------------------------------------------------
    # SHEET 3: 5 PILAR STBM SANITASI
    # -------------------------------------------------------------
    ws3 = wb.create_sheet(title="03_STBM_Sanitasi_Rumah")
    ws3.views.sheetView[0].showGridLines = True
    
    ws3["A1"] = "DATABASE VERIFIKASI MONITORING 5 PILAR STBM KELURAHAN CIPONDOH INDAH"
    ws3["A1"].font = Font(name="Arial", size=12, bold=True, color="0F172A")
    ws3["A2"] = "Dinas Kesehatan Kota Tangerang & Pokja Kelurahan Sehat | Acuan Pokir Bedah Rumah"
    ws3["A2"].font = Font(name="Arial", size=9, italic=True, color="475569")

    headers3 = [
        "NO", "NAMA_KEPALA_RUMAH", "ALAMAT_BLOK_RT_RW", "PILAR_1_BABS_JAMBAN", "JENIS_SEPTIC_TANK",
        "PILAR_2_CTPS_SABUN", "PILAR_3_PAMM_AIR_MINUM", "PILAR_4_PENGELOLAAN_SAMPAH", 
        "PILAR_5_SPAL_LIMBAH_CAIR", "KESIMPULAN_RUMAH", "USULAN_POKIR_DEWAN"
    ]
    for col_idx, h in enumerate(headers3, 1):
        cell = ws3.cell(row=4, column=col_idx, value=h)
        cell.fill = PatternFill(start_color="047857", end_color="047857", fill_type="solid")
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    dummy_stbm = [
        (1, "Suryadi", "Blok D RT 01/RW 03", "GAGAL (Buang ke Got)", "Tidak Punya Tangki", "LOLOS", "LOLOS", "LOLOS", "GAGAL (Got Terbuka Bau)", "BELUM SEHAT", "POKIR Bedah Jamban & Septic Tank"),
        (2, "Bambang Irawan", "Blok D RT 02/RW 03", "LOLOS", "Septic Tank Kedap Air", "LOLOS", "LOLOS", "LOLOS", "LOLOS", "RUMAH SEHAT 5 PILAR", "Tidak Perlu"),
        (3, "Hendra Gunawan", "Blok D RT 03/RW 03", "GAGAL (Jamban Cemplung)", "Cubluk Tanah Bocor", "LOLOS", "LOLOS", "GAGAL (Dibakar)", "LOLOS", "BELUM SEHAT", "POKIR Tangki Septik Komunal"),
        (4, "Agus Salim", "Blok D RT 04/RW 03", "LOLOS", "Septic Tank Kedap Air", "LOLOS", "LOLOS", "LOLOS", "GAGAL (Saluran Mampet)", "BELUM SEHAT", "POKIR Perbaikan Paving/Drainase"),
        (5, "Wahyudi", "Blok D RT 05/RW 03", "LOLOS", "Septic Tank Kedap Air", "LOLOS", "LOLOS", "LOLOS", "LOLOS", "RUMAH SEHAT 5 PILAR", "Tidak Perlu")
    ]
    for row_idx, rdata in enumerate(dummy_stbm, 5):
        for col_idx, val in enumerate(rdata, 1):
            cell = ws3.cell(row=row_idx, column=col_idx, value=val)
            cell.font = font_data
            cell.border = border_thin
            if col_idx in [1, 3, 4, 6, 7, 8, 9, 10]:
                cell.alignment = Alignment(horizontal="center", vertical="center")

    # -------------------------------------------------------------
    # SHEET 4: REKAPITULASI BULANAN KADER ILP
    # -------------------------------------------------------------
    ws4 = wb.create_sheet(title="04_Rekap_Kunjungan_Kader_RW")
    ws4.views.sheetView[0].showGridLines = True
    
    ws4["A1"] = "REKAPITULASI BULANAN HASIL KUNJUNGAN RUMAH KADER POSYANDU (ILP)"
    ws4["A1"].font = Font(name="Arial", size=12, bold=True, color="0F172A")
    ws4["A2"] = "Kelurahan Cipondoh Indah — Laporan Resmi ke Kasie Kemas & Puskesmas Cipondoh"
    ws4["A2"].font = Font(name="Arial", size=9, italic=True, color="475569")

    headers4 = [
        "NO", "WILAYAH_RT_RW", "JUMLAH_KK_DIKUNJUNGI", "IBU_HAMIL_RISTI", "BALITA_BGM_STUNTING",
        "REMAJA_PUTUS_SEKOLAH", "USIA_PRODUKTIF_HIPERTENSI", "LANSIA_BEDRIDDEN", "TOTAL_RUJUKAN_PUSKESMAS"
    ]
    for col_idx, h in enumerate(headers4, 1):
        cell = ws4.cell(row=4, column=col_idx, value=h)
        cell.fill = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid")
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)

    dummy_rekap = [
        (1, "RT 01 / Blok D", 24, 1, 2, 1, 6, 1, 3),
        (2, "RT 02 / Blok D", 28, 0, 1, 1, 8, 2, 2),
        (3, "RT 03 / Blok D", 30, 2, 3, 1, 7, 0, 4),
        (4, "RT 04 / Blok D", 22, 1, 0, 0, 4, 1, 1),
        (5, "RT 05 / Blok D", 26, 0, 2, 0, 9, 2, 3),
    ]
    for row_idx, rdata in enumerate(dummy_rekap, 5):
        for col_idx, val in enumerate(rdata, 1):
            cell = ws4.cell(row=row_idx, column=col_idx, value=val)
            cell.font = font_data
            cell.border = border_thin
            cell.alignment = Alignment(horizontal="center", vertical="center")

    # Formula Row for TOTAL
    total_row = 10
    ws4.cell(row=total_row, column=1, value="TOTAL")
    ws4.cell(row=total_row, column=2, value="BLOK D (RW 03)")
    for col_idx in range(3, 10):
        col_letter = get_column_letter(col_idx)
        cell = ws4.cell(row=total_row, column=col_idx, value=f"=SUM({col_letter}5:{col_letter}9)")
        cell.font = font_bold
        cell.border = border_thin
        cell.fill = total_fill
        cell.alignment = Alignment(horizontal="center", vertical="center")

    ws4.cell(row=total_row, column=1).font = font_bold
    ws4.cell(row=total_row, column=1).fill = total_fill
    ws4.cell(row=total_row, column=1).alignment = Alignment(horizontal="center", vertical="center")
    ws4.cell(row=total_row, column=2).font = font_bold
    ws4.cell(row=total_row, column=2).fill = total_fill
    ws4.cell(row=total_row, column=2).alignment = Alignment(horizontal="center", vertical="center")

    # Auto-adjust Column Widths for all sheets
    for ws in [ws1, ws2, ws3, ws4]:
        for col in ws.columns:
            max_len = 0
            col_letter = get_column_letter(col[0].column)
            for cell in col:
                val = str(cell.value or '')
                if len(val) > max_len:
                    max_len = len(val)
            ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

    # Remove initial default sheet if empty
    if "Sheet" in wb.sheetnames:
        wb.remove(wb["Sheet"])

    excel_path = os.path.join(out_dir, "Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx")
    wb.save(excel_path)
    print("Master Excel Saved:", excel_path)

if __name__ == "__main__":
    create_form1_docx()
    create_form2_docx()
    create_form3_docx()
    create_form4_docx()
    create_master_excel()
