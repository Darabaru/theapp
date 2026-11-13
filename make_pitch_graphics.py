import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

# Output directory for images
img_dir = r"E:\darabaru\pitch_assets"
os.makedirs(img_dir, exist_ok=True)

# Set style
plt.style.use('default')
plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

# -------------------------------------------------------------
# GRAPHIC 1: COMPARISON CHART (KONVENSIONAL VS DARABARU)
# -------------------------------------------------------------
def generate_comparison_chart():
    fig, ax = plt.subplots(figsize=(10, 4.2), dpi=250)
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')

    categories = [
        'Biaya Akuisisi / Suara\n(Cost Per Voter)',
        'Tingkat Kebocoran Dana\n(Financial Leakage)',
        'Retensi Konstituen Pasca Pemilu\n(Post-Election Retention)',
        'Aset Database Terverifikasi\n(NIK & WA Data Captured)'
    ]
    
    # Values normalized for visual comparison (0 to 100 scale)
    conv_vals = [90, 60, 5, 0]      # High cost, high leak, near zero retention, zero data
    dara_vals = [15, 0, 95, 100]    # 10x cheaper, zero leak, massive retention, 100% data

    y = np.arange(len(categories))
    height = 0.32

    rects1 = ax.barh(y + height/2, conv_vals, height, label='Model Konvensional (Bakar Uang Baliho/Timses)', color='#EF4444', edgecolor='#B91C1C', alpha=0.9)
    rects2 = ax.barh(y - height/2, dara_vals, height, label='Ekosistem Modern DaraBaru (Permanent Asset)', color='#10B981', edgecolor='#047857', alpha=0.95)

    ax.set_yticks(y)
    ax.set_yticklabels(categories, fontsize=9.5, fontweight='bold', color='#1E293B')
    ax.invert_yaxis()  # Top down
    ax.set_xlim(0, 115)
    ax.set_xticks([])
    
    # Remove spines
    for spine in ['top', 'right', 'bottom', 'left']:
        ax.spines[spine].set_visible(False)

    # Custom data labels
    labels_conv = ['Rp 150rb - 250rb / Suara', '40% - 60% Disunat Timses', '5% (Uang Habis, Lupa)', '0 Baris Data (Klaim Kosong)']
    labels_dara = ['Rp 15rb / Keluarga (10x Murah)', '0% Bocor (Voucher Digital NIK)', '95% Aktif Tiap Bulan (Posyandu)', '100% Valid (NIK, GPS, WhatsApp)']

    for rect, label in zip(rects1, labels_conv):
        w = rect.get_width()
        ax.text(w + 2, rect.get_y() + rect.get_height()/2, label, ha='left', va='center', fontsize=8.5, fontweight='bold', color='#991B1B')

    for rect, label in zip(rects2, labels_dara):
        w = rect.get_width()
        ax.text(w + 2, rect.get_y() + rect.get_height()/2, label, ha='left', va='center', fontsize=8.5, fontweight='bold', color='#065F46')

    ax.legend(loc='lower right', frameon=True, facecolor='white', edgecolor='#CBD5E1', fontsize=9)
    ax.set_title('PERBANDINGAN EFISIENSI MODAL POLITIK DPR RI', fontsize=12, fontweight='bold', color='#0F172A', pad=12)

    plt.tight_layout()
    out_path = os.path.join(img_dir, "graphic1_comparison.png")
    plt.savefig(out_path, bbox_inches='tight', dpi=250)
    plt.close()
    print("Graphic 1 saved:", out_path)

# -------------------------------------------------------------
# GRAPHIC 2: THE POSYANDU & MBG GROWTH FLYWHEEL
# -------------------------------------------------------------
def generate_flywheel_diagram():
    fig, ax = plt.subplots(figsize=(11, 4.5), dpi=250)
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')
    ax.axis('off')

    # 4 Connected Stages
    stages = [
        {
            "step": "LANGKAH 1",
            "title": "Pintu Masuk Organik",
            "subtitle": "Kader Posyandu & Relawan MBG",
            "desc": "Kader pusing catat manual KIA & rujukan.\nDaraBaru pangkas beban kerja 70%.\nSurat rujukan selesai 10 detik!",
            "color": "#1E3A8A",
            "bg": "#DBEAFE",
            "x": 0.05
        },
        {
            "step": "LANGKAH 2",
            "title": "Wajib Download App",
            "subtitle": "Keluarga Balita, Ibu & Lansia",
            "desc": "Kader wajibkan warga unduh aplikasi\nuntuk nomor antrean & paket gizi MBG.\n100% Pintu rumah warga terbuka!",
            "color": "#0369A1",
            "bg": "#E0F2FE",
            "x": 0.29
        },
        {
            "step": "LANGKAH 3",
            "title": "Transaksional Harian",
            "subtitle": "Jaringan Warung Sembako RW",
            "desc": "Voucher pangan hanya cair di warung RW.\nOmzet warung tetangga melonjak 300%.\nWarung jadi posko organik sponsor!",
            "color": "#D97706",
            "bg": "#FEF3C7",
            "x": 0.53
        },
        {
            "step": "LANGKAH 4",
            "title": "Aset Politik Abadi",
            "subtitle": "Database Terkunci di HP Dewan",
            "desc": "10.000 - 50.000 data terverifikasi (NIK, WA).\nNotifikasi branding bantuan tiap hari.\nDirect line ke konstituen tanpa calo!",
            "color": "#047857",
            "bg": "#D1FAE5",
            "x": 0.77
        }
    ]

    for i, s in enumerate(stages):
        box_width = 0.20
        box_height = 0.75
        y = 0.12
        x = s["x"]

        # Card rect
        fancy = patches.FancyBboxPatch(
            (x, y), box_width, box_height,
            boxstyle="round,pad=0.02,rounding_size=0.03",
            facecolor=s["bg"], edgecolor=s["color"], linewidth=1.5
        )
        ax.add_patch(fancy)

        # Header badge
        badge = patches.FancyBboxPatch(
            (x + 0.015, y + box_height - 0.12), box_width - 0.03, 0.09,
            boxstyle="round,pad=0.01,rounding_size=0.02",
            facecolor=s["color"], edgecolor="none"
        )
        ax.add_patch(badge)
        ax.text(x + box_width/2, y + box_height - 0.075, s["step"], ha='center', va='center', color='white', fontsize=8.5, fontweight='bold')

        # Titles
        ax.text(x + box_width/2, y + box_height - 0.18, s["title"], ha='center', va='center', color='#0F172A', fontsize=9.5, fontweight='bold')
        ax.text(x + box_width/2, y + box_height - 0.25, s["subtitle"], ha='center', va='center', color=s["color"], fontsize=7.5, fontweight='bold')

        # Line separator
        ax.plot([x + 0.02, x + box_width - 0.02], [y + box_height - 0.30, y + box_height - 0.30], color=s["color"], alpha=0.3, linewidth=1)

        # Description text
        ax.text(x + box_width/2, y + box_height - 0.52, s["desc"], ha='center', va='center', color='#334155', fontsize=7.8, linespacing=1.3)

        # Connecting arrow
        if i < len(stages) - 1:
            arrow_x = x + box_width + 0.008
            ax.annotate('', xy=(arrow_x + 0.025, 0.5), xytext=(arrow_x, 0.5),
                        arrowprops=dict(facecolor='#64748B', edgecolor='none', width=2.5, headwidth=7, headlength=7))

    ax.set_title('ALUR PERTUMBUHAN VIRAL ORGANIK: DARI POSYANDU MENJADI SUARA TERKUNCI', fontsize=12, fontweight='bold', color='#0F172A', pad=15)
    plt.tight_layout()
    out_path = os.path.join(img_dir, "graphic2_flywheel.png")
    plt.savefig(out_path, bbox_inches='tight', dpi=250)
    plt.close()
    print("Graphic 2 saved:", out_path)

# -------------------------------------------------------------
# GRAPHIC 3: THE MUTUAL LOCK-IN NETWORK (SALING MENGUNCI)
# -------------------------------------------------------------
def generate_lockin_diagram():
    fig, ax = plt.subplots(figsize=(10, 5.2), dpi=250)
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')
    ax.axis('off')

    # Center Node (Dewan RI & DaraBaru)
    center_patch = patches.FancyBboxPatch(
        (0.35, 0.40), 0.30, 0.22,
        boxstyle="round,pad=0.02,rounding_size=0.03",
        facecolor='#1E3A8A', edgecolor='#0F172A', linewidth=2
    )
    ax.add_patch(center_patch)
    ax.text(0.50, 0.54, "PUSAT KEDAULATAN", ha='center', va='center', color='#93C5FD', fontsize=8.5, fontweight='bold')
    ax.text(0.50, 0.49, "DEWAN RI (SPONSOR)", ha='center', va='center', color='white', fontsize=10.5, fontweight='bold')
    ax.text(0.50, 0.44, "& HUB DARABARU", ha='center', va='center', color='#FDE047', fontsize=9, fontweight='bold')

    # Peripheral Nodes
    nodes = [
        {
            "title": "WARGA & KONSTITUEN",
            "lock": "Terkunci: Butuh tebus beras murah, rujukan puskesmas tanpa antre, & SOS lansia.",
            "color": "#DC2626", "bg": "#FEE2E2", "x": 0.05, "y": 0.68, "w": 0.32, "h": 0.22,
            "conn_from": (0.35, 0.57), "conn_to": (0.32, 0.70)
        },
        {
            "title": "WARUNG KELONTONG RW",
            "lock": "Terkunci: Omzet naik drastis dari voucher pangan. Menjadi posko organik gratis.",
            "color": "#D97706", "bg": "#FEF3C7", "x": 0.63, "y": 0.68, "w": 0.32, "h": 0.22,
            "conn_from": (0.65, 0.57), "conn_to": (0.68, 0.70)
        },
        {
            "title": "IBU-IBU POSYANDU & PKK",
            "lock": "Terkunci: Beban surat beres cepat + terima insentif resmi rujukan Rp 1.000/KK.",
            "color": "#047857", "bg": "#D1FAE5", "x": 0.05, "y": 0.10, "w": 0.32, "h": 0.22,
            "conn_from": (0.35, 0.45), "conn_to": (0.32, 0.30)
        },
        {
            "title": "LURAH, PUSKESMAS & APARAT",
            "lock": "Terkunci: Data stunting & kamtibmas beres untuk laporan kinerja ke Walikota.",
            "color": "#4F46E5", "bg": "#EEF2FF", "x": 0.63, "y": 0.10, "w": 0.32, "h": 0.22,
            "conn_from": (0.65, 0.45), "conn_to": (0.68, 0.30)
        }
    ]

    for n in nodes:
        # Patch
        p = patches.FancyBboxPatch(
            (n["x"], n["y"]), n["w"], n["h"],
            boxstyle="round,pad=0.02,rounding_size=0.03",
            facecolor=n["bg"], edgecolor=n["color"], linewidth=1.5
        )
        ax.add_patch(p)
        ax.text(n["x"] + n["w"]/2, n["y"] + n["h"] - 0.05, n["title"], ha='center', va='center', color=n["color"], fontsize=9, fontweight='bold')
        ax.plot([n["x"]+0.02, n["x"]+n["w"]-0.02], [n["y"]+n["h"]-0.09, n["y"]+n["h"]-0.09], color=n["color"], alpha=0.3, linewidth=0.8)
        ax.text(n["x"] + n["w"]/2, n["y"] + n["h"]/2 - 0.03, n["lock"], ha='center', va='center', color='#1E293B', fontsize=7.5)

        # Connection line with double arrow
        ax.annotate('', xy=n["conn_to"], xytext=n["conn_from"],
                    arrowprops=dict(arrowstyle='<->', color='#0F172A', lw=2, mutation_scale=14))

    ax.set_title('JARING LABA-LABA KEPENTINGAN (THE MUTUAL STRATEGIC LOCK-IN)', fontsize=12, fontweight='bold', color='#0F172A', pad=15)
    plt.tight_layout()
    out_path = os.path.join(img_dir, "graphic3_lockin.png")
    plt.savefig(out_path, bbox_inches='tight', dpi=250)
    plt.close()
    print("Graphic 3 saved:", out_path)

# -------------------------------------------------------------
# GRAPHIC 4: 4 PERISAI ANTI-KEBERATAN (OBJECTION SHIELDS)
# -------------------------------------------------------------
def generate_shields_diagram():
    fig, ax = plt.subplots(figsize=(10.5, 3.8), dpi=250)
    fig.patch.set_facecolor('#F8FAFC')
    ax.set_facecolor('#F8FAFC')
    ax.axis('off')

    shields = [
        {
            "tag": "PERISAI HUKUM",
            "q": "Bawaslu & Pelanggaran Pemilu?",
            "ans": "100% AMAN & LEGAL",
            "desc": "Payung resmi LPM & Yayasan Sosial.\nVoucher pangan non-tunai tertutup.\nBukan politik uang / money politics.",
            "color": "#16A34A", "bg": "#DCFCE7", "x": 0.03
        },
        {
            "tag": "PERISAI FINANSIAL",
            "q": "Dana Disunat Tim Lapangan?",
            "ans": "NOL PERSEN BOCOR",
            "desc": "Audit voucher digital by NIK presisi.\nCair hanya saat serah terima barang.\nLaporan real-time di layar sponsor.",
            "color": "#2563EB", "bg": "#DBEAFE", "x": 0.27
        },
        {
            "tag": "PERISAI WAKTU",
            "q": "Kenapa Harus Mulai Sekarang?",
            "ans": "KUNCI TANAH SEBELUM PERANG",
            "desc": "Kunci urusan perut 2 tahun sebelum H.\nSaat pemilu tiba, warga merasa berutang.\nBukan caleg dadakan bagi sembako.",
            "color": "#D97706", "bg": "#FEF3C7", "x": 0.51
        },
        {
            "tag": "PERISAI KEDAULATAN",
            "q": "Risiko Dibegal Caleg Lain?",
            "ans": "HAK EKSKLUSIF DAPIL",
            "desc": "Perjanjian kemitraan first-mover.\nAtribusi sponsor terpatri permanen.\nKompetitor lain hanya jadi penonton.",
            "color": "#9333EA", "bg": "#F3E8FF", "x": 0.75
        }
    ]

    for s in shields:
        w = 0.22
        h = 0.80
        x = s["x"]
        y = 0.10

        p = patches.FancyBboxPatch(
            (x, y), w, h,
            boxstyle="round,pad=0.02,rounding_size=0.03",
            facecolor=s["bg"], edgecolor=s["color"], linewidth=1.5
        )
        ax.add_patch(p)

        # Tag
        badge = patches.FancyBboxPatch(
            (x + 0.015, y + h - 0.12), w - 0.03, 0.09,
            boxstyle="round,pad=0.01,rounding_size=0.02",
            facecolor=s["color"], edgecolor="none"
        )
        ax.add_patch(badge)
        ax.text(x + w/2, y + h - 0.075, s["tag"], ha='center', va='center', color='white', fontsize=8, fontweight='bold')

        # Question & Answer
        ax.text(x + w/2, y + h - 0.22, s["q"], ha='center', va='center', color='#475569', fontsize=7.5, style='italic')
        ax.text(x + w/2, y + h - 0.33, s["ans"], ha='center', va='center', color=s["color"], fontsize=8.5, fontweight='bold')

        ax.plot([x+0.02, x+w-0.02], [y+h-0.42, y+h-0.42], color=s["color"], alpha=0.3, linewidth=0.8)

        # Description
        ax.text(x + w/2, y + h - 0.58, s["desc"], ha='center', va='center', color='#1E293B', fontsize=7.5)

    ax.set_title('4 PERISAI PROTEKSI INVESTASI: MENGANTISIPASI SELURUH RISIKO LAPANGAN', fontsize=12, fontweight='bold', color='#0F172A', pad=15)
    plt.tight_layout()
    out_path = os.path.join(img_dir, "graphic4_shields.png")
    plt.savefig(out_path, bbox_inches='tight', dpi=250)
    plt.close()
    print("Graphic 4 saved:", out_path)

if __name__ == "__main__":
    generate_comparison_chart()
    generate_flywheel_diagram()
    generate_lockin_diagram()
    generate_shields_diagram()
