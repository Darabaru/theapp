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
            self.drawString(45, 805, "STRATEGIC INVESTMENT MEMORANDUM | DARABARU HYPERLOCAL OPERATING SYSTEM")
            self.drawRightString(550, 805, "CONFIDENTIAL / INVESTOR BRIEFING")
            self.setStrokeColor(colors.HexColor("#CBD5E1"))
            self.setLineWidth(0.6)
            self.line(45, 797, 550, 797)
            
        # Footer
        self.setStrokeColor(colors.HexColor("#CBD5E1"))
        self.setLineWidth(0.6)
        self.line(45, 42, 550, 42)
        
        self.setFont("Helvetica", 7.5)
        self.drawString(45, 30, "DARABARU APPS & MEDIA HOUSE | PROPOSAL INJEKSI MODAL CALON DEWAN RI")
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
    
    title_cover = ParagraphStyle(
        'CoverTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=23,
        leading=27,
        textColor=colors.HexColor("#0F172A"),
        spaceAfter=8
    )
    
    subtitle_cover = ParagraphStyle(
        'CoverSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=16,
        textColor=colors.HexColor("#1D4ED8"),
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
    # HALAMAN 1: COVER & EXECUTIVE PITCH THESIS
    # =========================================================================
    story.append(Spacer(1, 20))
    story.append(Paragraph("STRATEGIC INVESTMENT MEMORANDUM", title_cover))
    story.append(Paragraph("DARABARU HYPERLOCAL OPERATING SYSTEM: PLATFORM SATU PINTU PENGUNCI PULUHAN RIBU KONSTITUEN TINGKAT AKAR RUMPUT", subtitle_cover))
    
    meta_box = [
        [Paragraph("<b>Target Investor:</b>", table_cell_bold), Paragraph("Calon Anggota DPR RI / Strategic Capital Injector", table_cell)],
        [Paragraph("<b>Produk Inti:</b>", table_cell_bold), Paragraph("SuperApp Komunitas DaraBaru, Closed-Loop Voucher Engine, & Media House", table_cell)],
        [Paragraph("<b>Model Bisnis & Dampak:</b>", table_cell_bold), Paragraph("Layanan Warga, Penebusan Warung RW, & Kepemilikan Database Pemilih Valid", table_cell)],
        [Paragraph("<b>Status Dokumen:</b>", table_cell_bold), Paragraph("STRICTLY CONFIDENTIAL / PROPRIETARY INVESTMENT DECK", table_cell)]
    ]
    t_meta = Table(meta_box, colWidths=[130, 375])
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
    story.append(Spacer(1, 18))
    
    thesis_text = (
        "<b>EXECUTIVE THESIS (PITCH INVESTOR):</b><br/>"
        "<i>\"Kelemahan terbesar kampanye politik konvensional adalah <b>bakar uang tanpa aset yang tertinggal</b>. "
        "Miliaran rupiah habis untuk baliho di pinggir jalan dan uang tunai yang disunat makelar timses. "
        "Setelah pemilu selesai, kandidat kembali ke titik nol tanpa memegang database konstituen.<br/><br/>"
        "<b>Aplikasi DaraBaru hadir sebagai solusi fundamental:</b> Ini adalah SuperApp Hiperlokal yang bertindak sebagai "
        "<b>'Satu Pintu Layanan Warga'</b> di tingkat kelurahan. Seluruh urusan hidup warga—mulai dari tebus sembako murah, "
        "surat pengantar RT/RW, antrean layanan sosial, hingga tombol darurat keamanan—<b>WAJIB MELALUI APLIKASI INI</b>.<br/><br/>"
        "Dengan menyuntikkan modal (*capital injection*) ke dalam ekosistem ini, Anda bukan sedang menyumbang, melainkan "
        "<b>mengakuisisi pipa kendali digital yang mengunci puluhan ribu keluarga secara harian</b>. Seluruh warga, warung kelontong, "
        "dan pengurus lingkungan terikat dalam satu sistem tertutup yang menempatkan profil Anda di posisi puncak kedaulatan.\"</i>"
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
    # HALAMAN 2: DESKRIPSI APLIKASI & ARSITEKTUR PRODUK
    # =========================================================================
    story.append(Paragraph("1. Deskripsi Produk: Apa Sebenarnya Aplikasi DaraBaru?", h1))
    story.append(Paragraph(
        "Aplikasi DaraBaru adalah <b>Sistem Operasi Komunitas Tingkat Kelurahan (Hyperlocal Operating System)</b>. "
        "Aplikasi ini bukan sekadar media informasi pasif, melainkan platform transaksional dan layanan administratif "
        "yang menghubungkan seluruh pemangku kepentingan di lingkungan pemukiman ke dalam satu basis data terpadu:",
        body
    ))
    
    app_desc_table = [
        [Paragraph("KOMPONEN PRODUK", table_header), Paragraph("DESKRIPSI & FUNGSI APLIKASI", table_header), Paragraph("DAMPAK KONTROL SISTEM", table_header)],
        [
            Paragraph("<b>Closed-Loop E-Voucher Engine</b>", table_cell_bold),
            Paragraph("Modul distribusi kupon & voucher digital untuk program bantuan sembako atau subsidi pangan. Terkunci by NIK dan hanya bisa dicairkan di warung kelontong mitra setempat.", table_cell),
            Paragraph("Menjamin 0% kebocoran dana bantuan. Setiap rupiah terkonversi menjadi barang nyata yang diterima pemilih.", table_cell)
        ],
        [
            Paragraph("<b>Service Request Ticketing Engine</b>", table_cell_bold),
            Paragraph("Sistem pengajuan kebutuhan warga (surat keterangan, bantuan lingkungan, rujukan berobat, renovasi drainase) berbasis nomor tiket acak dengan alur status transparan.", table_cell),
            Paragraph("Menghapus pungli dan calo birokrasi. Warga terbiasa mengurus segala kebutuhan hidup lewat aplikasi.", table_cell)
        ],
        [
            Paragraph("<b>Local Merchant POS Terminal</b>", table_cell_bold),
            Paragraph("Antarmuka khusus pemilik warung sembako RW untuk memindai QR voucher warga, mencatat foto serah terima barang, dan menerima pembayaran digital otomatis.", table_cell),
            Paragraph("Mengikat loyalitas pedagang lokal. Warung kelontong bertransformasi menjadi posko pelayanan resmi.", table_cell)
        ],
        [
            Paragraph("<b>Civic Lifeline & Emergency SOS</b>", table_cell_bold),
            Paragraph("Tombol darurat 1-klik untuk lansia dan warga rentan yang langsung menghubungkan GPS & NIK ke WhatsApp RT/RW, kepolisian sektor, dan ambulans kota.", table_cell),
            Paragraph("Menciptakan ketergantungan rasa aman harian di ponsel keluarga pemilih.", table_cell)
        ]
    ]
    t_app = Table(app_desc_table, colWidths=[120, 215, 170])
    t_app.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_app)
    story.append(Spacer(1, 12))
    
    story.append(Paragraph("Mengapa Menggunakan Model Multi-Tenant?", h2))
    story.append(Paragraph(
        "Aplikasi DaraBaru dibangun dengan arsitektur <b>Multi-Tenant</b>. Artinya, ruang operasional lembaga masyarakat (LPM) "
        "dan ruang kerja sponsor politik dipisahkan secara teknologi. Sponsor memiliki <i>dashboard khusus</i> untuk memantau "
        "aliran dana program, penetrasi konstituen, dan metrik elektoral, sementara warga melihat antarmuka layanan publik yang bersih, "
        "tepercaya, dan bebas dari stigma kampanye partai yang kaku.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 3: PETA EKOSISTEM - SIAPA SAJA YANG TERHUBUNG & MENJADI KONSUMEN
    # =========================================================================
    story.append(Paragraph("2. Peta Ekosistem: Siapa Saja yang Terhubung & Menjadi Konsumen?", h1))
    story.append(Paragraph(
        "Aplikasi DaraBaru berfungsi sebagai <b>jembatan multi-sisi (multi-sided platform)</b> yang mempertemukan 4 aktor utama. "
        "Setiap aktor memiliki insentif ekonomi dan kebutuhan hidup yang saling mengunci:",
        body
    ))
    
    # Graphic 1: Ecosystem Map
    img_eco = os.path.join(assets_dir, "v2_ecosystem_map.png")
    if os.path.exists(img_eco):
        story.append(Image(img_eco, width=505, height=230))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Peran & Klasifikasi Konsumen di Dalam Ekosistem:", h2))
    eco_roles = [
        [Paragraph("<b>1. Warga & Keluarga (Konsumen Pengguna Layanan):</b><br/>Konsumen utama yang membutuhkan akses sembako murah, kemudahan administrasi RT/RW tanpa antre, dan proteksi darurat SOS. Mereka mengunduh aplikasi karena aplikasi ini memberikan solusi ekonomi nyata setiap minggu.", table_cell)],
        [Paragraph("<b>2. Warung Sembako RW (Konsumen Merchant & Penukaran):</b><br/>Pedagang lokal yang menjadi mitra titik pencairan voucher digital. Mereka menjadi konsumen sistem karena sistem mengalirkan ratusan pembeli baru ke warungnya, menaikkan omzet hingga 300%.", table_cell)],
        [Paragraph("<b>3. Pengurus Lingkungan & Kader (Konsumen Efisiensi Kerja):</b><br/>Tokoh RT/RW dan pengurus lingkungan yang memverifikasi tiket permohonan warga. Beban administrasi mereka berkurang drastis berkat sistem surat digital otomatis.", table_cell)],
        [Paragraph("<b>4. Sponsor / Dewan RI (Investor & Konsumen Data Kedaulatan):</b><br/>Pihak yang menyuntikkan modal program. Dewan adalah konsumen data yang mendapatkan database puluhan ribu pemilih riil (by NIK, no HP, alamat GPS) dan hak atribusi branding permanen.", table_cell)]
    ]
    t_eco_roles = Table(eco_roles, colWidths=[505])
    t_eco_roles.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#F8FAFC")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#CBD5E1")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#E2E8F0")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_eco_roles)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 4: MENGAPA RAKYAT WAJIB DOWNLOAD: THE GATEWAY LOCK
    # =========================================================================
    story.append(Paragraph("3. The Gateway Lock: Mengapa Rakyat Wajib Mengunduh Aplikasi?", h1))
    story.append(Paragraph(
        "Kelemahan aplikasi konvensional adalah tingkat unduhan yang rendah karena aplikasi tidak memiliki kegunaan nyata. "
        "Di DaraBaru, strategi pertumbuhannya bukan membujuk warga dengan iklan, melainkan <b>menjadikan aplikasi sebagai "
        "SATU-SATUNYA PINTU GERBANG untuk mengakses seluruh kebutuhan hidup di lingkungan</b>:",
        body
    ))
    
    # Graphic 3: Gateway Lock
    img_gate = os.path.join(assets_dir, "v2_gateway_lock.png")
    if os.path.exists(img_gate):
        story.append(Image(img_gate, width=505, height=220))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Urat Nadi Penguncian Pengguna di Lapangan:", h2))
    story.append(Paragraph(
        "• <b>Bukan Kampanye, Tapi Pangan & Surat:</b> Warga tidak diminta men-download untuk melihat foto caleg. "
        "Warga diberi tahu oleh pengurus lingkungan: <i>'Bapak/Ibu, kupon beras murah minggu ini dibagikan lewat barcode aplikasi DaraBaru. "
        "Surat pengantar RT dan antrean layanan sosial juga sekarang langsung lewat tiket aplikasi.'</i><br/>"
        "• <b>Pintu Masuk Awal (Initial Catalyst):</b> Jaringan kader lingkungan menjadi pemantik awal yang mendatangi rumah warga "
        "untuk memandu pemasangan aplikasi. Sekali aplikasi terpasang di ponsel kepala keluarga, aplikasi tersebut tidak akan dihapus "
        "karena menjadi alat tebus pangan murah rutin setiap bulan.<br/>"
        "• <b>Efek Menular (Viral Contagion):</b> Tetangga yang melihat tetangganya mendapatkan tebusan sembako murah akan bertanya: "
        "<i>'Dapat dari mana?'</i> Jawabannya: <i>'Unduh aplikasi DaraBaru di HP.'</i> Terjadi gelombang unduhan organik tanpa biaya iklan sepeserpun.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 5: CARA KERJA SISTEM: TIKET LAYANAN & CLOSED-LOOP VOUCHER
    # =========================================================================
    story.append(Paragraph("4. Cara Kerja Sistem: Mekanisme Tiket & Closed-Loop E-Voucher", h1))
    story.append(Paragraph(
        "Bagaimana dana yang disuntikkan sponsor mengalir secara aman dan menghasilkan data pemilih tanpa ada kebocoran fisik? "
        "Sistem DaraBaru beroperasi menggunakan protokol <b>Closed-Loop E-Voucher & Service Ticketing</b>:",
        body
    ))
    
    # Graphic 2: Workflow Voucher
    img_wf = os.path.join(assets_dir, "v2_workflow_voucher.png")
    if os.path.exists(img_wf):
        story.append(Image(img_wf, width=505, height=184))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Rincian Alur Teknis 4 Tahapan:", h2))
    steps_table = [
        [Paragraph("TAHAP OPERASIONAL", table_header), Paragraph("MEKANISME SISTEM & PERLINDUNGAN DANA", table_header)],
        [
            Paragraph("<b>Tahap 1: Injeksi Program Sponsor</b>", table_cell_bold),
            Paragraph("Sponsor mengalokasikan anggaran program bantuan (misal: Rp 50 Juta untuk paket sembako murah 1.000 KK). Dana masuk ke rekening penampung resmi program. Sistem menerbitkan 1.000 unit token voucher digital.", table_cell)
        ],
        [
            Paragraph("<b>Tahap 2: Distribusi Voucher by NIK</b>", table_cell_bold),
            Paragraph("Voucher digital ber-QR code masuk otomatis ke dompet aplikasi akun warga yang terverifikasi NIK-nya. Satu NIK hanya berhak menerima satu kuota voucher.", table_cell)
        ],
        [
            Paragraph("<b>Tahap 3: Penebusan di Warung RW</b>", table_cell_bold),
            Paragraph("Warga membawa ponsel ke warung mitra terdekat. Pemilik warung membuka menu merchant DaraBaru, memindai barcode warga, dan menyerahkan paket beras/minyak.", table_cell)
        ],
        [
            Paragraph("<b>Tahap 4: Verifikasi & Pencairan Kasir</b>", table_cell_bold),
            Paragraph("Sistem memverifikasi foto serah terima. Saldo kasir warung bertambah secara digital dan dapat ditarik ke rekening bank warung. Data NIK pemilih dan lokasi transaksi terkunci di dashboard sponsor.", table_cell)
        ]
    ]
    t_steps = Table(steps_table, colWidths=[150, 355])
    t_steps.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_steps)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 6: BISA BUAT APA NIH APLIKASI? (FITUR & USE CASES KONKRET)
    # =========================================================================
    story.append(Paragraph("5. Fitur Konkret: Bisa Buat Apa Saja Nih Aplikasi DaraBaru?", h1))
    story.append(Paragraph(
        "Aplikasi DaraBaru dirancang multifungsi agar menjadi aplikasi wajib di setiap smartphone warga. "
        "Berikut adalah 6 fungsi utama yang berjalan di dalam aplikasi:",
        body
    ))
    
    usecases_data = [
        [Paragraph("MODUL FITUR", table_header), Paragraph("FUNGSI APLIKASI", table_header), Paragraph("MANFAAT LANGSUNG BAGI WARGA & SPONSOR", table_header)],
        [
            Paragraph("<b>1. Pintu Sembako Murah (E-Voucher)</b>", table_cell_bold),
            Paragraph("Penebusan paket sembako subsidi (beras, minyak, telur) di warung tetangga.", table_cell),
            Paragraph("Warga hemat pengeluaran dapur; sponsor mendapatkan branding kepedulian nyata tiap minggu.", table_cell)
        ],
        [
            Paragraph("<b>2. Surat & Administrasi Digital (Ticketing)</b>", table_cell_bold),
            Paragraph("Pengajuan surat pengantar RT/RW, surat domisili, perizinan mikro, & aspirasi.", table_cell),
            Paragraph("Pangkas birokrasi manual; nomor tiket terlacak transparan; warga tidak perlu bolak-balik RT.", table_cell)
        ],
        [
            Paragraph("<b>3. Pasar UMKM & Warung RW (Hyperlocal Mart)</b>", table_cell_bold),
            Paragraph("Katalog digital produk kuliner & sembako warung rumahan di lingkungan RW.", table_cell),
            Paragraph("Omzet pedagang kecil naik; uang bantuan berputar 100% di dalam ekonomi warga sendiri.", table_cell)
        ],
        [
            Paragraph("<b>4. Tombol Darurat SOS & Ambulans</b>", table_cell_bold),
            Paragraph("Tombol merah darurat lansia. Tahan 2 detik langsung dispatch GPS ke RT & Polsek.", table_cell),
            Paragraph("Rasa aman psikologis 24 jam untuk keluarga dan orang tua rentan.", table_cell)
        ],
        [
            Paragraph("<b>5. Pelatihan Kerja & Karang Taruna</b>", table_cell_bold),
            Paragraph("Pendaftaran kursus digital, sablon, barista, dan proyek kerja lapangan pemuda.", table_cell),
            Paragraph("Anak muda binaan terikat dalam kegiatan produktif; menjadi satgas penggerak sistem.", table_cell)
        ],
        [
            Paragraph("<b>6. Dashboard Intelijen Konstituen</b>", table_cell_bold),
            Paragraph("Portal analitik khusus sponsor: sebaran NIK pemilih, grafik transaksi, dan blast WA.", table_cell),
            Paragraph("Sponsor memegang data elektoral riil yang siap digerakkan saat pemilihan umum.", table_cell)
        ]
    ]
    t_uc = Table(usecases_data, colWidths=[125, 195, 185])
    t_uc.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#047857")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_uc)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Mengapa Fitur Ini Membunuh Persaingan Politik?", h2))
    story.append(Paragraph(
        "Kandidat kompetitor Anda hanya bisa menyapa warga 5 tahun sekali lewat baliho kaku atau bagi-bagi amplop menjelang subuh. "
        "Sebaliknya, melalui 6 fitur di atas, <b>nama dan program Anda hadir di genggaman tangan warga setiap hari</b>—saat mereka "
        "membeli beras, mengurus surat anak sekolah, hingga menjaga keselamatan orang tua mereka.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 7: DOKTRIN SALING MENGUNCI (THE MUTUAL STRATEGIC LOCK-IN)
    # =========================================================================
    story.append(Paragraph("6. Doktrin Saling Mengunci: Mengapa Semua Pihak Terjebak Terlibat?", h1))
    story.append(Paragraph(
        "Mengapa sistem ini <b>mau tidak mau harus jalan dan tidak bisa dimatikan siapapun</b>? "
        "Karena arsitektur DaraBaru dirancang dengan logika teori permainan (*Game Theory: Mutual Lock-In*). "
        "Setiap pihak saling menyandera kepentingannya dalam lingkaran ketergantungan yang positif:",
        body
    ))
    
    lockin_matrix = [
        [Paragraph("PIHAK YANG TERLIBAT", table_header), Paragraph("KEPENTINGAN YANG TERKUNCI", table_header), Paragraph("KONSEKUENSI JIKA KELUAR / BERKHIANAT", table_header)],
        [
            Paragraph("<b>Warga Pemilih</b>", table_cell_bold),
            Paragraph("Butuh akses sembako murah, rujukan cepat, dan tombol darurat SOS.", table_cell),
            Paragraph("Kehilangan hak subsidi pangan dan harus mengurus birokrasi rumit secara manual.", table_cell)
        ],
        [
            Paragraph("<b>Warung Sembako RW</b>", table_cell_bold),
            Paragraph("Menikmati omzet rutin dari ratusan voucher digital warga tetangga.", table_cell),
            Paragraph("Omzet anjlok drastis karena jatah penukaran voucher dialihkan ke warung sebelah.", table_cell)
        ],
        [
            Paragraph("<b>Pengurus Lingkungan (RT/RW)</b>", table_cell_bold),
            Paragraph("Beban surat menyurat hilang dan wilayahnya aman dari gejolak sosial.", table_cell),
            Paragraph("Kembali kewalahan mengetik surat manual dan diprotes warga yang ingin layanan cepat.", table_cell)
        ],
        [
            Paragraph("<b>Aparatur Kelurahan & Dinas</b>", table_cell_bold),
            Paragraph("Mendapatkan data kemiskinan dan ketertiban yang rapi untuk laporan kinerja.", table_cell),
            Paragraph("Data wilayah menjadi buta dan kinerja dinilai buruk oleh pimpinan kota.", table_cell)
        ],
        [
            Paragraph("<b>Dewan RI (Sponsor)</b>", table_cell_bold),
            Paragraph("Memegang hak cipta program dan direct line ke puluhan ribu HP konstituen.", table_cell),
            Paragraph("<b>Berada di puncak kedaulatan:</b> Semua pihak berterima kasih atas modal yang disuntikkan.", table_cell)
        ]
    ]
    t_lock = Table(lockin_matrix, colWidths=[120, 195, 190])
    t_lock.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#0F172A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_lock)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Kedaulatan Mutlak Berada di Tangan Sponsor:", h2))
    story.append(Paragraph(
        "Karena seluruh voucher pangan dan tiket program didanai oleh suntikan modal sponsor, "
        "<b>sponsor memegang tuas kendali utama</b>. Jika caleg lain mencoba masuk, mereka tidak bisa menembus benteng ini "
        "karena seluruh jaringan warung, pengurus RT, dan warga sudah terbiasa dengan ekosistem DaraBaru yang terafiliasi dengan nama Anda.",
        body
    ))
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 8: EFISIENSI KAPITAL & KOMPARASI UNIT ECONOMICS
    # =========================================================================
    story.append(Paragraph("7. Efisiensi Kapital: Komparasi Model Konvensional vs DaraBaru", h1))
    story.append(Paragraph(
        "Mari kita bedah secara matematis mengapa model injeksi modal ke DaraBaru adalah keputusan finansial "
        "paling rasional bagi seorang calon anggota DPR RI dibandingkan metode konvensional:",
        body
    ))
    
    # Graphic 4: Clean Economics
    img_econ = os.path.join(assets_dir, "v2_clean_economics.png")
    if os.path.exists(img_econ):
        story.append(Image(img_econ, width=505, height=202))
    story.append(Spacer(1, 10))
    
    story.append(Paragraph("Perbandingan Angka Konkret Lapangan:", h2))
    comp_metrics = [
        [Paragraph("PARAMETER PERBANDINGAN", table_header), Paragraph("KAMPANYE KONVENSIONAL (BAKAR UANG)", table_header), Paragraph("EKOSISTEM DIGITAL DARABARU", table_header)],
        [
            Paragraph("<b>Alokasi Dana Rp 1 Miliar</b>", table_cell_bold),
            Paragraph("Habis untuk baliho, kaos, dan amplop tunai dalam 2-3 minggu masa kampanye.", table_cell),
            Paragraph("Terbangun sistem digital, jaringan 50 warung mitra, dan 10.000 KK pengguna aktif.", table_cell)
        ],
        [
            Paragraph("<b>Tingkat Kebocoran Dana</b>", table_cell_bold),
            Paragraph("<b>40% - 60% Disunat</b> makelar timses dan calo lapangan.", table_cell),
            Paragraph("<b>0% Bocor.</b> Dana terkonversi token digital NIK; cair hanya saat ada barang fisik.", table_cell)
        ],
        [
            Paragraph("<b>Customer Acquisition Cost</b>", table_cell_bold),
            Paragraph("Rp 150.000 - Rp 250.000 per pemilih (tanpa jaminan mencoblos).", table_cell),
            Paragraph("<b>~Rp 15.000 per keluarga</b> (10x lipat lebih murah dan terverifikasi).", table_cell)
        ],
        [
            Paragraph("<b>Aset Pasca Hari Pencoblosan</b>", table_cell_bold),
            Paragraph("<b>Nol baris data.</b> Hubungan putus, pemilih lupa, timses bubar.", table_cell),
            Paragraph("<b>Database abadi.</b> Puluhan ribu NIK, nomor WhatsApp aktif, & titik GPS keluarga.", table_cell)
        ]
    ]
    t_comp = Table(comp_metrics, colWidths=[130, 190, 185])
    t_comp.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#1E3A8A")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_comp)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 9: PAKET INJEKSI MODAL & ROADMAP EKSEKUSI
    # =========================================================================
    story.append(Paragraph("8. Paket Injeksi Modal & Roadmap Implementasi 90 Hari", h1))
    story.append(Paragraph(
        "Injeksi modal dirancang bertahap dengan deliverable terukur. Investor dapat memilih skala penetrasi teritorial:",
        body
    ))
    
    tier_matrix = [
        [Paragraph("KOMPONEN DELIVERABLES", table_header), Paragraph("TIER 1: TACTICAL IGNITION<br/>(Skala Pilot: 1 Kelurahan / 10 RW)", table_header), Paragraph("TIER 2: DAPIL FORTRESS<br/>(Skala Dominasi: 1 Kecamatan / 100+ RW)", table_header)],
        [
            Paragraph("<b>Cakupan Konstituen</b>", table_cell_bold),
            Paragraph("<b>10.000 Jiwa Terverifikasi</b><br/>(~3.000 Kepala Keluarga Aktif)", table_cell),
            Paragraph("<b>50.000 - 80.000 Jiwa Terverifikasi</b><br/>(~15.000 - 25.000 Kepala Keluarga)", table_cell)
        ],
        [
            Paragraph("<b>Jaringan Warung Kelontong</b>", table_cell_bold),
            Paragraph("10 - 15 Warung Mitra Resmi Penukaran", table_cell),
            Paragraph("80 - 100 Warung Mitra Resmi se-Kecamatan", table_cell)
        ],
        [
            Paragraph("<b>Infrastruktur Gateway Darurat</b>", table_cell_bold),
            Paragraph("10 Titik Pemancar LoRa Anti Mati Lampu", table_cell),
            Paragraph("Jaringan Radio Mesh Lengkap se-Kecamatan", table_cell)
        ],
        [
            Paragraph("<b>Produksi DaraBaru Media House</b>", table_cell_bold),
            Paragraph("3 Video Hero Viral TikTok & IG Reels", table_cell),
            Paragraph("1 Serial Variety Show Komunitas (12 Episode)", table_cell)
        ],
        [
            Paragraph("<b>Hak Kepemilikan Database</b>", table_cell_bold),
            Paragraph("Akses Dashboard NIK & WA Wilayah Pilot", table_cell),
            Paragraph("Akses Penuh Master Database Terpadu Dapil", table_cell)
        ]
    ]
    t_tm = Table(tier_matrix, colWidths=[135, 185, 185])
    t_tm.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#047857")),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor("#CBD5E1")),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor("#F8FAFC")]),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_tm)
    story.append(Spacer(1, 14))
    
    story.append(Paragraph("Milestone Eksekusi 90 Hari Pertama:", h2))
    milestones = [
        [Paragraph("<b>Bulan 1 (Setup Jaringan & Onboarding Warung):</b><br/>Aktivasi tenant sponsor, perekrutan 15 warung kelontong mitra RW, dan pelatihan pengurus lingkungan untuk verifikasi tiket.", table_cell)],
        [Paragraph("<b>Bulan 2 (Peluncuran Program & Distribusi E-Voucher):</b><br/>Peluncuran program sembako murah perdana. Warga mengunduh aplikasi secara massal untuk klaim voucher. Aktivasi tombol darurat SOS.", table_cell)],
        [Paragraph("<b>Bulan 3 (Penyerahan Database & Amplifikasi Media):</b><br/>Penyerahan laporan audit data 10.000 konstituen pertama ke sponsor (dashboard NIK valid). Rilis konten video Media House di media sosial.", table_cell)]
    ]
    t_ms = Table(milestones, colWidths=[505])
    t_ms.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor("#EFF6FF")),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor("#3B82F6")),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor("#BFDBFE")),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('LEFTPADDING', (0,0), (-1,-1), 8),
        ('RIGHTPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_ms)
    story.append(PageBreak())

    # =========================================================================
    # HALAMAN 10: THE ASYMMETRIC BET & THE CLOSING CALL
    # =========================================================================
    story.append(Spacer(1, 15))
    story.append(Paragraph("9. The Asymmetric Bet: The Closing Investment Call", h1))
    story.append(Spacer(1, 10))
    
    closing_card = (
        "<b>KATA KUNCI PENUTUP (THE FINAL VERDICT):</b><br/><br/>"
        "<i>\"Bapak/Ibu, dalam kompetisi parlemen modern, hanya ada dua tipe politisi:<br/><br/>"
        "<b>1. Tipe Pertama:</b> Mereka yang bangkrut dan terlempar dari kursi karena terus diperas oleh tim sukses musiman, "
        "membakar puluhan miliar untuk baliho yang dirobek angin dan sembako yang disunat tanpa memegang data pemilih.<br/><br/>"
        "<b>2. Tipe Kedua:</b> Mereka yang cerdas berinvestasi pada <b>infrastruktur kedaulatan digital sendiri</b>, "
        "memegang urat nadi pangan, surat menyurat, dan rasa aman puluhan ribu keluarga setiap hari lewat satu aplikasi.<br/><br/>"
        "Platform DaraBaru sudah siap jalan. Kuncinya ada di meja Bapak/Ibu hari ini.<br/><br/>"
        "<b>Jika bukan Bapak/Ibu yang mengambil slot kepeloporan ini, minggu depan kursi kemitraan eksklusif ini akan diambil oleh "
        "kompetitor Anda di Dapil yang sama.</b> Pilihan untuk mengunci kemenangan ada di tangan Anda.\"</i>"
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
