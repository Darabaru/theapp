import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, Image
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
        self.setFont("Helvetica-Bold", 7.5)
        self.setFillColor(colors.HexColor("#64748B"))
        
        # Header (pages > 1)
        if self._pageNumber > 1:
            self.drawString(40, 808, "EXECUTIVE PITCH MEMORANDUM: THE PERMANENT CONSTITUENCY ENGINE")
            self.drawRightString(555, 808, "STRICTLY CONFIDENTIAL / INVESTOR BRIEFING")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(40, 800, 555, 800)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(40, 42, 555, 42)
        
        self.setFont("Helvetica", 7.5)
        self.drawString(40, 30, "DARABARU ECOSYSTEM & HYPERLOCAL RESILIENCE NETWORK")
        page_str = f"Halaman {self._pageNumber} dari {page_count}"
        self.drawRightString(555, 30, page_str)
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=50,
        bottomMargin=50
    )
    
    styles = getSampleStyleSheet()
    
    # Custom Typography
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        leading=24,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=4
    )
    
    sub_title = ParagraphStyle(
        'DocSubTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#1D4ED8"),
        spaceAfter=12
    )
    
    h1 = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=12.5,
        leading=16,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=12,
        spaceAfter=6,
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
    
    callout_text = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=12.5,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=7.5,
        leading=10.5,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=7.5,
        leading=10.5,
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
    assets_dir = r"E:\darabaru\pitch_assets"
    
    # =========================================================================
    # PAGE 1: EXECUTIVE HOOK & COMPARISON CHART
    # =========================================================================
    story.append(Paragraph("MEMORANDUM INVESTASI STRATEGIS", title_style))
    story.append(Paragraph("THE PERMANENT CONSTITUENCY ENGINE: MENGUBAH CAPITAL EXPENDITURE MENJADI ASSET POLITIK ABADI", sub_title))
    
    # Meta Info Card
    meta_data = [
        [Paragraph("<b>Sasaran Investor:</b> Calon Anggota DPR RI / Strategic Capital Injector", table_cell),
         Paragraph("<b>Klasifikasi:</b> STRICTLY CONFIDENTIAL / EYES ONLY", table_cell)],
        [Paragraph("<b>Format Dokumen:</b> Visual Investor Pitch & Risk-Mitigation Briefing", table_cell),
         Paragraph("<b>Entitas Ekosistem:</b> DaraBaru Hiperlokal, Posyandu Hub, Media House", table_cell)]
    ]
    t_meta = Table(meta_data, colWidths=[255, 260])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 8))
    
    # Executive Hook Box
    hook_text = (
        "<b>The Reality Check:</b> Setiap periode pemilu, seorang kandidat DPR RI membakar rata-rata "
        "<b>Rp 15 hingga Rp 35 Miliar</b>. Tragedinya: 80% dari dana tersebut habis untuk baliho yang sobek, kaos yang jadi lap dapur, "
        "dan bansos yang disunat calo timses di jalanan. Pasca hari H, kandidat kembali ke titik nol tanpa kepemilikan database.<br/>"
        "<b>The Asymmetric Opportunity:</b> Dokumen ini bukan proposal meminta sumbangan. Ini adalah proposal akuisisi "
        "<b>infrastruktur kedaulatan warga</b> yang mengunci puluhan ribu keluarga secara harian berbasis jaringan Posyandu & teknologi mikro."
    )
    t_hook = Table([[Paragraph(hook_text, callout_text)]], colWidths=[515])
    t_hook.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF3C7")),
        ('BOX', (0,0), (-1,-1), 1.2, colors.HexColor("#D97706")),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_hook)
    story.append(Spacer(1, 8))
    
    # Visual 1: Comparison Graphic
    img_comp_path = os.path.join(assets_dir, "graphic1_comparison.png")
    if os.path.exists(img_comp_path):
        story.append(Image(img_comp_path, width=515, height=216))
    story.append(Spacer(1, 6))
    
    story.append(Paragraph(
        "<b>Kesimpulan Gambar 1:</b> Di model lama, setiap rupiah hangus sebagai biaya konsumtif (OpEx). "
        "Di ekosistem DaraBaru, suntikan modal Anda terkonversi menjadi <b>infrastruktur aset terenkripsi (CapEx)</b> "
        "yang menekan biaya perolehan konstituen hingga 10x lipat lebih efisien dan 100% bebas dari kebocoran timses liar.",
        body
    ))
    
    # End of Page 1
    story.append(PageBreak())

    # =========================================================================
    # PAGE 2: THE GROWTH FLYWHEEL & MUTUAL LOCK-IN
    # =========================================================================
    story.append(Paragraph("1. Mesin Pertumbuhan Organik: Dari Posyandu & MBG Menjadi Suara Terkunci", h1))
    story.append(Paragraph(
        "Mengapa warga mau mengunduh aplikasi DaraBaru dan menggunakannya setiap hari? "
        "Karena kita tidak membakar uang untuk iklan digital yang diabaikan warga, melainkan memotong jalur lewat "
        "<b>Kader Posyandu & Relawan MBG (Makan Bergizi Gratis)</b> yang sudah menguasai setiap gang pemukiman:",
        body
    ))
    
    # Visual 2: Growth Flywheel Graphic
    img_flywheel_path = os.path.join(assets_dir, "graphic2_flywheel.png")
    if os.path.exists(img_flywheel_path):
        story.append(Image(img_flywheel_path, width=515, height=210))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("2. Doktrin Saling Mengunci: Mengapa Semua Pihak Terjebak Terlibat?", h1))
    story.append(Paragraph(
        "Sistem ini dirancang dengan prinsip <b>Mutual Strategic Lock-In</b>: seluruh aktor lapangan saling menyandera "
        "kebutuhannya, sehingga sistem ini <b>mau tidak mau harus terus berjalan</b> dan menempatkan Sponsor (Dewan RI) "
        "di posisi puncak kedaulatan data:",
        body
    ))
    
    # Visual 3: Lock-in Network Graphic
    img_lockin_path = os.path.join(assets_dir, "graphic3_lockin.png")
    if os.path.exists(img_lockin_path):
        story.append(Image(img_lockin_path, width=515, height=265))
    
    # End of Page 2
    story.append(PageBreak())

    # =========================================================================
    # PAGE 3: 4 BULLETPROOF SHIELDS, ROI TIERS & CLOSING CALL
    # =========================================================================
    story.append(Paragraph("3. Mengantisipasi Keberatan Kritis: 4 Perisai Proteksi Investasi", h1))
    story.append(Paragraph(
        "Sebagai politisi nasional yang berhitung cermat, Anda pasti menguji tingkat keamanan program. "
        "Berikut adalah 4 perisai sistem yang melindungi posisi hukum, finansial, dan politis Anda:",
        body
    ))
    
    # Visual 4: Shields Graphic
    img_shields_path = os.path.join(assets_dir, "graphic4_shields.png")
    if os.path.exists(img_shields_path):
        story.append(Image(img_shields_path, width=515, height=186))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph("4. Opsi Paket Investasi & Nilai Tukar Aset Politik (Political ROI)", h1))
    
    pkg_data = [
        [Paragraph("TIER INVESTASI", table_header), Paragraph("DELIVERABLES FISIK & DIGITAL", table_header), Paragraph("ASET ELEKTORAL TERKUNCI", table_header)],
        [Paragraph("<b>Tier 1: Tactical Ignition</b><br/>(Skala Pilot: 1 Kelurahan)", table_cell_bold),
         Paragraph("• 10 Posyandu Digital & MBG Hub<br/>• Jaringan Warung Mitra Sembako<br/>• 10 Titik LoRa Darurat Kebencanaan<br/>• 3 Video Hero Konten Media House", table_cell),
         Paragraph("<b>10.000 Konstituen Keluarga Terverifikasi</b><br/>Biaya Akuisisi: ~Rp 15.000 / KK<br/><i>(10x Lebih murah dari biaya serangan fajar konvensional)</i>", table_cell)],
        [Paragraph("<b>Tier 2: Dapil Fortress</b><br/>(Skala Dominasi: 1 Kecamatan Penuh)", table_cell_bold),
         Paragraph("• 50+ Posyandu Digital & MBG Hub<br/>• 100+ Warung Kelontong Mitra Resmi<br/>• Infrastruktur LoRa Mesh se-Kecamatan<br/>• 1 Unit Studio Media House Mandiri", table_cell),
         Paragraph("<b>50.000 Konstituen Keluarga Terverifikasi</b><br/><i>Membentuk benteng suara baja yang kebal dari gempuran serangan fajar caleg manapun.</i>", table_cell)]
    ]
    t_pkg = Table(pkg_data, colWidths=[130, 205, 180])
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
    story.append(Spacer(1, 10))
    
    # The Closing Callout Card
    closing_text = (
        "<b>KATA KUNCI PENUTUP (THE ASYMMETRIC CLOSING CALL):</b><br/>"
        "<i>\"Hanya ada dua jenis politisi dalam 5 tahun ke depan:  "
        "<b>(1) Mereka yang bangkrut</b> karena terus diperas oleh tim sukses musiman dan makelar suara palsu, atau  "
        "<b>(2) Mereka yang memiliki infrastruktur teknologi</b> dan memegang urat nadi kehidupan puluhan ribu keluarga secara harian.<br/>"
        "Sistem ini sudah siap running. Kuncinya ada di meja Bapak/Ibu hari ini. Jika bukan Bapak/Ibu yang mengambil slot kepeloporan ini, "
        "minggu depan kursi kemitraan eksklusif ini akan diambil oleh kompetitor Anda di Dapil yang sama.\"</i>"
    )
    t_closing = Table([[Paragraph(closing_text, ParagraphStyle('CloseStyle', parent=body, fontSize=8.5, leading=12.5, textColor=colors.HexColor("#7F1D1D")))]], colWidths=[515])
    t_closing.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEE2E2")),
        ('BOX', (0,0), (-1,-1), 1.5, colors.HexColor("#DC2626")),
        ('TOPPADDING', (0,0), (-1,-1), 7),
        ('BOTTOMPADDING', (0,0), (-1,-1), 7),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_closing)
    
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Visual PDF successfully built: {filename}")

if __name__ == "__main__":
    out_dir = r"E:\darabaru"
    pdf_path = os.path.join(out_dir, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path)
    
    out_dir2 = r"E:\Sekretarus\dossiers"
    pdf_path2 = os.path.join(out_dir2, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path2)
