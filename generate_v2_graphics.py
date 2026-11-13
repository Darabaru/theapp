import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches
import numpy as np

img_dir = r"E:\darabaru\pitch_assets"
os.makedirs(img_dir, exist_ok=True)

plt.style.use('default')
plt.rcParams['font.sans-serif'] = 'Arial'
plt.rcParams['font.family'] = 'sans-serif'

# -------------------------------------------------------------
# GRAPHIC 1: APP ECOSYSTEM MAP (SIAPA YANG TERHUBUNG)
# -------------------------------------------------------------
def generate_ecosystem_map():
    fig, ax = plt.subplots(figsize=(11, 5.0), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    # Center Hub: DARABARU SUPERAPP
    center = patches.FancyBboxPatch(
        (0.36, 0.35), 0.28, 0.30,
        boxstyle="round,pad=0.02,rounding_size=0.04",
        facecolor='#0F172A', edgecolor='#2563EB', linewidth=2.5
    )
    ax.add_patch(center)
    ax.text(0.50, 0.55, "THE OPERATING SYSTEM", ha='center', va='center', color='#93C5FD', fontsize=8.5, fontweight='bold')
    ax.text(0.50, 0.49, "APLIKASI DARABARU", ha='center', va='center', color='white', fontsize=12, fontweight='bold')
    ax.text(0.50, 0.43, "Satu Pintu Layanan Warga", ha='center', va='center', color='#FDE047', fontsize=8.5)
    ax.text(0.50, 0.38, "(Tiket • Voucher • SOS • Pasar)", ha='center', va='center', color='#94A3B8', fontsize=7.5)

    actors = [
        {
            "role": "KONSUMEN UTAMA",
            "title": "WARGA & KELUARGA",
            "desc": "Menggunakan aplikasi untuk tebus sembako murah, ambil tiket surat pengantar, antrean layanan, dan tombol SOS darurat.",
            "color": "#DC2626", "bg": "#FEF2F2",
            "x": 0.04, "y": 0.65, "w": 0.30, "h": 0.26,
            "c_from": (0.36, 0.54), "c_to": (0.34, 0.70)
        },
        {
            "role": "MERCHANT PENUKAR",
            "title": "WARUNG SEMBAKO RW",
            "desc": "Menerima pencairan voucher digital warga. Omzet naik drastis, kepastian pasar, dan uang masuk langsung ke rekening.",
            "color": "#D97706", "bg": "#FFFBEB",
            "x": 0.66, "y": 0.65, "w": 0.30, "h": 0.26,
            "c_from": (0.64, 0.54), "c_to": (0.66, 0.70)
        },
        {
            "role": "OPERATOR VERIFIKASI",
            "title": "KADER & PENGURUS RT/RW",
            "desc": "Memvalidasi tiket warga, approval surat digital, dan memastikan penerima bantuan adalah warga yang tepat sasaran.",
            "color": "#059669", "bg": "#ECFDF5",
            "x": 0.04, "y": 0.08, "w": 0.30, "h": 0.26,
            "c_from": (0.36, 0.44), "c_to": (0.34, 0.26)
        },
        {
            "role": "INVESTOR & SPONSOR",
            "title": "DEWAN RI (SPONSOR)",
            "desc": "Menyuntikkan program bantuan terarah. Memegang dashboard NIK, atribusi branding permanen, dan direct channel ke HP warga.",
            "color": "#4F46E5", "bg": "#EEF2FF",
            "x": 0.66, "y": 0.08, "w": 0.30, "h": 0.26,
            "c_from": (0.64, 0.44), "c_to": (0.66, 0.26)
        }
    ]

    for a in actors:
        box = patches.FancyBboxPatch(
            (a["x"], a["y"]), a["w"], a["h"],
            boxstyle="round,pad=0.015,rounding_size=0.03",
            facecolor=a["bg"], edgecolor=a["color"], linewidth=1.5
        )
        ax.add_patch(box)

        # Role badge
        rbadge = patches.FancyBboxPatch(
            (a["x"] + 0.01, a["y"] + a["h"] - 0.065), a["w"] - 0.02, 0.05,
            boxstyle="round,pad=0.005,rounding_size=0.015",
            facecolor=a["color"], edgecolor="none"
        )
        ax.add_patch(rbadge)
        ax.text(a["x"] + a["w"]/2, a["y"] + a["h"] - 0.04, a["role"],
                ha='center', va='center', color='white', fontsize=7, fontweight='bold')

        # Title
        ax.text(a["x"] + a["w"]/2, a["y"] + a["h"] - 0.105, a["title"],
                ha='center', va='center', color='#0F172A', fontsize=9.5, fontweight='bold')

        # Separator line
        ax.plot([a["x"] + 0.015, a["x"] + a["w"] - 0.015], [a["y"] + a["h"] - 0.135, a["y"] + a["h"] - 0.135],
                color=a["color"], alpha=0.3, linewidth=1)

        # Desc
        ax.text(a["x"] + a["w"]/2, a["y"] + a["h"]/2 - 0.03, a["desc"],
                ha='center', va='center', color='#334155', fontsize=7.5)

        # Connector
        ax.annotate('', xy=a["c_to"], xytext=a["c_from"],
                    arrowprops=dict(arrowstyle='<->', color='#1E293B', lw=1.8, mutation_scale=12))

    ax.set_title('PETA EKOSISTEM DARABARU: BAGAIMANA APLIKASI MENGHUBUNGKAN SELURUH AKTOR',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "v2_ecosystem_map.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

# -------------------------------------------------------------
# GRAPHIC 2: CARA KERJA SISTEM (TIKET & CLOSED-LOOP VOUCHER)
# -------------------------------------------------------------
def generate_workflow_voucher():
    fig, ax = plt.subplots(figsize=(11.5, 4.2), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    steps = [
        {
            "tag": "LANGKAH 1",
            "title": "Injeksi Program Sponsor",
            "desc": "Dana sponsor dialokasikan menjadi saldo program bantuan resmi di sistem (bukan uang cash fisik).",
            "theme": "#1E3A8A", "bg": "#EFF6FF", "x": 0.04
        },
        {
            "tag": "LANGKAH 2",
            "title": "Penerbitan E-Voucher NIK",
            "desc": "Warga menerima tiket / voucher sembako digital ber-QR code unik yang terkunci ke NIK masing-masing.",
            "theme": "#0284C7", "bg": "#F0F9FF", "x": 0.285
        },
        {
            "tag": "LANGKAH 3",
            "title": "Penebusan di Warung RW",
            "desc": "Warga datang ke warung mitra RW, tunjukkan QR voucher. Warung scan dan serahkan barang fisik.",
            "theme": "#D97706", "bg": "#FFFBEB", "x": 0.530
        },
        {
            "tag": "LANGKAH 4",
            "title": "Verifikasi & Data Terkunci",
            "desc": "Sistem validasi foto serah terima. Dana otomatis masuk ke kasir warung, data pemilih terkunci di sponsor.",
            "theme": "#059669", "bg": "#ECFDF5", "x": 0.775
        }
    ]

    card_w = 0.21
    card_h = 0.82
    y_base = 0.08

    for i, s in enumerate(steps):
        x = s["x"]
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

        # Desc
        ax.text(x + card_w/2, y_base + card_h - 0.50, s["desc"],
                ha='center', va='center', color='#334155', fontsize=8)

        # Connector Arrow
        if i < len(steps) - 1:
            ax.annotate('', xy=(x + card_w + 0.03, 0.50), xytext=(x + card_w + 0.005, 0.50),
                        arrowprops=dict(facecolor='#64748B', edgecolor='none', width=2, headwidth=6, headlength=6))

    ax.set_title('CARA KERJA SISTEM: DARI INJEKSI MODAL HINGGA DATA KONSTITUEN TERVERIFIKASI',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "v2_workflow_voucher.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

# -------------------------------------------------------------
# GRAPHIC 3: MENGAPA RAKYAT WAJIB DOWNLOAD (THE GATEWAY LOCK)
# -------------------------------------------------------------
def generate_gateway_lock():
    fig, ax = plt.subplots(figsize=(11, 4.8), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.axis('off')

    use_cases = [
        {
            "icon_title": "1. PENEBUSAN SEMBAKO MURAH",
            "hook": "Kupon & Voucher Subsidi Pangan",
            "desc": "Warga tidak bisa tebus beras/minyak murah pakai KTP fisik. WAJIB tunjukkan barcode tiket di aplikasi DaraBaru.",
            "color": "#DC2626", "bg": "#FEF2F2", "x": 0.04, "y": 0.52
        },
        {
            "icon_title": "2. SURAT & PENGANTAR LINGKUNGAN",
            "hook": "Layanan Administrasi RT/RW Cepat",
            "desc": "Mau minta surat pengantar domisili, izin usaha mikro, atau rujukan? Antrean dan draf WAJIB lewat tiket aplikasi.",
            "color": "#2563EB", "bg": "#EFF6FF", "x": 0.52, "y": 0.52
        },
        {
            "icon_title": "3. TOMBOL DARURAT SOS & AMBULANS",
            "hook": "Proteksi Keamanan & Lansia 24 Jam",
            "desc": "Keluarga lansia dan warga wajib punya tombol SOS di HP. 1-Klik panggil satgas RT, Polsek, & ambulans Siaga 112.",
            "color": "#D97706", "bg": "#FFFBEB", "x": 0.04, "y": 0.06
        },
        {
            "icon_title": "4. PASAR UMKM & PELATIHAN KERJA",
            "hook": "Pemberdayaan Ekonomi Pemuda RW",
            "desc": "Info lowongan kerja lokal, pelatihan teknologi, dan jualan produk UMKM warga hanya diakses via aplikasi.",
            "color": "#059669", "bg": "#ECFDF5", "x": 0.52, "y": 0.06
        }
    ]

    card_w = 0.44
    card_h = 0.40

    for u in use_cases:
        box = patches.FancyBboxPatch(
            (u["x"], u["y"]), card_w, card_h,
            boxstyle="round,pad=0.015,rounding_size=0.03",
            facecolor=u["bg"], edgecolor=u["color"], linewidth=1.5
        )
        ax.add_patch(box)

        # Header Badge
        badge = patches.FancyBboxPatch(
            (u["x"] + 0.015, u["y"] + card_h - 0.09), card_w - 0.03, 0.07,
            boxstyle="round,pad=0.005,rounding_size=0.015",
            facecolor=u["color"], edgecolor="none"
        )
        ax.add_patch(badge)
        ax.text(u["x"] + card_w/2, u["y"] + card_h - 0.055, u["icon_title"],
                ha='center', va='center', color='white', fontsize=8, fontweight='bold')

        # Hook
        ax.text(u["x"] + card_w/2, u["y"] + card_h - 0.15, u["hook"],
                ha='center', va='center', color='#0F172A', fontsize=9, fontweight='bold')

        # Separator
        ax.plot([u["x"] + 0.02, u["x"] + card_w - 0.02], [u["y"] + card_h - 0.19, u["y"] + card_h - 0.19],
                color=u["color"], alpha=0.3, linewidth=1)

        # Desc
        ax.text(u["x"] + card_w/2, u["y"] + card_h/2 - 0.07, u["desc"],
                ha='center', va='center', color='#334155', fontsize=8)

    ax.set_title('MENGAPA RAKYAT WAJIB MENGUNDUH: SEMUA URUSAN HIDUP HARUS LEWAT DARABARU',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "v2_gateway_lock.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

# -------------------------------------------------------------
# GRAPHIC 4: UNIT ECONOMICS & RETURN ON CAPITAL
# -------------------------------------------------------------
def generate_economics_chart():
    fig, ax = plt.subplots(figsize=(11, 4.4), dpi=300)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')

    metrics = [
        'Biaya Akuisisi per Suara (CAC)',
        'Tingkat Kebocoran Dana Finansial',
        'Retensi / Keaktifan Pengguna Warga',
        'Validitas Database Pemilih (NIK/WA)'
    ]
    
    conv_scores = [85, 60, 5, 0]
    dara_scores = [12, 0, 95, 100]

    y = np.arange(len(metrics))
    bar_height = 0.30

    rects_conv = ax.barh(y + bar_height/2 + 0.02, conv_scores, bar_height,
                         label='Model Konvensional (Bakar Uang Timses & Baliho)',
                         color='#EF4444', edgecolor='#B91C1C', linewidth=1)
    rects_dara = ax.barh(y - bar_height/2 - 0.02, dara_scores, bar_height,
                         label='Ekosistem DaraBaru (Infrastruktur Terkunci & Voucher NIK)',
                         color='#059669', edgecolor='#047857', linewidth=1)

    ax.set_yticks(y)
    ax.set_yticklabels(metrics, fontsize=10, fontweight='bold', color='#1E293B')
    ax.invert_yaxis()
    ax.set_xlim(0, 125)
    ax.set_xticks([])

    for spine in ['top', 'right', 'bottom', 'left']:
        ax.spines[spine].set_visible(False)

    labels_conv = [
        'Rp 150.000 - Rp 250.000 / Suara',
        '40% - 60% Disunat Timses Lapangan',
        '5% (Pemilih Lupa Pasca Pencoblosan)',
        '0 Baris Data (Klaim Sepihak Timses)'
    ]
    labels_dara = [
        'Rp 15.000 / Keluarga (10x Lebih Efisien)',
        '0% Bocor (Voucher Digital Terenkripsi by NIK)',
        '95% Aktif Harian (Kebutuhan Hidup & Sembako)',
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
    ax.set_title('EFISIENSI KAPITAL: MODEL KONVENSIONAL VS EKOSISTEM DARABARU',
                 fontsize=12, fontweight='bold', color='#0F172A', pad=15)

    plt.tight_layout()
    out = os.path.join(img_dir, "v2_clean_economics.png")
    plt.savefig(out, bbox_inches='tight', dpi=300)
    plt.close()
    print("Saved:", out)

if __name__ == "__main__":
    generate_ecosystem_map()
    generate_workflow_voucher()
    generate_gateway_lock()
    generate_economics_chart()
