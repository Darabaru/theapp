import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

# ----------------------------------------------------------------------
# 1. GENERATE PRISTINE, HIGH-RES EXECUTIVE CHARTS
# ----------------------------------------------------------------------
img_dir = r"E:\darabaru\pitch_assets"
os.makedirs(img_dir, exist_ok=True)

plt.style.use('default')
plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

def create_chart_unit_economics():
    """Wide, ultra-clean chart comparing Cost & Retention"""
    fig, ax = plt.subplots(figsize=(11, 4.5), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')

    metrics = [
        'Biaya Akuisisi per Suara (CAC)',
        'Tingkat Kebocoran Dana Finansial',
        'Retensi / Keaktifan Konstituen',
        'Integritas Database Pemilih (NIK/WA)'
    ]
    
    # 0 to 100 benchmark
    conv_scores = [85, 60, 5, 0]
    dara_scores = [12, 0, 95, 100]

    y = np.arange(len(metrics))
    bar_height = 0.30

    # Draw bars
    rects_conv = ax.barh(y + bar_height/2 + 0.02, conv_scores, bar_height,
                         label='Model Konvensional (Bakar Uang Timses & Baliho)',
                         color='#EF4444', edgecolor='#B91C1C', linewidth=1)
    rects_dara = ax.barh(y - bar_height/2 - 0.02, dara_scores, bar_height,
                         label='Ekosistem DaraBaru (Permanent Asset & Jaringan Posyandu)',
                         color='#059669', edgecolor='#047857', linewidth=1)

    ax.set_yticks(y)
    ax.set_yticklabels(metrics, fontsize=10, fontweight='bold', color='#1E293B')
    ax.invert_yaxis()
    ax.set_xlim(0, 125)
    ax.set_xticks([])

    for spine in ['top', 'right', 'bottom', 'left']:
        ax.spines[spine].set_visible(False)

    # Data Annotations
    labels_conv = [
        'Rp 150.000 - Rp 250.000 / Suara',
        '40% - 60% Disunat Makelar Lapangan',
        '5% (Pemilih Lupa Pasca Hari Pencoblosan)',
        '0 Baris Data (Klaim Sepihak Timses)'
    ]
    labels_dara = [
        'Rp 15.000 / Keluarga (10x Lebih Efisien)',
        '0% Bocor (Terenkripsi Voucher Digital by NIK)',
        '95% Terlibat Harian (Posyandu, Pangan, SOS)',
        '100% Valid (NIK, No. WhatsApp, Geotagging GPS)'
    ]

    for rect, text in zip(rects_conv, labels_conv):
        w = rect.get_width()
        ax.text(w + 2.5, rect.get_y() + rect.get_height()/2, text,
                ha='left', va='center', fontsize=9, fontweight='bold', color='#B91C1C')

    for rect, text in zip(rects_dara, labels_dara):
        w = rect.get_width()
        ax.text(w + 2.5, rect.get_y() + rect.get_height()/2, text,
                ha='left', va='center', fontsize=9, fontweight='bold', color='#065F46')

    ax.legend(loc='lower right', frameon=True, facecolor='#F8FAFC', edgecolor='#CBD5E1', fontsize=9.5)
    ax.set_title('KOMPARASI UNIT ECONOMICS & EFISIENSI BELANJA POLITIK DPR RI',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "clean_chart_economics.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

def create_chart_flywheel():
    """Pristine 4-step horizontal process chart with ample space"""
    fig, ax = plt.subplots(figsize=(11.5, 4.2), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    steps = [
        {
            "tag": "TAHAP 1: HOOK OPERASIONAL",
            "title": "Jaringan Ibu Posyandu & MBG",
            "bullets": [
                "• Pangkas 70% beban surat manual",
                "• Rujukan Puskesmas otomatis 10 detik",
                "• Rekap bulanan kohort digital"
            ],
            "theme": "#1E3A8A", "bg": "#EFF6FF", "x": 0.04
        },
        {
            "tag": "TAHAP 2: VIRAL ONBOARDING",
            "title": "Warga Wajib Unduh Aplikasi",
            "bullets": [
                "• Diwajibkan kader untuk antrean gizi",
                "• Akses paket sembako subsidi RW",
                "• 100% Pintu rumah terbuka untuk kader"
            ],
            "theme": "#0284C7", "bg": "#F0F9FF", "x": 0.285
        },
        {
            "tag": "TAHAP 3: EKONOMI WARUNG RW",
            "title": "Tebus Voucher Pangan Lokal",
            "bullets": [
                "• Voucher hanya cair di warung mitra RW",
                "• Omzet warung kelontong naik 300%",
                "• Warung jadi posko organik sponsor"
            ],
            "theme": "#D97706", "bg": "#FFFBEB", "x": 0.530
        },
        {
            "tag": "TAHAP 4: KEDAULATAN DATA",
            "title": "Aset Politik Abadi Terkunci",
            "bullets": [
                "• 10.000 - 50.000 NIK terverifikasi",
                "• Direct line ke HP pemilih tanpa calo",
                "• Notifikasi atribusi nama sponsor harian"
            ],
            "theme": "#059669", "bg": "#ECFDF5", "x": 0.775
        }
    ]

    card_w = 0.21
    card_h = 0.82
    y_base = 0.08

    for i, s in enumerate(steps):
        x = s["x"]
        
        # Base Card
        box = patches.FancyBboxPatch(
            (x, y_base), card_w, card_h,
            boxstyle="round,pad=0.015,rounding_size=0.03",
            facecolor=s["bg"], edgecolor=s["theme"], linewidth=1.5
        )
        ax.add_patch(box)

        # Header Badge
        badge = patches.FancyBboxPatch(
            (x + 0.01, y_base + card_h - 0.12), card_w - 0.02, 0.085,
            boxstyle="round,pad=0.01,rounding_size=0.02",
            facecolor=s["theme"], edgecolor="none"
        )
        ax.add_patch(badge)
        ax.text(x + card_w/2, y_base + card_h - 0.077, s["tag"],
                ha='center', va='center', color='white', fontsize=7.2, fontweight='bold')

        # Title
        ax.text(x + card_w/2, y_base + card_h - 0.18, s["title"],
                ha='center', va='center', color='#0F172A', fontsize=9, fontweight='bold')
        
        # Separator
        ax.plot([x + 0.015, x + card_w - 0.015], [y_base + card_h - 0.23, y_base + card_h - 0.23],
                color=s["theme"], alpha=0.3, linewidth=1)

        # Bullets
        b_y = y_base + card_h - 0.32
        for b in s["bullets"]:
            ax.text(x + 0.015, b_y, b, ha='left', va='center', color='#334155', fontsize=7.8)
            b_y -= 0.12

        # Connector Arrow
        if i < len(steps) - 1:
            ax.annotate('', xy=(x + card_w + 0.03, 0.50), xytext=(x + card_w + 0.005, 0.50),
                        arrowprops=dict(facecolor='#64748B', edgecolor='none', width=2, headwidth=6, headlength=6))

    ax.set_title('ALUR PERTUMBUHAN VIRAL ORGANIK: DARI POSYANDU HINGGA SUARA TERKUNCI',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "clean_chart_flywheel.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

def create_chart_lockin():
    """Pristine Circular / Hub-and-Spoke Lock-In Diagram"""
    fig, ax = plt.subplots(figsize=(11, 5.0), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    # Center Hub (Sponsor & DaraBaru)
    center = patches.FancyBboxPatch(
        (0.35, 0.36), 0.30, 0.26,
        boxstyle="round,pad=0.02,rounding_size=0.04",
        facecolor='#0F172A', edgecolor='#D4AF37', linewidth=2.5
    )
    ax.add_patch(center)
    ax.text(0.50, 0.53, "PUSAT KEDAULATAN DATA", ha='center', va='center', color='#FDE047', fontsize=8.5, fontweight='bold')
    ax.text(0.50, 0.47, "DEWAN RI (SPONSOR)", ha='center', va='center', color='white', fontsize=11, fontweight='bold')
    ax.text(0.50, 0.41, "& HUB RESMI DARABARU", ha='center', va='center', color='#93C5FD', fontsize=8.5, fontweight='bold')

    actors = [
        {
            "name": "WARGA & KONSTITUEN",
            "desc": "Terkunci: Akses rujukan Puskesmas cepat, sembako subsidi warung, dan tombol SOS darurat.",
            "color": "#DC2626", "bg": "#FEF2F2",
            "x": 0.04, "y": 0.65, "w": 0.31, "h": 0.24,
            "c_from": (0.35, 0.54), "c_to": (0.33, 0.68)
        },
        {
            "name": "WARUNG KELONTONG RW",
            "desc": "Terkunci: Omzet naik 300% dari voucher pangan digital. Otomatis jadi posko pemenangan organik.",
            "color": "#D97706", "bg": "#FFFBEB",
            "x": 0.65, "y": 0.65, "w": 0.31, "h": 0.24,
            "c_from": (0.65, 0.54), "c_to": (0.67, 0.68)
        },
        {
            "name": "IBU POSYANDU & RELAWAN MBG",
            "desc": "Terkunci: Pekerjaan administrasi beres instan + insentif resmi validasi keluarga Rp 1.000/KK.",
            "color": "#059669", "bg": "#ECFDF5",
            "x": 0.04, "y": 0.08, "w": 0.31, "h": 0.24,
            "c_from": (0.35, 0.42), "c_to": (0.33, 0.28)
        },
        {
            "name": "LURAH, PUSKESMAS & APARAT",
            "desc": "Terkunci: Data stunting, kemiskinan, & kamtibmas beres untuk laporan kinerja cemerlang ke Walikota.",
            "color": "#4F46E5", "bg": "#EEF2FF",
            "x": 0.65, "y": 0.08, "w": 0.31, "h": 0.24,
            "c_from": (0.65, 0.42), "c_to": (0.67, 0.28)
        }
    ]

    for a in actors:
        box = patches.FancyBboxPatch(
            (a["x"], a["y"]), a["w"], a["h"],
            boxstyle="round,pad=0.015,rounding_size=0.03",
            facecolor=a["bg"], edgecolor=a["color"], linewidth=1.5
        )
        ax.add_patch(box)
        ax.text(a["x"] + a["w"]/2, a["y"] + a["h"] - 0.05, a["name"],
                ha='center', va='center', color=a["color"], fontsize=9, fontweight='bold')
        ax.plot([a["x"] + 0.02, a["x"] + a["w"] - 0.02], [a["y"] + a["h"] - 0.085, a["y"] + a["h"] - 0.085],
                color=a["color"], alpha=0.3, linewidth=1)
        ax.text(a["x"] + a["w"]/2, a["y"] + a["h"]/2 - 0.025, a["desc"],
                ha='center', va='center', color='#1E293B', fontsize=7.8)

        # Bidirectional lock arrows
        ax.annotate('', xy=a["c_to"], xytext=a["c_from"],
                    arrowprops=dict(arrowstyle='<->', color='#1E293B', lw=1.8, mutation_scale=12))

    ax.set_title('JARING LABA-LABA KEPENTINGAN: THE MUTUAL STRATEGIC LOCK-IN',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "clean_chart_lockin.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

def create_chart_shields():
    """Wide 4-column shield cards for objection handling"""
    fig, ax = plt.subplots(figsize=(11.5, 3.8), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    shields = [
        {
            "tag": "PERISAI HUKUM (LEGAL)",
            "q": "Risiko Bawaslu / Pelanggaran?",
            "ans": "100% AMAN & LEGAL",
            "desc": "Payung resmi LPM & Yayasan Sosial.\nVoucher pangan non-tunai tertutup.\nBukan money politics / bagi tunai.",
            "color": "#16A34A", "bg": "#DCFCE7", "x": 0.03
        },
        {
            "tag": "PERISAI KEUANGAN (AUDIT)",
            "q": "Disunat Timses Lapangan?",
            "ans": "NOL PERSEN BOCOR",
            "desc": "Terenkripsi voucher digital by NIK.\nCair hanya saat serah terima barang.\nAudit pengeluaran real-time di HP.",
            "color": "#2563EB", "bg": "#DBEAFE", "x": 0.275
        },
        {
            "tag": "PERISAI WAKTU (TIMING)",
            "q": "Kenapa Harus Sekarang?",
            "ans": "KUNCI TANAH DINI",
            "desc": "Kunci urusan perut 2 tahun sebelum H.\nSaat pemilu tiba, warga berutang budi.\nBukan caleg dadakan bagi sembako.",
            "color": "#D97706", "bg": "#FEF3C7", "x": 0.520
        },
        {
            "tag": "PERISAI KEDAULATAN (IP)",
            "q": "Risiko Dibegal Caleg Lain?",
            "ans": "HAK EKSKLUSIF DAPIL",
            "desc": "Perjanjian kemitraan first-mover.\nAtribusi sponsor terpatri permanen.\nKompetitor lain hanya jadi penonton.",
            "color": "#9333EA", "bg": "#F3E8FF", "x": 0.765
        }
    ]

    card_w = 0.21
    card_h = 0.80
    y_base = 0.08

    for s in shields:
        x = s["x"]
        box = patches.FancyBboxPatch(
            (x, y_base), card_w, card_h,
            boxstyle="round,pad=0.015,rounding_size=0.03",
            facecolor=s["bg"], edgecolor=s["color"], linewidth=1.5
        )
        ax.add_patch(box)

        # Header Badge
        badge = patches.FancyBboxPatch(
            (x + 0.01, y_base + card_h - 0.12), card_w - 0.02, 0.085,
            boxstyle="round,pad=0.01,rounding_size=0.02",
            facecolor=s["color"], edgecolor="none"
        )
        ax.add_patch(badge)
        ax.text(x + card_w/2, y_base + card_h - 0.077, s["tag"],
                ha='center', va='center', color='white', fontsize=7.2, fontweight='bold')

        # Question & Answer
        ax.text(x + card_w/2, y_base + card_h - 0.20, s["q"],
                ha='center', va='center', color='#475569', fontsize=7.5, style='italic')
        ax.text(x + card_w/2, y_base + card_h - 0.31, s["ans"],
                ha='center', va='center', color=s["color"], fontsize=8.8, fontweight='bold')

        ax.plot([x + 0.015, x + card_w - 0.015], [y_base + card_h - 0.40, y_base + card_h - 0.40],
                color=s["color"], alpha=0.3, linewidth=1)

        # Description
        ax.text(x + card_w/2, y_base + card_h - 0.58, s["desc"],
                ha='center', va='center', color='#1E293B', fontsize=7.6)

    ax.set_title('4 PERISAI PROTEKSI INVESTASI: MENGANTISIPASI SELURUH KEBERATAN LAPANGAN',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "clean_chart_shields.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

if __name__ == "__main__":
    create_chart_unit_economics()
    create_chart_flywheel()
    create_chart_lockin()
    create_chart_shields()
