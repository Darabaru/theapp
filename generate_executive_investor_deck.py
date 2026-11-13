import os
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, PageBreak, KeepTogether, Image, HRFlowable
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
            self.drawString(45, 805, "STRATEGIC INVESTMENT MEMORANDUM | THE PERMANENT CONSTITUENCY ENGINE")
            self.drawRightString(550, 805, "STRICTLY CONFIDENTIAL / INVESTOR BRIEFING")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(45, 797, 550, 797)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(45, 42, 550, 42)
        
        self.setFont("Helvetica", 7.5)
        self.drawString(45, 30, "EKOSISTEM DARABARU & MEDIA HOUSE | DOKUMEN PRESENTASI CALON DEWAN RI")
        page_str = f"Halaman {self._pageNumber} dari {page_count}"
        self.drawRightString(550, 30, page_str)
        self.restoreState()

def build_pdf(filename):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=45,
        rightMargin=45,
        topMargin=50,
        bottomMargin=50
    )
    
    styles = getSampleStyleSheet()
    
    # Custom Typography Hierarchy
    title_cover = ParagraphStyle(
        'CoverTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=24,
        leading=28,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=8
    )
    
    subtitle_cover = ParagraphStyle(
        'CoverSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=16,
        textColor=colors.HexColor("#1E40AF"),
        spaceAfter=18
    )
    
    h1 = ParagraphStyle(
        'Heading1_Custom',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=13.5,
        leading=17,
        textColor=colors.HexColor("#0F172A"),
        spaceBefore=10,
        spaceAfter=6,
        keepWithNext=True
    )
    
    h2 = ParagraphStyle(
        'Heading2_Custom',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=colors.HexColor("#1E3A8A"),
        spaceBefore=8,
        spaceAfter=4,
        keepWithNext=True
    )

    body = ParagraphStyle(
        'Body_Custom',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.8,
        leading=13,
        textColor=colors.HexColor("#334155"),
        spaceAfter=7
    )
    
    body_bold = ParagraphStyle(
        'BodyBold_Custom',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.8,
        leading=13,
        textColor=colors.HexColor("#0F172A")
    )
    
    callout_text = ParagraphStyle(
        'CalloutText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.8,
        leading=13,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#1E293B")
    )
    
    table_cell_bold = ParagraphStyle(
        'TableCellBold',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8,
        leading=11,
        textColor=colors.HexColor("#0F172A")
    )
    
    table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=8.2,
        leading=11,
        textColor=colors.white
    )

    story = []
    assets_dir = r"E:\darabaru\pitch_assets"
    
    # =========================================================================
    # HALAMAN 1: COVER & EXECUTIVE THESIS
    # =========================================================================
    story.append(Spacer(1, 25))
    story.append(Paragraph("STRATEGIC INVESTMENT MEMORANDUM", title_cover))
    story.append(Paragraph("THE PERMANENT CONSTITUENCY ENGINE: TRANSFORMASI CAPITAL EXPENDITURE MENJADI ASET POLITIK TERVERIFIKASI & TERCENGKRAM ABADI", subtitle_cover))
    
    meta_box = [
        [Paragraph("<b>Sasaran Kemitraan:</b>", table_cell_bold), Paragraph("Calon Anggota DPR RI / Strategic Capital Injector", table_cell)],
        [Paragraph("<b>Entitas Ekosistem:</b>", table_cell_bold), Paragraph("Platform Hiperlokal DaraBaru, Jaringan Posyandu Hub, & Media House", table_cell)],
        [Paragraph("<b>Status Kerahasiaan:</b>", table_cell_bold), Paragraph("STRICTLY CONFIDENTIAL / EYES ONLY (Distribusi Terbatas)", table_cell)],
        [Paragraph("<b>Wilayah Sasaran:</b>", table_cell_bold), Paragraph("Kota Tangerang (1,37 Juta DPT) / Dapil Banten III", table_cell)],
        [Paragraph("<b>Tujuan Dokumen:</b>", table_cell_bold), Paragraph("Pitching Investasi Strategis, Tata Kelola Sistemik, & Mitigasi Risiko Lapangan", table_cell)]
    ]
    t_meta = Table(meta_box, colWidths=[140, 365])
    t_meta.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 1.2, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_meta)
    story.append(Spacer(1, 20))
    
    thesis_text = (
        "<b>EXECUTIVE THESIS (PREMIS INVESTASI UTAMA):</b><br/>"
        "<i>\"Setiap periode pemilu, rata-rata kandidat DPR RI membakar antara Rp 15 hingga Rp 35 Miliar. Tragedinya: "
        "lebih dari 80% dari kapital tersebut hangus untuk biaya konsumtif musiman—baliho yang lapuk dirobek angin, "
        "kaos kampanye yang berakhir menjadi lap dapur, dan uang tunai/bansos yang dipangkas oleh makelar tim sukses di jalanan. "
        "Pasca hari pencoblosan selesai, kandidat kembali ke titik nol: tidak memiliki database pemilih, kehilangan kontrol jaringan, "
        "dan konstituen melupakan seluruh kebaikan tersebut dalam hitungan minggu.<br/><br/>"
        "Dokumen ini bukan proposal meminta sumbangan politik. Ini adalah proposal <b>akuisisi infrastruktur kedaulatan warga</b>. "
        "Dengan menyuntikkan modal ke dalam ekosistem DaraBaru, Anda tidak sedang 'membakar uang promosi', melainkan "
        "<b>membeli pipa kendali yang mengunci puluhan hingga ratusan ribu keluarga secara harian</b>. "
        "Seluruh aktor—mulai dari ibu-ibu kader posyandu, warung sembako RW, aparatur kelurahan, hingga warga pemilih—saling "
        "mengunci kepentingannya di dalam satu jaring laba-laba yang menempatkan nama dan profil Anda di posisi puncak kedaulatan.\"</i>"
    )
    t_thesis = Table([[Paragraph(thesis_text, callout_text)]], colWidths=[505])
    t_thesis.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEF3C7")),
        ('BOX', (0,0), (-1,-1), 1.5, colors.HexColor("#D97706")),
        ('TOPPADDING', (0,0), (-1,-1), 12),
        ('BOTTOMPADDING', (0,0), (-1,-1), 12),
        ('LEFTPADDING', (0,0), (-1,-1), 14),
        ('RIGHTPADDING', (0,0), (-1,-1), 14),
    ]))
    story.append(t_thesis)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 2: ANATOMI MASALAH & GRAFIK KOMPARASI UNIT ECONOMICS
    # =========================================================================
    story.append(Paragraph("1. Anatomi Masalah: Krisis Efisiensi Belanja Politik DPR RI", h1))
    story.append(Paragraph(
        "Kelemahan terbesar kampanye politik modern di Indonesia adalah ketergantungan pada <b>biaya operasional hangus (OpEx)</b> "
        "yang dikelola oleh jaringan perantara (*middlemen*) yang rapuh. Tanpa infrastruktur digital yang mengikat kebutuhan harian warga, "
        "setiap siklus pemilu menjadi siklus pembakaran uang baru tanpa akumulasi nilai aset politik:",
        body
    ))
    
    problem_cards = [
        [Paragraph("<b>Kebocoran di Jalur Tengah (Brokerage Loss):</b><br/>Dana operasional lapangan yang diserahkan ke koordinator kecamatan/kelurahan mengalami pemotongan berjenjang sebesar 40% hingga 60%. Konstituen akar rumput hanya menerima sisa ampas.", table_cell),
         Paragraph("<b>Hilangnya Jejak Data (Zero Attribution):</b><br/>Bantuan beras atau uang tunai diterima warga tanpa pencatatan NIK digital. Kandidat tidak pernah tahu apakah penerima bantuan benar-benar mencoblos dirinya di TPS.", table_cell)],
        [Paragraph("<b>Pembusukan Memori Pemilih (Memory Decay):</b><br/>Warga menganggap bantuan sembako atau amplop serangan fajar sebagai 'hak sesaat'. Tanpa interaksi harian, loyalitas elektoral hilang hanya dalam 7 hari pasca pencoblosan.", table_cell),
         Paragraph("<b>Pemerasan Musiman oleh Timses:</b><br/>Menjelang hari H, tim sukses musiman melakukan pemerasan anggaran saksi dan logistik tambahan dengan ancaman boikot suara, menempatkan kandidat dalam posisi tersandera.", table_cell)]
    ]
    t_prob = Table(problem_cards, colWidths=[250, 250])
    t_prob.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_prob)
    story.append(Spacer(1, 10))
    
    # Insert Graphic 1 (Clean economics comparison)
    img_econ = os.path.join(assets_dir, "clean_chart_economics.png")
    if os.path.exists(img_econ):
        story.append(Image(img_econ, width=505, height=206))
    story.append(Spacer(1, 8))
    
    story.append(Paragraph(
        "<b>Kesimpulan Gambar 1:</b> Melalui ekosistem DaraBaru, biaya perolehan suara ditekan dari Rp 150.000 menjadi hanya "
        "<b>Rp 15.000 per keluarga</b> (efisiensi 10x lipat), kebocoran dana dihapus menjadi 0% berkat audit digital, dan konstituen "
        "tetap aktif setiap bulan karena aplikasi menjadi alat urusan kesehatan posyandu dan pangan harian mereka.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 3: SOLUSI - EKOSISTEM TRIPARTIT DARABARU
    # =========================================================================
    story.append(Paragraph("2. Solusi: Arsitektur Ekosistem Tripartit DaraBaru", h1))
    story.append(Paragraph(
        "DaraBaru bukan sekadar aplikasi Android/iOS biasa. DaraBaru adalah <b>ekosistem tripartit terpadu</b> yang "
        "menggabungkan teknologi perangkat lunak, simpul komunitas fisik, dan media produksi konten viral:",
        body
    ))
    
    tripartit_table = [
        [Paragraph("PILAR EKOSISTEM", table_header), Paragraph("FUNGSI OPERASIONAL & PERANGKAT", table_header), Paragraph("NILAI STRATEGIS BAGI DEWAN RI", table_header)],
        [
            Paragraph("<b>Pilar 1: Digital Platform<br/>(DaraBaru SuperApp)</b>", table_cell_bold),
            Paragraph("Aplikasi PWA & mobile responsif. Memuat modul pendaftaran posyandu, antrean gizi MBG, e-voucher sembako warung RW, direktori rujukan Puskesmas, dan tombol darurat SOS Lansia.", table_cell),
            Paragraph("Menjadi 'remote control' digital. Seluruh data warga (NIK, No. WA, titik GPS rumah, kondisi ekonomi) tercatat dan terkunci di dashboard Anda.", table_cell)
        ],
        [
            Paragraph("<b>Pilar 2: Physical Hub<br/>(Rumah DaraBaru RW)</b>", table_cell_bold),
            Paragraph("Simpul posko fisik di rumah warga/pos RW. Berfungsi sebagai pos ronda terpadu, pusat distribusi bantuan gizi, dan stasiun transmisi radio LoRa bertenaga surya (anti mati lampu).", table_cell),
            Paragraph("Menjadi posko pemenangan permanen berbasis komunitas yang beroperasi 24 jam tanpa memerlukan biaya sewa kantor sekretariat yang mahal.", table_cell)
        ],
        [
            Paragraph("<b>Pilar 3: Media House<br/>(Mesin Konten Viral)</b>", table_cell_bold),
            Paragraph("Unit produksi konten kreatif berformat <i>K-Variety Show</i>, liputan solutif investigasi, dan dokumenter humanis yang ditayangkan di TikTok, Instagram Reels, dan YouTube Shorts.", table_cell),
            Paragraph("Mengamplifikasi kepedulian Anda menjadi konten viral bernilai sosial tinggi, menjangkau ratusan ribu pemilih muda tanpa terkesan 'pencitraan kaku'.", table_cell)
        ]
    ]
    t_tri = Table(tripartit_table, colWidths=[120, 210, 175])
    t_tri.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_tri)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Perubahan Paradigma: Dari Biaya Hangus Menjadi Aset Abadi", h2))
    paradigm_text = (
        "Dalam terminologi keuangan korporasi, kampanye konvensional diperlakukan sebagai <b>Operational Expenditure (OpEx)</b> "
        "yang langsung terdepresiasi menjadi nol pada tanggal pemungutan suara. Sebaliknya, menyuntikkan modal ke DaraBaru adalah "
        "<b>Capital Expenditure (CapEx)</b>: Anda membangun aset perangkat lunak, jaringan mitra warung, dan ikatan loyalitas kader posyandu "
        "yang nilainya <i>semakin meningkat seiring bertambahnya waktu dan jumlah pengguna</i>. Basis data puluhan ribu keluarga ini "
        "dapat Anda kapitalisasi kapanpun—baik untuk konsolidasi partai, pemilu legislatif, hingga pilkada kota/provinsi."
    )
    story.append(Paragraph(paradigm_text, body))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 4: MESIN PERTUMBUHAN 1 - POSYANDU & MBG FLYWHEEL
    # =========================================================================
    story.append(Paragraph("3. Mesin Pertumbuhan: Menggerakkan Urat Nadi Posyandu & MBG", h1))
    story.append(Paragraph(
        "Banyak inisiatif aplikasi gagal karena warga malas mengunduh aplikasi kosong. DaraBaru memecahkan masalah ini dengan "
        "menggerakkan <b>Kader Posyandu dan Relawan MBG (Makan Bergizi Gratis)</b>—jaringan wanita paling militan yang memegang "
        "kepercayaan 100% warga di setiap gang pemukiman:",
        body
    ))
    
    # Insert Graphic 2 (Flywheel diagram)
    img_fly = os.path.join(assets_dir, "clean_chart_flywheel.png")
    if os.path.exists(img_fly):
        story.append(Image(img_fly, width=505, height=184))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Mekanisme Operasional Penguncian Lapangan:", h2))
    posyandu_details = [
        [Paragraph("<b>1. Solusi Beban Administrasi:</b><br/>Kader posyandu selama ini menghabiskan waktu berjam-jam menulis buku kohort bayi dan surat rujukan Puskesmas dengan tangan. DaraBaru memotong beban kerja hingga 70%: surat rujukan resmi berformat PDF bertanda tangan digital terbit dalam 10 detik.", table_cell)],
        [Paragraph("<b>2. Pintu Rumah Warga 100% Terbuka:</b><br/>Jika tim sukses partai mengetuk pintu, warga curiga. Tetapi jika Ibu Posyandu RT yang datang membawa timbangan balita dan program gizi, pintu rumah langsung terbuka lebar. Ibu-ibu diwajibkan mengunduh aplikasi untuk melihat jadwal gizi dan kupon sembako.", table_cell)],
        [Paragraph("<b>3. Insentif Rujukan Berjenjang (3-Tier Enumerator):</b><br/>Setiap kader yang mendata 1 keluarga kurang mampu menerima insentif operasional: <b>Rp 1.000 (Kader RT)</b> + <b>Rp 500 (Koordinator RW)</b> + <b>Rp 300 (Pokja Kelurahan)</b>. Insentif cair otomatis saat NIK tervalidasi di sistem. Dengan anggaran hanya Rp 18 Juta, 10.000 keluarga terdata sempurna tanpa manipulasi.", table_cell)]
    ]
    t_pos = Table(posyandu_details, colWidths=[505])
    t_pos.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F0FDF4")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#16A34A")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#BBF7D0")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_pos)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 5: MESIN EKONOMI 2 - JARINGAN WARUNG RW & CLOSED-LOOP VOUCHER
    # =========================================================================
    story.append(Paragraph("4. Mesin Ekonomi: Jaringan Warung RW & Closed-Loop Voucher", h1))
    story.append(Paragraph(
        "Bagaimana cara menyalurkan bantuan ketahanan pangan tanpa risiko disunat dan tanpa mematikan ekonomi lokal? "
        "DaraBaru merangkul warung-warung kelontong tetangga sebagai <b>Mitra Penyalur Resmi</b>:",
        body
    ))
    
    warung_points = [
        [Paragraph("<b>Skema Closed-Loop Digital Voucher:</b><br/>Bantuan dari sponsor disalurkan dalam bentuk voucher digital terenkripsi ke akun DaraBaru warga. Voucher tidak bisa diuangkan untuk judi online atau rokok, melainkan hanya bisa ditukarkan dengan beras, telur, minyak goreng di warung kelontong mitra RT/RW setempat.", table_cell),
         Paragraph("<b>Pencegahan Kebocoran 0%:</b><br/>Warung hanya dapat memproses voucher jika NIK warga cocok dengan data posyandu, dan sistem mewajibkan pemotretan serah terima barang secara digital. Dana sponsor baru cair ke rekening warung setelah barang fisik terbukti sampai ke tangan warga.", table_cell)],
        [Paragraph("<b>Kenaikan Omzet Warung 300%:</b><br/>Warung kelontong kecil yang sebelumnya sepi karena kalah bersaing dengan minimarket modern, kini kebanjiran omzet rutin setiap minggu. Pemilik warung mengalami peningkatan pendapatan nyata yang disubsidi oleh ekosistem.", table_cell),
         Paragraph("<b>Warung Berubah Menjadi Posko Organik:</b><br/>Karena warung berhutang omzet pada ekosistem ini, pemilik warung secara sukarela menempelkan poster sponsor, membagikan informasi positif ke pembeli, dan menjadi agen pemenangan paling militan tanpa perlu biaya sewa posko!", table_cell)]
    ]
    t_warung = Table(warung_points, colWidths=[250, 250])
    t_warung.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FFFBEB")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#FDE68A")),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_warung)
    story.append(Spacer(1, 12))
    
    story.append(Paragraph("Alur Transaksi Finansial Non-Tunai Warung Mitra:", h2))
    story.append(Paragraph(
        "Setiap transaksi tebus sembako menghasilkan <b>Jejak Audit Forensik (*Digital Audit Trail*)</b> yang dapat diakses oleh sponsor. "
        "Kandidat dapat membuka layar ponselnya dan melihat grafik: <i>'Hari ini, 450 kantong beras telah diterima oleh 450 KK di RW 03, "
        "RW 05, dan RW 08 melalui 12 warung mitra, dengan 100% foto serah terima valid'</i>. Tidak ada lagi laporan fiktif di atas kertas kuitansi pasar.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 6: MESIN PERSEPSI 3 - DARABARU MEDIA HOUSE
    # =========================================================================
    story.append(Paragraph("5. Mesin Persepsi: DaraBaru Media House (Viral Multiplier)", h1))
    story.append(Paragraph(
        "Menyalurkan bantuan sosial di lapangan tanpa media yang tepat hanyalah kerja bakti yang tidak bernilai elektoral. "
        "Di sisi lain, video pencitraan politik bergaya kuno (caleg membagikan amplop diiringi musik sedih) justru memicu rasa jijik (*cringe*) "
        "di kalangan pemilih muda Generasi Z dan Milenial. <b>DaraBaru Media House</b> memecahkan kebuntuan ini:",
        body
    ))
    
    media_table = [
        [Paragraph("FORMAT KONTEN", table_header), Paragraph("KONSEP PRODUKSI & NARRATIVE ARC", table_header), Paragraph("DAMPAK PSIKOLOGIS ELEKTORAL", table_header)],
        [
            Paragraph("<b>K-Variety Show<br/>Hiperlokal</b>", table_cell_bold),
            Paragraph("Acara ragam menghibur ala Korea: kompetisi masak antar-ibu posyandu, tantangan UMKM gang sempit, atau bedah warung seru yang dipandu oleh influencer komedi lokal Tangerang.", table_cell),
            Paragraph("Ditonton ratusan ribu pemirsa secara organik di TikTok & IG Reels. Membangun simpati tanpa memaksakan pesan politik formal.", table_cell)
        ],
        [
            Paragraph("<b>Dokumenter Solutif<br/>(Civic Hero Journey)</b>", table_cell_bold),
            Paragraph("Liputan bergaya investigasi solutif: mengangkat problem riil warga (stunting, banjir gang, lansia terlantar) dan bagaimana masalah tersebut diselesaikan secara gotong royong berkat sistem modern.", table_cell),
            Paragraph("Menempatkan sponsor sebagai <i>'The Enabler'</i> (tokoh negarawan berkelas yang menyediakan solusi teknologi nyata, bukan sekadar caleg pencari suara).", table_cell)
        ],
        [
            Paragraph("<b>Micro-Targeted<br/>WhatsApp Clips</b>", table_cell_bold),
            Paragraph("Potongan video 30 detik berformat vertikal yang didesain khusus agar mudah di-forward di grup WhatsApp pengajian ibu-ibu, grup arisan RW, dan pos ronda.", table_cell),
            Paragraph("Menyusup langsung ke ruang privat keluarga tanpa terkena biaya iklan ads yang mahal.", table_cell)
        ]
    ]
    t_med = Table(media_table, colWidths=[115, 225, 165])
    t_med.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#7C3AED")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_med)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Atribusi Branding Elegan (Subtle Political Placement):", h2))
    story.append(Paragraph(
        "Di setiap episode dan materi visual, sponsor tidak ditampilkan berpidato kaku memakai jas partai. "
        "Sponsor ditampilkan secara humanis: ikut mencicipi masakan ibu posyandu, mendengarkan keluh kesah pedagang warung, "
        "atau namanya disematkan secara anggun: <i>'Program Pemberdayaan Didukung Penuh oleh Kemitraan Strategis [Nama Dewan RI]'</i>. "
        "Penelitian psikologi politik membuktikan bahwa pendekatan humanis menghasilkan konversi suara 400% lebih tinggi dibanding spanduk jalanan.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 7: DOKTRIN KUNCI - THE MUTUAL STRATEGIC LOCK-IN
    # =========================================================================
    story.append(Paragraph("6. Doktrin Saling Mengunci: Mengapa Semua Pihak Terjebak Terlibat?", h1))
    story.append(Paragraph(
        "Pertanyaan paling mendasar seorang investor: <i>'Mengapa program ini mau tidak mau harus jalan dan tidak bisa dihentikan?'</i><br/>"
        "Jawabannya: <b>Kita merancang arsitektur permainan di mana seluruh aktor lapangan saling menyandera kepentingannya (Mutual Strategic Lock-In)</b>:",
        body
    ))
    
    # Insert Graphic 3 (Lockin diagram)
    img_lock = os.path.join(assets_dir, "clean_chart_lockin.png")
    if os.path.exists(img_lock):
        story.append(Image(img_lock, width=505, height=230))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Anatomi Penguncian 4 Penjuru Mata Angin:", h2))
    story.append(Paragraph(
        "• <b>Warga Terkunci:</b> Warga butuh tebus beras murah di warung RW, butuh antrean posyandu balita tanpa antre berjam-jam, dan butuh proteksi tombol darurat SOS Lansia di HP orang tua mereka.<br/>"
        "• <b>Warung Kelontong Terkunci:</b> Omzet warung melonjak 300% karena voucher hanya cair di kasir mereka. Jika warung berkhianat, jatah penukaran voucher dipindahkan ke warung sebelah.<br/>"
        "• <b>Kader Posyandu Terkunci:</b> Beban administrasi manual hilang dan mendapat insentif resmi rujukan Rp 1.000/KK. Kader posyandu adalah pihak pertama yang akan membela sistem ini jika ada yang mencoba mengganggunya.<br/>"
        "• <b>Birokrasi Kelurahan Terkunci:</b> Lurah dan Puskesmas membutuhkan data stunting dan ketertiban yang valid untuk laporan ke Walikota. DaraBaru menyajikan dashboard paling rapi yang membuat kinerja lurah dipuji pimpinan.<br/>"
        "• <b>Dewan RI (Sponsor) Berada di Pucuk:</b> Seluruh sistem berputar di bawah hak cipta dan atribusi Anda. Anda memegang kunci database tanpa bisa dipotong oleh perantara politik manapun.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 8: BENTENG PERTAHANAN RISIKO - 4 PERISAI ANTI-KEBERATAN
    # =========================================================================
    story.append(Paragraph("7. Manajemen Risiko: 4 Perisai Proteksi Investasi", h1))
    story.append(Paragraph(
        "Seorang politisi level DPR RI wajib memiliki perhitungan risiko yang matang. Berikut adalah pembuktian bagaimana "
        "ekosistem ini mengantisipasi 4 potensi risiko dan keberatan paling kritis di lapangan:",
        body
    ))
    
    # Insert Graphic 4 (Shields diagram)
    img_shields = os.path.join(assets_dir, "clean_chart_shields.png")
    if os.path.exists(img_shields):
        story.append(Image(img_shields, width=505, height=166))
    story.append(Spacer(1, 10))
    
    risk_matrix = [
        [Paragraph("POTENSI RISIKO", table_header), Paragraph("ANALISIS REGULASI & PROTEKSI SISTEM", table_header)],
        [
            Paragraph("<b>1. Pelanggaran Pemilu / Bawaslu<br/>(Risk of Money Politics)</b>", table_cell_bold),
            Paragraph("<b>100% AMAN & MEMENUHI SYARAT HUKUM:</b> Program tidak membagikan uang tunai di masa kampanye. Penyaluran adalah program bantuan ketahanan pangan non-tunai tertutup (*closed-loop voucher*) dan digitalisasi posyandu di bawah payung resmi Lembaga Pemberdayaan Masyarakat (LPM) dan Yayasan Sosial. Posisi sponsor sah secara hukum sebagai mitra filantropi / CSR.", table_cell)
        ],
        [
            Paragraph("<b>2. Kebocoran Dana Finansial<br/>(Embezzlement by Field Teams)</b>", table_cell_bold),
            Paragraph("<b>NOL PERSEN KEBOCORAN FISIK:</b> Tidak ada penyerahan uang gelondongan ke tim lapangan. Dana dikonversi menjadi voucher terenkripsi yang hanya cair di warung mitra jika ada NIK penerima asli yang cocok data posyandu dan ada bukti foto serah terima fisik secara digital. Laporan audit tampil *real-time* di HP sponsor.", table_cell)
        ],
        [
            Paragraph("<b>3. Argumen Waktu Pelaksanaan<br/>(Why Start 2-3 Years Early?)</b>", table_cell_bold),
            Paragraph("<b>MEREBUT TANAH SEBELUM PERANG:</b> Politisi amatir baru menyebar sembako 6 bulan sebelum pencoblosan dan dicap 'membeli suara'. Politisi negarawan mengunci urusan perut dan kesehatan anak-anak mereka 2 tahun sebelumnya. Saat masa kampanye tiba, Anda tidak perlu kampanye agresif; konstituen sudah merasa berutang budi secara psikologis.", table_cell)
        ],
        [
            Paragraph("<b>4. Risiko Dibegal Caleg Lain<br/>(First-Mover Exclusivity)</b>", table_cell_bold),
            Paragraph("<b>HAK EKSKLUSIF DAPIL:</b> Perjanjian kemitraan mengunci hak atribusi sponsor untuk wilayah Dapil yang disepakati. Portofolio data warga dan kartu keanggotaan digital terikat secara eksklusif dengan nama sponsor. Caleg lain yang datang terlambat hanya akan menjadi penonton sekunder.", table_cell)
        ]
    ]
    t_risk = Table(risk_matrix, colWidths=[150, 355])
    t_risk.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_risk)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 9: MODEL FINANSIAL & UNIT ECONOMICS
    # =========================================================================
    story.append(Paragraph("8. Model Finansial & Opsi Paket Injeksi Modal", h1))
    story.append(Paragraph(
        "Struktur pembiayaan dirancang secara transparan berbasis pembagian unit ekonomis per keluarga. "
        "Investor dapat memilih skala injeksi modal sesuai dengan target konsolidasi teritorial:",
        body
    ))
    
    tiers_table = [
        [Paragraph("KOMPONEN INVESTASI", table_header), Paragraph("TIER 1: TACTICAL IGNITION<br/>(Skala Pilot: 1 Kelurahan / 10 RW)", table_header), Paragraph("TIER 2: DAPIL FORTRESS<br/>(Skala Dominasi: 1 Kecamatan / 100+ RW)", table_header)],
        [
            Paragraph("<b>Jangkauan Konstituen</b>", table_cell_bold),
            Paragraph("<b>10.000 Jiwa Terverifikasi</b><br/>(~3.000 Kepala Keluarga / Rumah Tangga)", table_cell),
            Paragraph("<b>50.000 - 80.000 Jiwa Terverifikasi</b><br/>(~15.000 - 25.000 Kepala Keluarga)", table_cell)
        ],
        [
            Paragraph("<b>Infrastruktur Posyandu</b>", table_cell_bold),
            Paragraph("10 Posyandu Digital & Kader MBG Terlatih", table_cell),
            Paragraph("50+ Jaringan Posyandu Terintegrasi se-Kecamatan", table_cell)
        ],
        [
            Paragraph("<b>Jaringan Warung Mitra</b>", table_cell_bold),
            Paragraph("10 - 15 Warung Sembako Kelontong RW", table_cell),
            Paragraph("80 - 100 Warung Kelontong Mitra Resmi", table_cell)
        ],
        [
            Paragraph("<b>Ketahanan Darurat LoRa</b>", table_cell_bold),
            Paragraph("10 Titik Gateway Bertenaga Surya Anti Mati Lampu", table_cell),
            Paragraph("Jaringan Mesh Lengkap Menembus Seluruh Gang", table_cell)
        ],
        [
            Paragraph("<b>Produksi Media House</b>", table_cell_bold),
            Paragraph("3 Video Hero (TikTok/Reels) + Liputan Khusus", table_cell),
            Paragraph("1 Serial K-Variety Penuh (12 Episode) + Media Studio", table_cell)
        ],
        [
            Paragraph("<b>Estimasi Biaya Akuisisi</b>", table_cell_bold),
            Paragraph("<b>~Rp 15.000 per Kepala Keluarga</b>", table_cell_bold),
            Paragraph("<b>~Rp 12.000 per Kepala Keluarga (Economies of Scale)</b>", table_cell_bold)
        ]
    ]
    t_tiers = Table(tiers_table, colWidths=[135, 185, 185])
    t_tiers.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#047857")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_tiers)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Jadwal Implementasi & Roadmap Milestone (90 Hari Pertama):", h2))
    timeline_items = [
        [Paragraph("<b>Bulan 1 (Setup & Legalitas):</b><br/>Finalisasi perjanjian kemitraan eksklusif sponsor, onboarding 10 posyandu pilot, pelatihan aplikasi kader, dan penandatanganan kerja sama warung kelontong mitra RW.", table_cell)],
        [Paragraph("<b>Bulan 2 (Deployment & Peluncuran):</b><br/>Peluncuran perdana voucher sembako digital, pemasangan 10 gateway LoRa darurat bertenaga surya, dan rilis episode 1 video Media House di media sosial.", table_cell)],
        [Paragraph("<b>Bulan 3 (Evaluasi & Ekspansi):</b><br/>Penyerahan laporan audit data 10.000 konstituen pertama ke sponsor (dashboard NIK & WA aktif), evaluasi kepuasan warga, dan persiapan ekspansi ke kelurahan berikutnya.", table_cell)]
    ]
    t_time = Table(timeline_items, colWidths=[505])
    t_time.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#3B82F6")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#BFDBFE")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_time)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 10: THE ASYMMETRIC BET & THE CLOSING CALL
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("9. The Asymmetric Bet: The Closing Investment Call", h1))
    story.append(Spacer(1, 10))
    
    closing_card = (
        "<b>KATA KUNCI PENUTUP (THE FINAL VERDICT):</b><br/><br/>"
        "<i>\"Bapak/Ibu, dalam lanskap politik 5 tahun ke depan, hanya akan ada dua kategori politisi:<br/><br/>"
        "<b>1. Kategori Pertama:</b> Mereka yang bangkrut dan terlempar dari parlemen karena terus diperas oleh tim sukses "
        "musiman dan makelar suara bayaran, membakar puluhan miliar tanpa jejak kepemilikan data.<br/><br/>"
        "<b>2. Kategori Kedua:</b> Mereka yang memiliki <b>infrastruktur kedaulatan teknologi sendiri</b>, memegang urat nadi "
        "kesehatan anak, urusan sembako, dan rasa aman puluhan ribu keluarga secara harian.<br/><br/>"
        "Sistem DaraBaru sudah selesai dibangun dan siap running. Jaringan kader posyandu, warung sembako, dan pemuda "
        "sudah berada di posisi masing-masing menunggu komando.<br/><br/>"
        "<b>Kuncinya ada di meja Bapak/Ibu hari ini.</b> Jika bukan Bapak/Ibu yang mengambil slot kepeloporan ini, "
        "minggu depan kursi kemitraan eksklusif ini akan diambil oleh kompetitor Anda di Dapil yang sama. "
        "Pilihan untuk mengunci kemenangan ada di tangan Anda.\"</i>"
    )
    t_close = Table([[Paragraph(closing_card, ParagraphStyle('BigClose', parent=body, fontSize=9.5, leading=14.5, textColor=colors.HexColor("#7F1D1D")))]], colWidths=[505])
    t_close.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#FEE2E2")),
        ('BOX', (0,0), (-1,-1), 2, colors.HexColor("#DC2626")),
        ('TOPPADDING', (0,0), (-1,-1), 14),
        ('BOTTOMPADDING', (0,0), (-1,-1), 14),
        ('LEFTPADDING', (0,0), (-1,-1), 16),
        ('RIGHTPADDING', (0,0), (-1,-1), 16),
    ]))
    story.append(t_close)
    story.append(Spacer(1, 35))
    
    # Signature / Term-Sheet Block
    sig_data = [
        [Paragraph("<b>DISIAPKAN & DIAJUKAN OLEH:</b>", table_cell_bold), Paragraph("<b>DISETUJUI SEBAGAI MITRA EKSKLUSIF:</b>", table_cell_bold)],
        [Paragraph("<br/><br/><br/>_____________________________________<br/><b>TIM PENGEMBANG EKOSISTEM DARABARU</b><br/>Lembaga Pemberdayaan Masyarakat (LPM)", table_cell),
         Paragraph("<br/><br/><br/>_____________________________________<br/><b>CALON ANGGOTA DPR RI / SPONSOR STRATEGIS</b><br/>Mitra Kedaulatan & Filantropi Dapil", table_cell)]
    ]
    t_sig = Table(sig_data, colWidths=[250, 255])
    t_sig.setStyle(TableStyle([
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(t_sig)
    
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Executive 10-Page Master PDF built: {filename}")

if __name__ == "__main__":
    out_dir = r"E:\darabaru"
    pdf_path = os.path.join(out_dir, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path)
    
    out_dir2 = r"E:\Sekretarus\dossiers"
    pdf_path2 = os.path.join(out_dir2, "PROPOSAL_INVESTASI_PITCH_DEWAN_RI.pdf")
    build_pdf(pdf_path2)
