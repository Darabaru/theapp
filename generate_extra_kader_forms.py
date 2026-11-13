import os
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

base_root = r"E:\darabaru\Master_tabel_darabaru\03_kader_verifikator\formulir_kader_resmi"

def set_cell_background(cell, fill_hex):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), fill_hex)
    tcPr.append(shd)

def set_cell_margins(cell, top=60, bottom=60, left=80, right=80):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = OxmlElement('w:tcMar')
    for m, val in [('top', top), ('bottom', bottom), ('left', left), ('right', right)]:
        node = OxmlElement(f'w:{m}')
        node.set(qn('w:w'), str(val))
        node.set(qn('w:type'), 'dxa')
        tcMar.append(node)
    tcPr.append(tcMar)

class FormCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(FormCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_decorations(num_pages)
            super(FormCanvas, self).showPage()
        super(FormCanvas, self).save()

    def draw_decorations(self, page_count):
        self.saveState()
        # Translucent Central Watermark
        self.saveState()
        self.setFont("Helvetica-Bold", 68)
        self.setFillColor(colors.HexColor("#CBD5E1"), alpha=0.18)
        self.translate(297, 420)
        self.rotate(45)
        self.drawCentredString(0, 0, "DARABARU")
        self.restoreState()

        # Running Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(40, 32, 555, 32)
        
        self.setFont("Helvetica-Bold", 7.5)
        self.setFillColor(colors.HexColor("#0D9488")) # DaraBaru Teal
        self.drawString(40, 22, "Diolah oleh DaraBaru")
        
        self.setFont("Helvetica-Oblique", 7)
        self.setFillColor(colors.HexColor("#64748B"))
        self.drawString(135, 22, "| Platform Ekosistem Warga & Kader Lapangan • DaraBaru FormEngine")
        self.drawRightString(555, 22, f"Hal {self._pageNumber} dari {page_count}")
        self.restoreState()

styles = getSampleStyleSheet()
kop_instansi = ParagraphStyle('KopInst', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1, textColor=colors.HexColor("#0F172A"))
kop_kel = ParagraphStyle('KopKel', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=11, leading=14, alignment=1, textColor=colors.HexColor("#0F172A"))
kop_sub = ParagraphStyle('KopSub', parent=styles['Normal'], fontName='Helvetica', fontSize=7.5, leading=10, alignment=1, textColor=colors.HexColor("#475569"))
title_form = ParagraphStyle('TitleForm', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1, textColor=colors.HexColor("#0F172A"))
sec_h = ParagraphStyle('SecH', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=8.5, leading=11, textColor=colors.HexColor("#1E3A8A"), spaceBefore=6, spaceAfter=3)
c_text = ParagraphStyle('CText', parent=styles['Normal'], fontName='Helvetica', fontSize=7.5, leading=10, textColor=colors.HexColor("#1E293B"))
c_bold = ParagraphStyle('CBold', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=10, textColor=colors.HexColor("#0F172A"))
c_white = ParagraphStyle('CWhite', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=10, textColor=colors.white, alignment=1)

def build_generic_form(subpath, base_name, kop_1, kop_2, kop_3, title, sections, table_data, sig_data):
    # 1. DOCX
    doc = docx.Document()
    for s in doc.sections:
        s.top_margin = Inches(0.55)
        s.bottom_margin = Inches(0.55)
        s.left_margin = Inches(0.7)
        s.right_margin = Inches(0.7)

    # Kop
    pk = doc.add_paragraph()
    pk.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pk.add_run(f"{kop_1}\n").bold = True
    pk.add_run(f"{kop_2}\n").bold = True
    pk.add_run(f"{kop_3}\n").font.size = Pt(8)
    p_line = doc.add_paragraph()
    p_line.add_run("―" * 65).bold = True
    p_line.alignment = WD_ALIGN_PARAGRAPH.CENTER

    pt = doc.add_paragraph()
    pt.alignment = WD_ALIGN_PARAGRAPH.CENTER
    pt.add_run(f"{title}\n").bold = True

    for sec_title, rows in sections:
        h = doc.add_paragraph(sec_title)
        h.runs[0].bold = True
        h.runs[0].font.size = Pt(9)
        tbl = doc.add_table(rows=len(rows), cols=2)
        tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
        for r_idx, (lbl, val) in enumerate(rows):
            c0, c1 = tbl.rows[r_idx].cells[0], tbl.rows[r_idx].cells[1]
            c0.width, c1.width = Inches(2.2), Inches(4.8)
            c0.text, c1.text = lbl, val
            c0.paragraphs[0].runs[0].font.size = Pt(8.5)
            c1.paragraphs[0].runs[0].font.size = Pt(8.5)
            set_cell_background(c0, "F1F5F9")
            set_cell_margins(c0)
            set_cell_margins(c1)

    if table_data:
        h_tbl, rows_tbl = table_data
        doc.add_paragraph(h_tbl).runs[0].bold = True
        tbl_m = doc.add_table(rows=len(rows_tbl), cols=len(rows_tbl[0]))
        tbl_m.alignment = WD_TABLE_ALIGNMENT.CENTER
        for r_idx, rvals in enumerate(rows_tbl):
            for c_idx, val in enumerate(rvals):
                cell = tbl_m.rows[r_idx].cells[c_idx]
                cell.text = str(val)
                cell.paragraphs[0].runs[0].font.size = Pt(7.5)
                if r_idx == 0:
                    set_cell_background(cell, "1E3A8A")
                    cell.paragraphs[0].runs[0].font.color.rgb = RGBColor(255, 255, 255)
                    cell.paragraphs[0].runs[0].bold = True

    # Sig
    p_sig = doc.add_paragraph()
    p_sig.paragraph_format.space_before = Pt(8)
    tbl_s = doc.add_table(rows=1, cols=len(sig_data))
    tbl_s.alignment = WD_TABLE_ALIGNMENT.CENTER
    for idx, s in enumerate(sig_data):
        c = tbl_s.rows[0].cells[idx]
        c.text = s
        c.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        for run in c.paragraphs[0].runs:
            run.font.size = Pt(8)

    docx_path = os.path.join(base_root, subpath, f"{base_name}.docx")
    doc.save(docx_path)
    print("Saved DOCX:", docx_path)

    # 2. PDF
    pdf_path = os.path.join(base_root, subpath, f"{base_name}.pdf")
    pdf_doc = SimpleDocTemplate(pdf_path, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=35, bottomMargin=40)
    pdf_story = []

    pdf_story.append(Paragraph(kop_1, kop_instansi))
    pdf_story.append(Paragraph(kop_2, kop_kel))
    pdf_story.append(Paragraph(kop_3, kop_sub))
    pdf_story.append(Spacer(1, 4))
    pdf_story.append(HRFlowable(width="100%", thickness=1.2, color=colors.HexColor("#0F172A"), spaceBefore=2, spaceAfter=6))
    pdf_story.append(Paragraph(title, title_form))
    pdf_story.append(Spacer(1, 4))

    for sec_title, rows in sections:
        pdf_story.append(Paragraph(sec_title, sec_h))
        tbl_d = [[Paragraph(lbl, c_bold), Paragraph(val.replace('\n', '<br/>'), c_text)] for lbl, val in rows]
        t = Table(tbl_d, colWidths=[175, 340])
        t.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('LEFTPADDING', (0,0), (-1,-1), 6),
            ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ]))
        pdf_story.append(t)

    if table_data:
        h_tbl, rows_tbl = table_data
        pdf_story.append(Paragraph(h_tbl, sec_h))
        pdf_t_data = []
        for r_idx, rvals in enumerate(rows_tbl):
            if r_idx == 0:
                pdf_t_data.append([Paragraph(str(v), c_white) for v in rvals])
            else:
                pdf_t_data.append([Paragraph(str(v), c_text) for v in rvals])
        t_m = Table(pdf_t_data, colWidths=[515 / len(rows_tbl[0])] * len(rows_tbl[0]))
        t_m.setStyle(TableStyle([
            ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
            ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
            ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
            ('TOPPADDING', (0,0), (-1,-1), 3),
            ('BOTTOMPADDING', (0,0), (-1,-1), 3),
            ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ]))
        pdf_story.append(t_m)

    pdf_story.append(Spacer(1, 8))
    sig_p_data = [[Paragraph(s.replace('\n', '<br/>'), c_text) for s in sig_data]]
    tsig = Table(sig_p_data, colWidths=[515 / len(sig_data)] * len(sig_data))
    tsig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    pdf_story.append(tsig)

    pdf_doc.build(pdf_story, canvasmaker=FormCanvas)
    print("Saved PDF:", pdf_path)

# 1. TPK BKKBN
build_generic_form(
    r"00_STANDAR_NASIONAL\03_kader_tpk_bkkbn_stunting",
    "Formulir_Pendampingan_TPK_Stunting",
    "BADAN KEPENDUDUKAN DAN KELUARGA BERENCANA NASIONAL (BKKBN)",
    "TIM PENDAMPING KELUARGA (TPK) PENCEGAHAN STUNTING",
    "Sekretariat TPPS Kelurahan Cipondoh Indah • Aplikasi Elsimil BKKBN",
    "FORMULIR PENDAMPINGAN KELUARGA SASARAN BERISIKO STUNTING (TPK BKKBN)",
    [
        ("I. IDENTITAS KELUARGA SASARAN PENDAMPINGAN", [
            ("Kategori Sasaran Pendampingan", "[  ] Calon Pengantin (Catin)    [  ] Ibu Hamil    [  ] Ibu Pascasalin    [  ] Baduta (0-23 Bln)"),
            ("Nama Lengkap Sasaran / NIK", ": ..................................................................... / NIK: ....................................................."),
            ("Nama Suami/Pasangan / NIK", ": ..................................................................... / NIK: ....................................................."),
            ("Nomor WhatsApp Aktif / Alamat", ": .................................................... / Blok / RT: ..... / RW: ..... Kel. Cipondoh Indah")
        ]),
        ("II. SKRINING PENGUKURAN RISIKO STUNTING (ANTROPOMETRI)", [
            ("Calon Pengantin: Kadar Hemoglobin (Hb)", ": .............. g/dL  (Status: [  ] Normal >= 12    [  ] Anemia < 12)"),
            ("Ibu Hamil: Lingkar Lengan Atas (LILA)", ": .............. cm   (Status: [  ] Normal >= 23.5  [  ] Risiko KEK < 23.5)"),
            ("Baduta: Berat Badan (BB) & Panjang (PB)", ": BB: ........ kg, PB: ........ cm (Status Z-Score: [  ] Gizi Baik   [  ] Stunting < -2 SD)"),
            ("Kondisi Fasilitas Sanitasi Jamban & Air", "[  ] Jamban Sehat Septic Tank      [  ] BABS Kali      [  ] Air Minum Layak")
        ]),
        ("III. REKOMENDASI INTERVENSI TIM TPK", [
            ("Rencana Intervensi Bantuan", "[  ] Distribusi Tablet Tambah Darah (TTD)    [  ] Bantuan Pangan Gizi PMT Telur/Susu DaraBaru\n[  ] Rujukan Konseling Puskesmas             [  ] Usulan Bantuan Jamban Sehat POKIR")
        ])
    ],
    None,
    [
        "Sasaran / Keluarga Didampingi,\n\n\n\n( ............................................ )",
        "Kader TPK (Bidan/PKK/KB),\n\n\n\n( ............................................ )",
        "Mengetahui,\nKoordinator TPK Kelurahan\n\n\n( ............................................ )"
    ]
)

# 2. Dasawisma PKK
build_generic_form(
    r"00_STANDAR_NASIONAL\04_kader_dasawisma_pkk",
    "Buku_Catatan_Keluarga_Dasawisma",
    "TIM PENGGERAK PEMBERDAYAAN DAN KESEJAHTERAAN KELUARGA (TP-PKK)",
    "POKJA DASA WISMA KELURAHAN CIPONDOH INDAH",
    "Format Baku Buku Catatan Keluarga Dasawisma Kemendagri",
    "BUKU CATATAN DATA WARGA DASA WISMA (REKAP 10-20 KELUARGA RT)",
    [
        ("I. DATA IDENTITAS KELUARGA DASA WISMA", [
            ("Nama Dasawisma / No. Urut Rumah", ": Dasawisma ............................................................. / Rumah No: ................................"),
            ("Nama Kepala Rumah Tangga / KK", ": ..................................................................... / No. KK: ....................................................."),
            ("Alamat Rumah", ": Blok / Jl. ..................................................... RT ....... / RW ....... Kel. Cipondoh Indah")
        ])
    ],
    ("II. DATA ANGGOTA KELUARGA & AKTIVITAS DASA WISMA", [
        ["NO", "NAMA LENGKAP", "STATUS KELUARGA", "JK", "USIA", "PENDIDIKAN", "PEKERJAAN", "STATUS KESEHATAN", "KEGIATAN PKK"],
        ["1", "Suryadi", "Kepala Keluarga", "L", "42", "SMA", "Karyawan", "Sehat", "Kerja Bakti RT"],
        ["2", "Siti Aminah", "Istri", "P", "38", "SMP", "Ibu RT / UMKM", "Sehat", "Arisan Dawis"],
        ["3", "Rizky Pratama", "Anak", "L", "14", "SMP", "Pelajar", "Sehat", "Karang Taruna"],
        ["4", "Kenzo Alfaro", "Anak", "L", "4", "PAUD", "Belum", "Gizi Baik", "Posyandu Balita"]
    ]),
    [
        "Kepala Keluarga,\n\n\n\n( ............................................ )",
        "Kader Dasa Wisma RT,\n\n\n\n( ............................................ )",
        "Mengetahui,\nKetua Pokja PKK RW\n\n\n( ............................................ )"
    ]
)

# 3. Jumantik PJB
build_generic_form(
    r"00_STANDAR_NASIONAL\05_kader_jumantik",
    "Kartu_Pemeriksaan_Jentik_PJB",
    "KEMENTERIAN KESEHATAN RI — DINAS KESEHATAN KOTA TANGERANG",
    "KADER JUMANTIK PEMBERANTASAN SARANG NYAMUK (PSN)",
    "Puskesmas Cipondoh & Kelurahan Cipondoh Indah",
    "KARTU PEMERIKSAAN JENTIK BERKALA (PJB) & REKAP ANGKA BEBAS JENTIK (ABJ)",
    [
        ("I. IDENTITAS TEMPAT PEMERIKSAAN", [
            ("Nama Kepala Rumah Tangga / Pemilik", ": ................................................................................................................."),
            ("Alamat Rumah / Lokasi", ": Blok / Jl. ..................................................... RT ....... / RW ....... Kel. Cipondoh Indah"),
            ("Tanggal & Waktu Pemeriksaan", ": Setiap Jumat Pukul: ........................... Wib")
        ])
    ],
    ("II. CATATAN PEMERIKSAAN WADAH PENAMPUNGAN AIR (KONTRAINER)", [
        ["MINGGU KE-", "TANGGAL", "BAK MANDI", "DRUM / TORN", "DISPENSER", "POT / BAN BEKAS", "STATUS JENTIK", "PARAF KADER"],
        ["Minggu I", "06/11/2026", "Negatif (-)", "Negatif (-)", "Negatif (-)", "Negatif (-)", "BEBAS JENTIK", "Ibu Endang"],
        ["Minggu II", "13/11/2026", "Positif (+)", "Negatif (-)", "Negatif (-)", "Negatif (-)", "ADA JENTIK (Kuras)", "Ibu Endang"],
        ["Minggu III", "20/11/2026", "Negatif (-)", "Negatif (-)", "Negatif (-)", "Negatif (-)", "BEBAS JENTIK", "Ibu Endang"],
        ["Minggu IV", "27/11/2026", "Negatif (-)", "Negatif (-)", "Negatif (-)", "Negatif (-)", "BEBAS JENTIK", "Ibu Endang"]
    ]),
    [
        "Pemilik Rumah / Kontainer,\n\n\n\n( ............................................ )",
        "Kader Jumantik RW,\n\n\n\n( ............................................ )",
        "Sanitarian Puskesmas Cipondoh,\n\n\n\n( ............................................ )"
    ]
)

# 4. Linmas Kamtibmas
build_generic_form(
    r"00_STANDAR_NASIONAL\06_kader_linmas_trantib",
    "Buku_Jurnal_Poskamling_Linmas",
    "KEMENTERIAN DALAM NEGERI — SATUAN POLISI PAMONG PRAJA KOTA TANGERANG",
    "SATGAS PERLINDUNGAN MASYARAKAT (LINMAS) KELURAHAN CIPONDOH INDAH",
    "Seksi Trantibum Kelurahan Cipondoh Indah & SPKT Polsek Cipondoh",
    "BUKU JURNAL POS KAMLING & LAPORAN HARIAN KAMTIBMAS RW",
    [
        ("I. DATA POSKO RONDA & REGU JAGA", [
            ("Nama Pos Ronda / Pos Kamling", ": Pos Ronda Terpadu Blok D RW 03 (Rumah DaraBaru)"),
            ("Regu Petugas Jaga Malam", ": 1. .....................................................  2. ....................................................."),
            ("Status Komunikasi Radio LoRa Darurat", "[  ] Online / Terhubung Gateway     [  ] Siaga Frekuensi 915 MHz")
        ])
    ],
    ("II. JURNAL KEJADIAN & PATROLI KAMTIBMAS MALAM", [
        ["JAM", "LOKASI PATROLI", "JENIS KEJADIAN / LAPORAN", "TINDAKAN YANG DIAMBIL", "KETERANGAN"],
        ["23:00", "Portal Masuk Blok D", "Pemeriksaan Tamu Asing", "Dicatat KTP & Tujuan", "Aman"],
        ["01:30", "Keliling Gang RT 01-05", "Patroli Penerangan Jalan", "Lampu Gang Padam Dilaporkan", "Kondusif"],
        ["03:15", "Posko Utama", "Alarm Tombol SOS Lansia", "Pengecekan Rumah Ibu Maimunah RT 03", "Medis Teratasi"]
    ]),
    [
        "Komandan Regu Linmas,\n\n\n\n( ............................................ )",
        "Ketua RW 03 Cipondoh Indah,\n\n\n\n( ............................................ )",
        "Bhabinkamtibmas Polsek Cipondoh,\n\n\n\n( ............................................ )"
    ]
)

# 5. RTLH Bedah Rumah
build_generic_form(
    r"01_BANTEN\KOTA_TANGERANG\04_kader_rtlh_bedah_rumah",
    "Formulir_Verifikasi_Bedah_Rumah_RTLH",
    "PEMERINTAH KOTA TANGERANG — DINAS PERUMAHAN DAN PERMUKIMAN",
    "TIM PENGELOLA BEDAH RUMAH & LPM KELURAHAN CIPONDOH INDAH",
    "Program Bedah Rumah APBD / POKIR Dewan RI Kota Tangerang",
    "FORMULIR VERIFIKASI KELAYAKAN CALON PENERIMA BANTUAN BEDAH RUMAH (RTLH)",
    [
        ("I. DATA IDENTITAS PEMILIK RUMAH & LEGALITAS TANAH", [
            ("Nama Lengkap Pemilik Rumah", ": ................................................................................................................."),
            ("Nomor KTP (NIK) / Nomor Kartu Keluarga", ": ..................................................................... / No. KK: ....................................................."),
            ("Alamat Lengkap Rumah Tinggal", ": Blok / Jl. ..................................................... RT ....... / RW ....... Kel. Cipondoh Indah"),
            ("Status Kepemilikan & Legalitas Tanah", "[  ] Sertifikat Hak Milik (SHM)    [  ] Akta Jual Beli (AJB)    [  ] Girik (Bebas Sengketa)")
        ]),
        ("II. VERIFIKASI TINGKAT KERUSAKAN BANGUNAN FISIK", [
            ("Kondisi Atap & Kuda-kuda", "[  ] Bocor Parah / Rangka Lapuk Termakan Rayap    [  ] Seng Karat Rawan Runtuh"),
            ("Kondisi Dinding Rumah", "[  ] Bilik Bambu Bolong    [  ] Triplek Lapuk    [  ] Tembok Retak Miring Rawan Ambruk"),
            ("Kondisi Lantai Rumah", "[  ] Tanah Liat    [  ] Semen Kasar Rusak Hancur    [  ] Sering Tergenang Banjir"),
            ("Ventilasi & Pencahayaan Alami", "[  ] Gelap Tanpa Jendela / Pengap                [  ] Ada Jendela Terbatas")
        ]),
        ("III. REKOMENDASI ANGGARAN & PENGUSUL", [
            ("Alokasi Bantuan POKIR Dewan", "Rp 25.000.000 (Dua Puluh Lima Juta Rupiah) per Unit Bedah Rumah"),
            ("Prioritas Penanganan", "[  ] PRIORITAS 1 (Sangat Mendesak)     [  ] PRIORITAS 2     [  ] DAPAT DITUNDA")
        ])
    ],
    None,
    [
        "Calon Penerima Bantuan,\n\n\n\n( ............................................ )",
        "Kader Verifikator RTLH,\n\n\n\n( ............................................ )",
        "Mengetahui,\nKetua LPM Cipondoh Indah\n\n\n( ............................................ )"
    ]
)

# 6. Carik Jakarta
build_generic_form(
    r"02_DKI_JAKARTA\PROVINSI_DKI\01_kader_carik_jakarta_dasawisma",
    "Instrumen_Carik_Jakarta_Dasawisma",
    "PEMERINTAH PROVINSI DKI JAKARTA — DINAS PPAPP",
    "KADER DASA WISMA PKK PROVINSI DKI JAKARTA",
    "Sistem Terpadu Pendataan Satu Pintu Carik Jakarta",
    "INSTRUMEN PENDATAAN KELUARGA TERPADU SATU PINTU CARIK JAKARTA",
    [
        ("I. DATA BANGUNAN & KELUARGA", [
            ("Nomor Induk Bangunan (NIB)", ": ................................................................................................................."),
            ("Nama Kepala Keluarga / NIK", ": ..................................................................... / NIK: ....................................................."),
            ("Status Kepemilikan Rumah", "[  ] Milik Sendiri    [  ] Kontrak/Sewa    [  ] Menumpang    [  ] Rumah Dinas")
        ]),
        ("II. SKRINING BANTUAN SOSIAL PROVINSI DKI", [
            ("Kartu Bantuan Sosial yang Diterima", "[  ] KJP Plus      [  ] KJMU Mahasiswa      [  ] Kartu Lansia Jakarta (KLJ)\n[  ] Kartu Penyandang Disabilitas Jakarta (KPDJ)    [  ] Kartu Anak Jakarta (KAJ)"),
            ("Status Desil Kemiskinan Terdaftar", "[  ] Desil 1 (Sangat Miskin)    [  ] Desil 2 (Miskin)    [  ] Desil 3 (Hampir Miskin)    [  ] Desil 4+")
        ])
    ],
    None,
    [
        "Kepala Keluarga,\n\n\n\n( ............................................ )",
        "Kader Dasawisma DKI,\n\n\n\n( ............................................ )",
        "Mengetahui,\nKetua RW Setempat\n\n\n( ............................................ )"
    ]
)

# 7. KJP Plus
build_generic_form(
    r"02_DKI_JAKARTA\PROVINSI_DKI\02_kader_kjp_plus_pendidikan",
    "Formulir_Verval_KJP_Plus",
    "DINAS PENDIDIKAN PROVINSI DKI JAKARTA — UPT P4OP",
    "TIM VERIFIKASI DAN VALIDASI KELAYAKAN BANTUAN PENDIDIKAN",
    "Pusat Pelayanan Pendanaan Personal dan Operasional Pendidikan (P4OP)",
    "FORMULIR VERIFIKASI FAKTUAL KELAYAKAN KJP PLUS & KJMU",
    [
        ("I. IDENTITAS SISWA & SEKOLAH", [
            ("Nama Lengkap Siswa / NIK", ": ..................................................................... / NIK: ....................................................."),
            ("Nama Satuan Pendidikan / Sekolah", ": ............................................................. / Kelas: ....................................................."),
            ("Nomor Rekening Bank DKI Siswa", ": .................................................................................................................")
        ]),
        ("II. VERIFIKASI KELAYAKAN EKONOMI LAPANGAN", [
            ("Kondisi Ekonomi Keluarga", "[  ] Orang Tua Terkena PHK      [  ] Anak Yatim/Piatu      [  ] Buruh Harian Lepas"),
            ("Pengeluaran Bulanan Keluarga", "[  ] Di Bawah Rp 2.000.000        [  ] Rp 2.000.000 s/d Rp 3.500.000"),
            ("Kepemilikan Kendaraan Bermotor", "[  ] Tidak Punya Motor    [  ] 1 Sepeda Motor Tua    [  ] Memiliki Mobil (Tolak)")
        ]),
        ("III. KESIMPULAN REKOMENDASI TIM VERIFIKATOR", [
            ("Hasil Uji Faktual", "[  ] DIREKOMENDASIKAN MENERIMA KJP PLUS / KJMU\n[  ] DITOLAK (Keluarga Tergolong Mampu Secara Finansial)")
        ])
    ],
    None,
    [
        "Orang Tua Siswa,\n\n\n\n( ............................................ )",
        "Kader Verifikator Lapangan,\n\n\n\n( ............................................ )",
        "Mengetahui,\nKepala Sekolah / Tim P4OP\n\n\n( ............................................ )"
    ]
)

print("ALL EXTRA FORMS COMPILED!")
