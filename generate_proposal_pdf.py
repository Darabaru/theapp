import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_decorations(num_pages)
            super(NumberedCanvas, self).showPage()
        super(NumberedCanvas, self).save()

    def draw_page_decorations(self, page_count):
        self.saveState()
        self.setFont("Helvetica-Bold", 7)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(45, 805, "EXECUTIVE PITCH MEMORANDUM: THE PERMANENT CONSTITUENCY ENGINE")
            self.drawRightString(550, 805, "CONFIDENTIAL / STRATEGIC INVESTMENT")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.5)
            self.line(45, 798, 550, 798)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.5)
        self.line(45, 45, 550, 45)
        
        self.setFont("Helvetica", 7)
        self.drawString(45, 33, "DARABARU ECOSYSTEM & HYPERLOCAL RESILIENCE NETWORK")
        page_str = f"Halaman {self._pageNumber} dari {page_count}"
        self.drawRightString(550, 33, page_str)
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=45,
        rightMargin=45,
        topMargin=55,
        bottomMargin=55
    )
    
    styles = getSampleStyleSheet()
    
    # Custom styles
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=6
    )
    
    sub_title = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=15
    )
    
    h1 = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=14,
        spaceAfter=6,
        keepWithNext=True
    )
    
    h2 = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=13,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=10,
        spaceAfter=4,
        keepWithNext=True
    )
    
    body = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#334155"),
        spaceAfter=6
    )
    
    body_bold = ParagraphStyle(
        'BodyBold_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#0F172A")
    )
    
    callout_text = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica-Oblique',
        fontSize=8.5,
        leading=12,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=10,
        textColor=colors.HexColor("#0F172A")
    )
    
    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        textColor=colors.white
    )

    story = []
    
    # Title & Metadata
    story.append(Paragraph("MEMORANDUM INVESTASI & EXECUTIVE PITCH", title_style))
    story.append(Paragraph("THE PERMANENT CONSTITUENCY ENGINE: MENGUBAH CAPITAL EXPENDITURE MENJADI ASET POLITIK TERKUNCI ABADI", sub_title))
    
    # Meta box
    meta_data = [
        [Paragraph("<b>Sasaran Investor:</b> Calon Anggota DPR RI / Strategic Capital Injector", table_cell),
         Paragraph("<b>Klasifikasi:</b> STRICTLY CONFIDENTIAL / EYES ONLY", table_cell)],
        [Paragraph("<b>Format:</b> High-Stakes Investment Pitch Deck", table_cell),
         Paragraph("<b>Entitas:</b> DaraBaru Hiperlokal, Posyandu Hub, Media House", table_cell)]
    ]
    t_meta = Table(meta_data, colWidths=[250, 255])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F1F5F9")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 10))
    
    # Executive Hook Box
    hook_text = (
        "<b>The Reality Check:</b> Setiap periode pemilu, seorang kandidat DPR RI membakar rata-rata "
        "Rp 15 hingga Rp 35 Miliar. Tragedinya: 80% dana habis untuk baliho yang sobek, kaos yang jadi lap dapur, "
        "dan bansos yang disunat makelar timses. Pasca hari H, kandidat kembali ke titik nol tanpa database.<br/>"
        "<b>The Asymmetric Bet:</b> Dokumen ini bukan proposal sumbangan. Ini adalah akuisisi infrastruktur "
        "kedaulatan warga yang mengunci puluhan ribu keluarga secara harian berbasis jaringan Posyandu & teknologi mikro."
    )
    t_hook = Table([[Paragraph(hook_text, callout_text)]], colWidths=[505])
    t_hook.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF3C7")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#F59E0B")),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_hook)
    story.append(Spacer(1, 10))
    
    # Section 1
    story.append(Paragraph("1. Anatomi Perbandingan: Model Lama vs Ekosistem DaraBaru", h1))
    comp_data = [
        [Paragraph("PARAMETER", table_header), Paragraph("MODEL LAMA (BAKAR UANG TIMSES)", table_header), Paragraph("MODEL EKOSISTEM DARABARU", table_header)],
        [Paragraph("Sifat Pengeluaran", table_cell_bold), Paragraph("Bakar uang habis pakai (OpEx)", table_cell), Paragraph("Akuisisi aset infrastruktur permanen (CapEx)", table_cell)],
        [Paragraph("Kebocoran Dana", table_cell_bold), Paragraph("Tinggi (40% - 60% disunat makelar/calo)", table_cell), Paragraph("Nol Persen (Terenkripsi voucher digital by NIK)", table_cell)],
        [Paragraph("Relasi Konstituen", table_cell_bold), Paragraph("Transaksional sesaat (uang habis, lupa)", table_cell), Paragraph("Ketergantungan harian (posyandu, beras, darurat)", table_cell)],
        [Paragraph("Kepemilikan Data", table_cell_bold), Paragraph("Nol baris data (klaim sepihak timses)", table_cell), Paragraph("Puluhan ribu database hidup (NIK, WA, GPS presisi)", table_cell)]
    ]
    t_comp = Table(comp_data, colWidths=[95, 205, 205])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_comp)
    story.append(Spacer(1, 10))
    
    # Section 2
    story.append(Paragraph("2. Cara Kerja Sistem: Menggerakkan Urat Nadi Posyandu & MBG", h1))
    story.append(Paragraph(
        "Banyak aplikasi mati karena warga malas mengunduh. DaraBaru tidak menggunakan iklan medsos berbayar, "
        "melainkan menggerakkan <b>Kader Posyandu & Relawan MBG (Makan Bergizi Gratis)</b> yang sudah ada di setiap gang:",
        body
    ))
    
    flow_steps = [
        [Paragraph("<b>Langkah 1: Hook Operasional Posyandu</b><br/>Kader posyandu kewalahan mencatat buku kohort, timbangan balita, dan surat rujukan Puskesmas secara manual. DaraBaru memotong 70% beban kerja mereka: surat pengantar rujukan terbit otomatis dalam 10 detik format PDF bertanda tangan digital.", table_cell)],
        [Paragraph("<b>Langkah 2: Kader Mengunci Ibu-Ibu & Keluarga Balita</b><br/>Untuk mendapatkan nomor antrean cepat dan jatah paket Makan Bergizi Gratis (MBG), ibu-ibu diwajibkan mengunduh aplikasi DaraBaru dipandu langsung oleh kader saat Posyandu.", table_cell)],
        [Paragraph("<b>Langkah 3: Insentif Rujukan Berjenjang (3-Tier Enumerator)</b><br/>Setiap kader yang mendata 1 keluarga kurang mampu mendapat insentif operasional Rp 1.000 (Tier RT) + Rp 500 (Tier RW) + Rp 300 (Tier Kelurahan). Insentif cair otomatis saat NIK tervalidasi.", table_cell)]
    ]
    t_flow = Table(flow_steps, colWidths=[505])
    t_flow.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#3B82F6")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#BFDBFE")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_flow)
    story.append(Spacer(1, 10))
    
    # Section 3
    story.append(Paragraph("3. Doktrin Saling Mengunci: Mengapa Semua Pihak Terjebak Terlibat?", h1))
    story.append(Paragraph(
        "Ekosistem ini dirancang dengan prinsip <b>Mutual Strategic Lock-In</b>: tidak ada satu pihak pun "
        "yang bisa mundur atau mematikan sistem tanpa merugikan dirinya sendiri:",
        body
    ))
    
    lock_data = [
        [Paragraph("AKTOR LAPANGAN", table_header), Paragraph("KEBUTUHAN TERKUNCI", table_header), Paragraph("DAMPAK KEDAULATAN SPONSOR", table_header)],
        [Paragraph("Warga / Konstituen", table_cell_bold), Paragraph("Butuh tebus sembako murah, rujukan cepat, dan tombol darurat SOS Lansia.", table_cell), Paragraph("Loyalitas mutlak; terbiasa dengan nama sponsor tiap hari.", table_cell)],
        [Paragraph("Warung Sembako RW", table_cell_bold), Paragraph("Omzet melonjak karena voucher pangan warga hanya cair di kasirnya.", table_cell), Paragraph("Berubah jadi posko pemenangan organik tanpa biaya sewa.", table_cell)],
        [Paragraph("Kader Posyandu & RT", table_cell_bold), Paragraph("Beban surat hilang dan mendapat tambahan insentif resmi.", table_cell), Paragraph("Menjadi laskar lapangan paling militan menjaga basis suara.", table_cell)],
        [Paragraph("Birokrasi Kelurahan", table_cell_bold), Paragraph("Data stunting dan ketertiban rapi untuk laporan ke Walikota.", table_cell), Paragraph("Lurah & Camat bersikap kooperatif dan bergantung pada data.", table_cell)],
        [Paragraph("Calon Dewan RI (Anda)", table_cell_bold), Paragraph("Memegang hak cipta atribusi dan direct access puluhan ribu pemilih.", table_cell), Paragraph("Kunci kedaulatan ada di tangan Anda; tidak bisa dibegal pihak lain.", table_cell)]
    ]
    t_lock = Table(lock_data, colWidths=[105, 210, 190])
    t_lock.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_lock)
    story.append(Spacer(1, 10))
    
    # Section 4: Objection Handling
    story.append(Paragraph("4. Antisipasi Keberatan Kritis (Bulletproof Objection Handling)", h1))
    
    obj_data = [
        [Paragraph("KEBERATAN POTENSIAL", table_header), Paragraph("JAWABAN & BUKTI SISTEM", table_header)],
        [Paragraph("<b>1. Masalah Hukum & Bawaslu:</b><br/><i>'Apakah ini melanggar pemilu / rawan dipidanakan?'</i>", table_cell),
         Paragraph("<b>100% Legal & Terlindungi:</b> Berjalan di bawah payung resmi Lembaga Pemberdayaan Masyarakat (LPM) dan Yayasan Sosial. Penyaluran adalah bantuan ketahanan pangan non-tunai (closed-loop). Dewan berposisi resmi sebagai mitra filantropi / CSR.", table_cell)],
        [Paragraph("<b>2. Kebocoran Anggaran:</b><br/><i>'Bagaimana jika dana disunat tim lapangan?'</i>", table_cell),
         Paragraph("<b>Nol Kebocoran Fisik:</b> Dana diubah jadi token voucher digital. Hanya cair di warung mitra jika ada NIK penerima asli yang cocok data posyandu dan ada verifikasi foto serah terima. Laporan real-time di layar Anda.", table_cell)],
        [Paragraph("<b>3. Waktu Eksekusi:</b><br/><i>'Kenapa harus bangun sekarang, pemilu masih nanti?'</i>", table_cell),
         Paragraph("<b>Mengunci Wilayah Lebih Dulu:</b> Politisi amatir baru sebar sembako 6 bulan sebelum pemilu (dicap jual beli suara). Politisi ulung mengunci urusan perut dan kesehatan warga 2 tahun sebelumnya; saat pemilu tiba, warga merasa berutang budi.", table_cell)],
        [Paragraph("<b>4. Risiko Dibegal Caleg Lain:</b><br/><i>'Bagaimana jika sistem dipakai kompetitor?'</i>", table_cell),
         Paragraph("<b>Hak Eksklusif First-Mover:</b> Atribusi sponsor dan master database dikunci dalam perjanjian kemitraan eksklusif untuk Dapil Anda. Kompetitor yang terlambat hanya jadi penonton.", table_cell)]
    ]
    t_obj = Table(obj_data, colWidths=[165, 340])
    t_obj.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#B91C1C")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_obj)
    story.append(Spacer(1, 10))
    
    # Section 5 & 6
    story.append(Paragraph("5. Nilai Tukar Investasi Politik (Political ROI)", h1))
    
    pkg_data = [
        [Paragraph("TIER INVESTASI", table_header), Paragraph("DELIVERABLES FISIK & DIGITAL", table_header), Paragraph("ASET ELEKTORAL TERKUNCI", table_header)],
        [Paragraph("<b>Tier 1: Tactical Ignition</b><br/>(Skala Proving Ground: 1 Kelurahan)", table_cell_bold),
         Paragraph("• 10 Posyandu Digital & MBG Hub<br/>• Jaringan Warung Mitra Sembako<br/>• 10 Titik LoRa Darurat Kebencanaan<br/>• 3 Video Hero Konten Media House", table_cell),
         Paragraph("<b>10.000 Konstituen Keluarga Terverifikasi</b><br/>Biaya Akuisisi: ~Rp 15.000 / KK<br/><i>(Bandingkan kampanye konvensional: Rp 150.000/suara)</i>", table_cell)],
        [Paragraph("<b>Tier 2: Dapil Fortress</b><br/>(Skala Dominasi: 1 Kecamatan Penuh)", table_cell_bold),
         Paragraph("• 50+ Posyandu Digital & MBG Hub<br/>• 100+ Warung Kelontong Mitra Resmi<br/>• Infrastruktur LoRa Mesh se-Kecamatan<br/>• 1 Unit Studio Media House Mandiri", table_cell),
         Paragraph("<b>50.000 Konstituen Keluarga Terverifikasi</b><br/><i>Membentuk benteng suara baja yang kebal dari gempuran serangan fajar caleg manapun.</i>", table_cell)]
    ]
    t_pkg = Table(pkg_data, colWidths=[125, 200, 180])
    t_pkg.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#047857")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 6),
        ('RIGHTPADDING', (0,0), (-1,-1), 6),
    ]))
    story.append(t_pkg)
    story.append(Spacer(1, 12))
    
    # Closing Punchline Box
    closing_text = (
        "<b>KATA KUNCI PENUTUP (THE CLOSING CALL):</b><br/>"
        "<i>\"Hanya ada dua jenis politisi dalam 5 tahun ke depan: Mereka yang bangkrut karena terus diperas oleh timses "
        "musiman dan makelar suara palsu, ATAU mereka yang memiliki infrastruktur teknologi dan memegang urat nadi kehidupan "
        "puluhan ribu keluarga secara harian.<br/>"
        "Sistem ini sudah siap running. Kuncinya ada di meja Anda hari ini. Jika bukan Anda yang mengambil slot kepeloporan ini, "
        "kursi ini akan diambil oleh kompetitor Anda di Dapil yang sama.\"</i>"
    )
    t_closing = Table([[Paragraph(closing_text, ParagraphStyle('CloseStyle', parent=body, fontSize=9, leading=13, textColor=colors.HexColor("#7F1D1D")))]], colWidths=[505])
    t_closing.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEE2E2")),
        ('BOX', (0,0), (-1,-1), 1.5, colors.HexColor("#DC2626")),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
        ('LEFTPADDING', (0,0), (-1,-1), 12),
        ('RIGHTPADDING', (0,0), (-1,-1), 12),
    ]))
    story.append(t_closing)
    
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"PDF successfully built: {filename}")

if __name__ == "__main__":
    out_dir = r"E:\darabaru"
    pdf_path = os.path.join(out_dir, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path)
    
    # Also copy to Sekretarus dossiers
    out_dir2 = r"E:\Sekretarus\dossiers"
    pdf_path2 = os.path.join(out_dir2, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path2)
