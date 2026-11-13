import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

out_dir = r"E:\darabaru\formulir_kader_resmi"
os.makedirs(out_dir, exist_ok=True)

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
        self.drawString(135, 22, "| Platform Ekosistem Warga & Kader Digital • FormEngine Kelurahan Cipondoh Indah")
        self.drawRightString(555, 22, f"Hal {self._pageNumber} dari {page_count}")
        self.restoreState()

styles = getSampleStyleSheet()

# Styles
kop_instansi = ParagraphStyle('KopInst', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1, textColor=colors.HexColor("#0F172A"))
kop_kel = ParagraphStyle('KopKel', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=11, leading=14, alignment=1, textColor=colors.HexColor("#0F172A"))
kop_sub = ParagraphStyle('KopSub', parent=styles['Normal'], fontName='Helvetica', fontSize=7.5, leading=10, alignment=1, textColor=colors.HexColor("#475569"))
title_form = ParagraphStyle('TitleForm', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=10, leading=13, alignment=1, textColor=colors.HexColor("#0F172A"))

sec_h = ParagraphStyle('SecH', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=8.5, leading=11, textColor=colors.HexColor("#1E3A8A"), spaceBefore=6, spaceAfter=3)
c_text = ParagraphStyle('CText', parent=styles['Normal'], fontName='Helvetica', fontSize=7.5, leading=10, textColor=colors.HexColor("#1E293B"))
c_bold = ParagraphStyle('CBold', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=10, textColor=colors.HexColor("#0F172A"))
c_white = ParagraphStyle('CWhite', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=7.5, leading=10, textColor=colors.white, alignment=1)

def add_kop(story, instansi, kelurahan, alamat):
    story.append(Paragraph(instansi, kop_instansi))
    story.append(Paragraph(kelurahan, kop_kel))
    story.append(Paragraph(alamat, kop_sub))
    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.2, color=colors.HexColor("#0F172A"), spaceBefore=2, spaceAfter=6))

# -------------------------------------------------------------
# 1. BUILD PDF FORM 1: BANSOS DTKS
# -------------------------------------------------------------
def build_pdf_form1():
    filename = os.path.join(out_dir, "01_Formulir_Pendataan_Bansos_DTKS.pdf")
    doc = SimpleDocTemplate(filename, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=40, bottomMargin=45)
    story = []

    add_kop(story, "PEMERINTAH KOTA TANGERANG — KECAMATAN CIPONDOH",
            "KELURAHAN CIPONDOH INDAH",
            "Sekretariat Kesejahteraan Sosial (Kemas) • Jl. Poris Indah Raya No. 1, Cipondoh Indah 15148")
    
    story.append(Paragraph("FORMULIR PENDATAAN & VERIFIKASI CALON PENERIMA BANTUAN SOSIAL (BANSOS)<br/>DAN PEMUTAKHIRAN DTKS TAHUN 2026", title_form))
    story.append(Spacer(1, 6))

    # I. Identitas
    story.append(Paragraph("I. DATA IDENTITAS KEPALA KELUARGA & ALAMAT DOMISILI", sec_h))
    data1 = [
        [Paragraph("Nomor Kartu Keluarga (No. KK)", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Nama Lengkap Kepala Keluarga", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Nomor Induk Kependudukan (NIK)", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Nomor Handphone / WhatsApp", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Alamat Domisili Nyata di Wilayah", c_bold), Paragraph(": Blok / Jl. ..................................................... RT ....... / RW ....... Kel. Cipondoh Indah", c_text)],
    ]
    t1 = Table(data1, colWidths=[175, 340])
    t1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t1)

    # II. Indikator Kemiskinan
    story.append(Paragraph("II. KONDISI TEMPAT TINGGAL & SOSIAL EKONOMI (INDIKATOR KEMISKINAN)", sec_h))
    data2 = [
        [Paragraph("Status Penguasaan Rumah", c_bold), Paragraph("[  ] Milik Sendiri    [  ] Sewa / Kontrak Bulanan    [  ] Menumpang Famili    [  ] Liar", c_text)],
        [Paragraph("Luas Lantai per Orang", c_bold), Paragraph("[  ] Sempit (< 8 m² / orang)           [  ] Cukup (> 8 m² / orang)", c_text)],
        [Paragraph("Jenis Lantai Terluas", c_bold), Paragraph("[  ] Tanah    [  ] Semen Kasar    [  ] Ubin Retak    [  ] Keramik Baik", c_text)],
        [Paragraph("Jenis Dinding Terluas", c_bold), Paragraph("[  ] Bambu/Seng    [  ] Triplek/Kayu    [  ] Tembok Tanpa Plester    [  ] Tembok Baik", c_text)],
        [Paragraph("Sumber Penerangan & Daya", c_bold), Paragraph("[  ] Numpang Tetangga    [  ] PLN 450 VA    [  ] PLN 900 VA    [  ] > 900 VA", c_text)],
        [Paragraph("Fasilitas Buang Air Besar", c_bold), Paragraph("[  ] BABS / Jamban Kali    [  ] Jamban Bersama    [  ] Jamban Sendiri (Septic Tank)", c_text)],
        [Paragraph("Bahan Bakar Utama Memasak", c_bold), Paragraph("[  ] Kayu Bakar / Arang    [  ] Minyak Tanah    [  ] Gas Elpiji 3 Kg Subsidi", c_text)]
    ]
    t2 = Table(data2, colWidths=[175, 340])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t2)

    # III. Pekerjaan & Penghasilan
    story.append(Paragraph("III. PEKERJAAN & RIWAYAT BANTUAN SOSIAL", sec_h))
    data3 = [
        [Paragraph("Pekerjaan Utama KK", c_bold), Paragraph("[  ] Tidak Bekerja    [  ] Buruh Harian / Cuci    [  ] Ojek / Pedagang    [  ] Karyawan", c_text)],
        [Paragraph("Rata-rata Penghasilan Bulanan", c_bold), Paragraph("[  ] < Rp 1.000.000         [  ] Rp 1.000.000 s/d Rp 2.000.000         [  ] > Rp 2.500.000", c_text)],
        [Paragraph("Riwayat Bansos yang Pernah Ada", c_bold), Paragraph("[  ] PKH    [  ] BPNT Sembako    [  ] PBI BPJS Gratis    [  ] BELUM PERNAH ADA", c_text)]
    ]
    t3 = Table(data3, colWidths=[175, 340])
    t3.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t3)
    story.append(Spacer(1, 10))

    # Tanda Tangan
    sig_data = [
        [Paragraph("Kepala Keluarga / Pemohon,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Kader PSM / Petugas Pendata,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Mengetahui Ketua RT / RW,<br/><br/><br/><br/>( .................................................... )", c_text)],
        [Paragraph("", c_text),
         Paragraph("Mengetahui & Terverifikasi:<br/><b>KASI KEMAS CIPONDOH INDAH</b><br/><br/><br/>( .................................................... )<br/>NIP. ...........................................", c_text),
         Paragraph("", c_text)]
    ]
    tsig = Table(sig_data, colWidths=[171, 172, 172])
    tsig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(tsig)

    doc.build(story, canvasmaker=FormCanvas)
    print("Form 1 PDF built:", filename)

# -------------------------------------------------------------
# 2. BUILD PDF FORM 2: SPM PENDIDIKAN + FOTO
# -------------------------------------------------------------
def build_pdf_form2():
    filename = os.path.join(out_dir, "02_Formulir_Posyandu_SPM_Pendidikan_plus_Foto.pdf")
    doc = SimpleDocTemplate(filename, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=35, bottomMargin=40)
    story = []

    add_kop(story, "PEMERINTAH KOTA TANGERANG — TIM SPM PENDIDIKAN",
            "POKJA PENDIDIKAN KELURAHAN CIPONDOH INDAH",
            "Sekretariat Posyandu RW Cipondoh Indah / Kantor Kelurahan Cipondoh Indah")
    
    story.append(Paragraph("DAFTAR ISIAN PESERTA POSYANDU — SPM PENDIDIKAN KOTA TANGERANG<br/>(PENDATAAN KHUSUS INDIVIDU ANAK USIA SEKOLAH / PUTUS SEKOLAH / RAWAN DO)", title_form))
    story.append(Spacer(1, 4))

    story.append(Paragraph("I. IDENTITAS ANAK / CALON PENERIMA SPM PENDIDIKAN", sec_h))
    d1 = [
        [Paragraph("Nama Lengkap Anak (Sesuai Akta)", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Nomor Induk Kependudukan (NIK)", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Tempat, Tanggal Lahir / Usia", c_bold), Paragraph(": ........................................................ / Usia: ...... Tahun ( L / P )", c_text)],
        [Paragraph("Nama Lengkap Ibu Kandung", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Nomor WhatsApp Orang Tua", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Alamat Domisili Tinggal", c_bold), Paragraph(": Blok / Jl. ..................................................... RT ....... / RW ....... Kel. Cipondoh Indah", c_text)],
    ]
    t1 = Table(d1, colWidths=[175, 340])
    t1.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t1)

    story.append(Paragraph("II. STATUS PENDIDIKAN & RIWAYAT SEKOLAH", sec_h))
    d2 = [
        [Paragraph("Status Keberadaan Sekolah", c_bold), 
         Paragraph("[  ] Belum Pernah Sekolah (Usia 5-6 blm PAUD)     [  ] Bersekolah Aktif<br/>"
                   "[  ] Rawan Putus Sekolah (Sering Bolos/Nunggak)   [  ] Putus Sekolah (DO)<br/>"
                   "[  ] Lulus Tidak Melanjutkan (Lulus SD tdk ke SMP / Lulus SMP tdk ke SMA)", c_text)],
        [Paragraph("Jenjang Pendidikan Terakhir", c_bold), Paragraph("[  ] PAUD/TK      [  ] SD/MI      [  ] SMP/MTs      [  ] SMA/SMK/MA", c_text)],
        [Paragraph("Nama & Alamat Sekolah Asal", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Alasan Utama Putus Sekolah", c_bold), 
         Paragraph("[  ] Ketiadaan Biaya Sekolah / Ekonomi           [  ] Bekerja Membantu Orang Tua<br/>"
                   "[  ] Ijazah Ditahan Sekolah Asal                [  ] Masalah Zonasi / Tidak Lolos PPDB<br/>"
                   "[  ] Menikah Usia Dini                          [  ] Penyandang Disabilitas (ABK)", c_text)]
    ]
    t2 = Table(d2, colWidths=[175, 340])
    t2.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t2)

    story.append(Paragraph("III. REKOMENDASI INTERVENSI KADER 6 SPM", sec_h))
    p_rek = Paragraph(
        "[  ] Usulan Bantuan Beasiswa Tangerang Cerdas / Bantuan Seragam<br/>"
        "[  ] Rekomendasi Pendaftaran PKBM Pendidikan Kesetaraan (Paket A / B / C)<br/>"
        "[  ] Advokasi Penebusan Ijazah Tertahan ke Dinas Pendidikan Kota Tangerang", c_text
    )
    story.append(p_rek)
    story.append(Spacer(1, 8))

    sig_data = [
        [Paragraph("Orang Tua / Wali Murid,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Kader 6 SPM Pendata,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Mengetahui Koordinator SPM,<br/><br/><br/><br/>( .................................................... )", c_text)]
    ]
    tsig = Table(sig_data, colWidths=[171, 172, 172])
    tsig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(tsig)

    # Page 2: Lampiran Foto Bukti
    story.append(PageBreak())
    story.append(Paragraph("LAMPIRAN LEMBAR FOTO DOKUMENTASI BUKTI LAPANGAN<br/>SPM PENDIDIKAN KELURAHAN CIPONDOH INDAH", title_form))
    story.append(Spacer(1, 6))
    story.append(Paragraph("Nama Anak: ..................................................................... | NIK: ................................................ | RT/RW: ..... / .....", c_bold))
    story.append(Spacer(1, 6))

    foto_table_data = [
        [Paragraph("<b>KOTAK 1: FOTO IDENTITAS KK / AKTA</b><br/><br/><br/><br/>[ TEMPELKAN FOTO COPY / SCAN DI SINI ]<br/><br/><br/><br/>", c_text),
         Paragraph("<b>KOTAK 2: FOTO ANAK & ORANG TUA</b><br/><br/><br/><br/>[ TEMPELKAN FOTO KUNJUNGAN RUMAH DI SINI ]<br/><br/><br/><br/>", c_text)],
        [Paragraph("<b>KOTAK 3: FOTO KONDISI RUMAH TINGGAL</b><br/><br/><br/><br/>[ TEMPELKAN FOTO TEMPAT TINGGAL DI SINI ]<br/><br/><br/><br/>", c_text),
         Paragraph("<b>KOTAK 4: FOTO RAPORT / BUKTI DO</b><br/><br/><br/><br/>[ TEMPELKAN BUKTI PUTUS SEKOLAH DI SINI ]<br/><br/><br/><br/>", c_text)]
    ]
    tfoto = Table(foto_table_data, colWidths=[255, 260])
    tfoto.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('GRID', (0,0), (-1,-1), 1, colors.HexColor("#94A3B8")),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(tfoto)

    doc.build(story, canvasmaker=FormCanvas)
    print("Form 2 PDF built:", filename)

# -------------------------------------------------------------
# 3. BUILD PDF FORM 3: 5 PILAR STBM
# -------------------------------------------------------------
def build_pdf_form3():
    filename = os.path.join(out_dir, "03_Formulir_Monitoring_5_Pilar_STBM_Rumah_Sehat.pdf")
    doc = SimpleDocTemplate(filename, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=35, bottomMargin=40)
    story = []

    add_kop(story, "DINAS KESEHATAN KOTA TANGERANG — PUSKESMAS CIPONDOH",
            "TIM POKJA KELURAHAN SEHAT CIPONDOH INDAH",
            "Monitoring & Sanitasi Lingkungan Pemukiman • Wilayah Kerja Kelurahan Cipondoh Indah")
    
    story.append(Paragraph("FORMULIR MONITORING & VERIFIKASI 5 PILAR STBM MENUJU RUMAH SEHAT<br/>(SANITASI TOTAL BERBASIS MASYARAKAT KOTA TANGERANG TAHUN 2026)", title_form))
    story.append(Spacer(1, 4))

    d_id = [
        [Paragraph("Nama Kepala Rumah Tangga / KK", c_bold), Paragraph(": .................................................................................................................", c_text)],
        [Paragraph("Alamat Lokasi Rumah", c_bold), Paragraph(": Blok / Jl. ..................................................... RT ....... / RW ....... No. Rumah: .......", c_text)],
    ]
    t_id = Table(d_id, colWidths=[175, 340])
    t_id.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_id)
    story.append(Spacer(1, 4))

    story.append(Paragraph("INDIKATOR PEMERIKSAAN 5 PILAR STBM:", sec_h))
    
    stbm_data = [
        [Paragraph("PILAR STBM", c_white), Paragraph("PERTANYAAN / KONDISI LAPANGAN", c_white), Paragraph("STATUS", c_white)],
        [Paragraph("<b>PILAR 1:<br/>Stop BABS (Jamban)</b>", c_bold),
         Paragraph("• Apakah rumah memiliki toilet sendiri? [  ] Ya   [  ] Numpang   [  ] Tidak<br/>"
                   "• Jenis kloset: [  ] Leher Angsa   [  ] Plengsengan   [  ] Cemplung Terbuka<br/>"
                   "• Penampungan tinja: [  ] Tangki Septik Kedap Air   [  ] Dibuang ke Got/Kali", c_text),
         Paragraph("<b>[  ] LOLOS<br/>[  ] GAGAL</b>", c_text)],
        [Paragraph("<b>PILAR 2:<br/>Cuci Tangan (CTPS)</b>", c_bold),
         Paragraph("• Tersedia sarana cuci tangan air mengalir di dekat toilet/dapur? [  ] Ya  [  ] Tidak<br/>"
                   "• Tersedia sabun pembersih tangan di lokasi? [  ] Ya  [  ] Tidak", c_text),
         Paragraph("<b>[  ] LOLOS<br/>[  ] GAGAL</b>", c_text)],
        [Paragraph("<b>PILAR 3:<br/>Air Minum (PAMM-RT)</b>", c_bold),
         Paragraph("• Sumber air minum: [  ] PDAM   [  ] Air Isi Ulang Galon   [  ] Sumur Bor<br/>"
                   "• Apakah air minum dimasak hingga mendidih sebelum diminum? [  ] Ya   [  ] Tidak<br/>"
                   "• Apakah makanan matang selalu tertutup tudung saji? [  ] Ya   [  ] Tidak", c_text),
         Paragraph("<b>[  ] LOLOS<br/>[  ] GAGAL</b>", c_text)],
        [Paragraph("<b>PILAR 4:<br/>Sampah Rumah (PSRT)</b>", c_bold),
         Paragraph("• Apakah sampah rumah tangga dipilah organik & anorganik? [  ] Ya   [  ] Tidak<br/>"
                   "• Tempat sampah tertutup rapat? [  ] Ya   [  ] Tidak<br/>"
                   "• Pembuangan: [  ] Diangkut Petugas RW   [  ] Dibakar Sendiri   [  ] Dibuang Liar", c_text),
         Paragraph("<b>[  ] LOLOS<br/>[  ] GAGAL</b>", c_text)],
        [Paragraph("<b>PILAR 5:<br/>Limbah Cair (SPAL)</b>", c_bold),
         Paragraph("• Saluran air limbah kamar mandi: [  ] Tertutup ke Got RW   [  ] Menggenang Halaman<br/>"
                   "• Ada genangan air limbah bau/sarang nyamuk? [  ] Ada   [  ] Bebas Genangan", c_text),
         Paragraph("<b>[  ] LOLOS<br/>[  ] GAGAL</b>", c_text)]
    ]
    t_stbm = Table(stbm_data, colWidths=[120, 315, 80])
    t_stbm.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('ALIGN', (2,1), (2,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_stbm)
    story.append(Spacer(1, 6))

    story.append(Paragraph("<b>KESIMPULAN AKHIR KADER KESLING:</b> [  ] RUMAH SEHAT 5 PILAR LENGKAP &nbsp;&nbsp;&nbsp;&nbsp; [  ] RUMAH BELUM SEHAT (PERLU POKIR BEDAH JAMBAN/SPAL)", c_text))
    story.append(Spacer(1, 10))

    sig_data = [
        [Paragraph("Penghuni Rumah Tinggal,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Kader Kesling / Sanitarian,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Mengetahui Sanitarian Puskesmas,<br/><br/><br/><br/>( .................................................... )", c_text)]
    ]
    tsig = Table(sig_data, colWidths=[171, 172, 172])
    tsig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(tsig)

    doc.build(story, canvasmaker=FormCanvas)
    print("Form 3 PDF built:", filename)

# -------------------------------------------------------------
# 4. BUILD PDF FORM 4: KUNJUNGAN RUMAH ILP & REKAPITULASI RW
# -------------------------------------------------------------
def build_pdf_form4():
    filename = os.path.join(out_dir, "04_Formulir_Kunjungan_Rumah_Kader_ILP_plus_Rekapitulasi.pdf")
    doc = SimpleDocTemplate(filename, pagesize=A4, leftMargin=40, rightMargin=40, topMargin=35, bottomMargin=40)
    story = []

    add_kop(story, "KEMENTERIAN KESEHATAN RI — DINAS KESEHATAN KOTA TANGERANG",
            "INTEGRASI PELAYANAN PRIMER (ILP) POSYANDU CIPONDOH INDAH",
            "Wilayah Kerja: Puskesmas Cipondoh, Kecamatan Cipondoh, Kota Tangerang")
    
    story.append(Paragraph("FORMULIR KUNJUNGAN RUMAH OLEH KADER POSYANDU<br/>(CHECKLIST KELUARGA INTEGRASI PELAYANAN PRIMER / ILP)", title_form))
    story.append(Spacer(1, 4))

    d_id = [
        [Paragraph("Nama Kepala Keluarga / No. KK", c_bold), Paragraph(": ..................................................................... / No. KK: .....................................................", c_text)],
        [Paragraph("Alamat Rumah & Waktu Kunjungan", c_bold), Paragraph(": Blok / Jl. ..................................................... RT ....... / RW ....... Tgl: ....................................", c_text)],
    ]
    t_id = Table(d_id, colWidths=[175, 340])
    t_id.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (0,-1), colors.HexColor("#F1F5F9")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_id)
    story.append(Spacer(1, 4))

    story.append(Paragraph("CHECKLIST PEMERIKSAAN SIKLUS HIDUP ANGGOTA KELUARGA:", sec_h))
    
    life_data = [
        [Paragraph("SASARAN", c_white), Paragraph("HASIL SKRINING KADER DI RUMAH", c_white), Paragraph("TINDAK LANJUT", c_white)],
        [Paragraph("<b>1. IBU HAMIL / NIFAS</b>", c_bold),
         Paragraph("Nama Ibu: .................................................... Usia Kandungan: ...... Bulan<br/>"
                   "• Periksa kehamilan (ANC) rutin di Puskesmas? [  ] Ya  [  ] Tidak<br/>"
                   "• Minum Tablet Tambah Darah (TTD)? [  ] Teratur  [  ] Tidak<br/>"
                   "• Tanda bahaya (kaki bengkak / pusing / pendarahan)? [  ] Ada  [  ] Normal", c_text),
         Paragraph("[  ] Normal<br/>[  ] Rujuk Puskesmas", c_text)],
        [Paragraph("<b>2. BAYI & BALITA<br/>(0 - 59 Bulan)</b>", c_bold),
         Paragraph("Nama Balita: ................................................ Usia: ...... Bln (BB: ... kg, TB: ... cm)<br/>"
                   "• Status Timbangan KMS: [  ] Hijau (Naik)   [  ] Kuning (Tdk Naik)   [  ] BGM (Merah)<br/>"
                   "• Status Imunisasi Dasar: [  ] Lengkap   [  ] Belum Lengkap   [  ] Drop-Out<br/>"
                   "• Tanda Stunting / Gizi Buruk: [  ] Ada Gejala   [  ] Tumbuh Sehat", c_text),
         Paragraph("[  ] Sehat<br/>[  ] Rujuk TPK", c_text)],
        [Paragraph("<b>3. USIA SEKOLAH &<br/>REMAJA (7-18 Th)</b>", c_bold),
         Paragraph("• Remaja putri minum Tablet Tambah Darah di sekolah? [  ] Ya  [  ] Tidak<br/>"
                   "• Ada anggota keluarga usia sekolah yang merokok? [  ] Ya  [  ] Tidak<br/>"
                   "• Riwayat batuk berdahak > 2 minggu di keluarga? [  ] Ada  [  ] Tidak", c_text),
         Paragraph("[  ] Sehat<br/>[  ] Edukasi", c_text)],
        [Paragraph("<b>4. USIA PRODUKTIF<br/>(19 - 59 Tahun)</b>", c_bold),
         Paragraph("• Skrining PTM (Hipertensi / Gula Darah)? [  ] Rutin  [  ] Belum Pernah<br/>"
                   "• Riwayat Tekanan Darah Tinggi: [  ] Terkontrol Obat  [  ] Tidak Terkontrol", c_text),
         Paragraph("[  ] Terkontrol<br/>[  ] Rujuk Posbindu", c_text)],
        [Paragraph("<b>5. LANSIA (>= 60 Th)</b>", c_bold),
         Paragraph("Nama Lansia: ................................................. Usia: ...... Tahun<br/>"
                   "• Kemandirian: [  ] Mandiri Penuh   [  ] Perlu Bantuan   [  ] Terbaring Sakit<br/>"
                   "• Keluhan menahun: [  ] Stroke   [  ] Lumpuh Sendi   [  ] Pikun Berat", c_text),
         Paragraph("<b>[  ] Pasang Tombol<br/>SOS DaraBaru</b>", c_text)]
    ]
    t_life = Table(life_data, colWidths=[115, 305, 95])
    t_life.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#047857")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 3),
        ('BOTTOMPADDING', (0,0), (-1,-1), 3),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
        ('ALIGN', (2,1), (2,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(t_life)
    story.append(Spacer(1, 8))

    sig_data = [
        [Paragraph("Kepala Keluarga / Sasaran,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Kader Posyandu Pendata,<br/><br/><br/><br/>( .................................................... )", c_text),
         Paragraph("Mengetahui Bidan Pembina,<br/><br/><br/><br/>( .................................................... )", c_text)]
    ]
    tsig = Table(sig_data, colWidths=[171, 172, 172])
    tsig.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 2),
        ('BOTTOMPADDING', (0,0), (-1,-1), 2),
    ]))
    story.append(tsig)

    # Page 2: Rekapitulasi RW
    story.append(PageBreak())
    story.append(Paragraph("REKAPITULASI LAPORAN BULANAN KUNJUNGAN RUMAH KADER POSYANDU<br/>WILAYAH KELURAHAN CIPONDOH INDAH — KOTA TANGERANG<br/>BULAN: ....................................... TAHUN 2026", title_form))
    story.append(Spacer(1, 8))

    rekap_data = [
        [Paragraph("NO", c_white), Paragraph("RT/RW", c_white), Paragraph("JUMLAH KK<br/>DIKUNJUNGI", c_white),
         Paragraph("IBU HAMIL<br/>RISTI", c_white), Paragraph("BALITA BGM<br/>/ STUNTING", c_white),
         Paragraph("REMAJA<br/>MEROKOK", c_white), Paragraph("PTM HIPERTENSI<br/>/ DIABETES", c_white),
         Paragraph("LANSIA<br/>BEDRIDDEN", c_white), Paragraph("TOTAL RUJUKAN<br/>PUSKESMAS", c_white)],
        [Paragraph("1", c_text), Paragraph("RT 01 / Blok D", c_text), Paragraph("24 KK", c_text), Paragraph("1 Orang", c_text), Paragraph("2 Anak", c_text), Paragraph("4 Jiwa", c_text), Paragraph("6 Jiwa", c_text), Paragraph("1 Orang", c_text), Paragraph("3 Pasien", c_text)],
        [Paragraph("2", c_text), Paragraph("RT 02 / Blok D", c_text), Paragraph("28 KK", c_text), Paragraph("0 Orang", c_text), Paragraph("1 Anak", c_text), Paragraph("5 Jiwa", c_text), Paragraph("8 Jiwa", c_text), Paragraph("2 Orang", c_text), Paragraph("2 Pasien", c_text)],
        [Paragraph("3", c_text), Paragraph("RT 03 / Blok D", c_text), Paragraph("30 KK", c_text), Paragraph("2 Orang", c_text), Paragraph("3 Anak", c_text), Paragraph("3 Jiwa", c_text), Paragraph("7 Jiwa", c_text), Paragraph("0 Orang", c_text), Paragraph("4 Pasien", c_text)],
        [Paragraph("4", c_text), Paragraph("RT 04 / Blok D", c_text), Paragraph("22 KK", c_text), Paragraph("1 Orang", c_text), Paragraph("0 Anak", c_text), Paragraph("2 Jiwa", c_text), Paragraph("4 Jiwa", c_text), Paragraph("1 Orang", c_text), Paragraph("1 Pasien", c_text)],
        [Paragraph("5", c_text), Paragraph("RT 05 / Blok D", c_text), Paragraph("26 KK", c_text), Paragraph("0 Orang", c_text), Paragraph("2 Anak", c_text), Paragraph("4 Jiwa", c_text), Paragraph("9 Jiwa", c_text), Paragraph("2 Orang", c_text), Paragraph("3 Pasien", c_text)],
        [Paragraph("<b>TOTAL</b>", c_bold), Paragraph("<b>BLOK D</b>", c_bold), Paragraph("<b>130 KK</b>", c_bold), Paragraph("<b>4 Orang</b>", c_bold), Paragraph("<b>8 Anak</b>", c_bold), Paragraph("<b>18 Jiwa</b>", c_bold), Paragraph("<b>34 Jiwa</b>", c_bold), Paragraph("<b>6 Orang</b>", c_bold), Paragraph("<b>13 Pasien</b>", c_bold)]
    ]
    t_rekap = Table(rekap_data, colWidths=[24, 76, 55, 55, 60, 55, 65, 55, 70])
    t_rekap.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('BACKGROUND', (0,-1), (-1,-1), colors.HexColor("#FEF3C7")),
    ]))
    story.append(t_rekap)
    story.append(Spacer(1, 15))

    sig_rekap = [
        [Paragraph("Koordinator Kader Posyandu RW,<br/><br/><br/><br/>( ................................................................ )", c_text),
         Paragraph("Mengetahui,<br/><b>KASI KEMAS KELURAHAN CIPONDOH INDAH</b><br/><br/><br/>( ................................................................ )<br/>NIP. ............................................................", c_text)]
    ]
    t_srk = Table(sig_rekap, colWidths=[255, 260])
    t_srk.setStyle(TableStyle([
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
    ]))
    story.append(t_srk)

    doc.build(story, canvasmaker=FormCanvas)
    print("Form 4 PDF built:", filename)

if __name__ == "__main__":
    build_pdf_form1()
    build_pdf_form2()
    build_pdf_form3()
    build_pdf_form4()
