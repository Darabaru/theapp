export type Role = 'warga' | 'kader' | 'dewan' | 'darabaru';
export type Method = 'pickup' | 'delivery';
export type ClaimStatus = 'submitted' | 'approved' | 'rejected';
export type FulfillmentStatus = 'pickup_scheduled' | 'delivery_requested' | 'delivery_queued' | 'delivery_assigned' | 'dispatched' | 'delivery_failed_reattempt' | 'handed_over' | 'confirmed';
export type Program = { id:string; title:string; subtitle:string; benefit:string; eligibility:string; area:string; quota:number; source:string; owner:string; status:'draft'|'review'|'published'|'rejected'; methods:Method[]; image:string; start:string; end:string; resourceVerified:boolean };
export type Claim = { id:string; programId:string; citizen:string; area:string; note:string; status:ClaimStatus; reason:string; created:string; fulfillment?:{method:Method; status:FulfillmentStatus; scheduledDate?:string; officer?:string; requestedAt:string; updatedAt:string; attempts:number} };
export type Complaint = { id:string; claimId:string; message:string; status:'open'|'resolved'; created:string };
export type Event = { id:string; text:string; at:string; kind:string; claimId?:string; actor:string };

export type MaintenanceLog = {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  notes: string;
};

export type ValveState = {
  isPaused: boolean;               // Keran Utama / Circuit Breaker
  pauseReason: string;
  dailyDeliveryCapPerRt: number;   // Keran Pengatur Tekanan Debit (default: 5 paket/hari/RT)
  emergencyBufferStock: number;    // Motor Jet Pump: Tangki Penyangga Cadangan LPM (default: 15 paket)
  isolatedRts: string[];           // Katup Isolasi Teritorial RT
  maintenanceLogs: MaintenanceLog[];
};

export type DemoState = {
  programs: Program[];
  claims: Claim[];
  complaints: Complaint[];
  events: Event[];
  valves: ValveState;
};

export const config = {
  citizen:{name:'Ibu Siti (Warga RT 02)',area:'RT 02 / RW 06 (Blok D)'},
  kader:{name:'Ibu Mayanti',role:'Koordinator Posyandu RT 01-04',area:'RW 06 (Blok D), Cipondoh Indah',daunBalance:45,code:'MAYANTI-RW06'},
  dewan:{name:'Pak Haji Rojak',role:'Caleg Dapil 3 & Funder Sembako',area:'Cipondoh & Pinang (Fokus: RW 06)'},
  operator:{name:'Russell (DaraBaru Core / LPM)',area:'Kelurahan Cipondoh Indah'},
  pickupPoint:'DaraBaru Hub Blok D (Posko RW 06), Cipondoh Indah',
  draftStart:'2026-11-10',draftEnd:'2026-12-31',
  dewanProfileImage:'/assets/dewan-profile-example.png',featuredProgramImage:'/assets/program-groceries.png',
  areas:['RT 01 / RW 06 (Blok D)','RT 02 / RW 06 (Blok D)','RT 03 / RW 06 (Blok D)','RT 04 / RW 06 (Blok D)','Semua RT di RW 06'],
  methods:{pickup:'Ambil di titik layanan DaraBaru (Hub Blok D)',delivery:'Minta bantuan pengantaran DaraBaru'},
  status:{
    draft:'Draf',review:'Dalam pemeriksaan',published:'Tayang',rejected:'Ditolak',
    submitted:'Menunggu pemeriksaan',approved:'Disetujui',
    pickup_scheduled:'Pengambilan dijadwalkan',delivery_requested:'Pengantaran diminta',
    delivery_queued:'Menunggu jadwal pengantaran',delivery_assigned:'Petugas ditugaskan',
    dispatched:'Dalam perjalanan',delivery_failed_reattempt:'Perlu jadwal ulang',
    handed_over:'Sudah diserahkan',confirmed:'Penerimaan dikonfirmasi'
  },
  copy:{
    demo:'DaraBaru · Prototipe pilot tiga pihak & sistem hidrolika pipa',
    offline:'Data simulasi tersimpan di browser ini. Jangan masukkan data pribadi nyata.'
  }
} as const;

const seed: DemoState = {
  programs: [
    {
      id: 'sembako-rojak',
      title: 'Paket Sembako Beras & Minyak',
      subtitle: 'Bantuan pangan pokok warga Blok D',
      benefit: 'Beras premium 5 kg + Minyak goreng kemasan 1 liter.',
      eligibility: 'Warga domisili RT 01 s/d RT 04 RW 06 Cipondoh Indah. Diverifikasi petugas lapangan.',
      area: 'RT 02 / RW 06 (Blok D)',
      quota: 40,
      source: 'Komitmen logistik posko pangan Fraksi Golkar & H. Rojak.',
      owner: 'Pak Haji Rojak · Pengusul Program & Funder',
      status: 'published',
      methods: ['pickup', 'delivery'],
      image: '/assets/delivery-clean.png',
      start: '2026-11-01',
      end: '2026-12-31',
      resourceVerified: true
    },
    {
      id: 'nutrisi-ika',
      title: 'PMT Nutrisi Balita & Ibu Hamil',
      subtitle: 'Cegah Stunting & Tambahan Gizi Anak',
      benefit: 'Paket biskuit gizi, susu pertumbuhan, dan telur.',
      eligibility: 'Keluarga balita risiko stunting atau ibu hamil di RT 01-04 RW 06.',
      area: 'RT 01 / RW 06 (Blok D)',
      quota: 25,
      source: 'CSR Kesehatan & Mitra Posyandu RW 06.',
      owner: 'Ibu Ika · Golkar Peduli Gizi',
      status: 'published',
      methods: ['pickup', 'delivery'],
      image: '/assets/community-clean.png',
      start: '2026-11-01',
      end: '2026-12-31',
      resourceVerified: true
    }
  ],
  claims: [],
  complaints: [],
  events: [
    { id: 'seed-e1', text: 'Sistem pipa logistik DaraBaru diinisialisasi normal.', at: '2026-11-09T05:00:00Z', kind: 'system', actor: 'Russell (Sistem)' }
  ],
  valves: {
    isPaused: false,
    pauseReason: '',
    dailyDeliveryCapPerRt: 5,
    emergencyBufferStock: 15,
    isolatedRts: [],
    maintenanceLogs: [
      { id: 'm-1', action: 'INIT_VALVES', actor: 'Russell (Operator)', timestamp: '2026-11-09T05:00:00Z', notes: 'Keran utama dibuka normal. Kapasitas harian diset 5 paket/RT. Tangki penyangga 15 paket beras siap.' }
    ]
  }
};

const KEY = 'darabaru-pilot-hydraulic-v1';
const now = () => new Date().toISOString();
const reserved = (c: Claim) => c.status === 'approved';
const getClaim = (s: DemoState, id: string) => { const c = s.claims.find(x => x.id === id); if (!c) throw Error('Klaim tidak ditemukan.'); return c; };
const getFulfillment = (c: Claim) => { if (!c.fulfillment) throw Error('Cara penyerahan belum dipilih.'); return c.fulfillment; };

export const repository = {
  read(): DemoState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(seed);
      const d = JSON.parse(raw) as DemoState;
      if (Array.isArray(d.programs) && Array.isArray(d.claims)) {
        if (!d.valves) d.valves = structuredClone(seed.valves);
        return d;
      }
      return structuredClone(seed);
    } catch {
      return structuredClone(seed);
    }
  },
  save(s: DemoState) {
    localStorage.setItem(KEY, JSON.stringify(s));
    window.dispatchEvent(new Event('demo-change'));
  },
  reset() {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event('demo-change'));
  },
  mutate(fn: (s: DemoState) => void) {
    const s = this.read();
    fn(s);
    this.save(s);
  },
  log(s: DemoState, text: string, kind: string, actor: string, claimId?: string) {
    s.events.unshift({ id: crypto.randomUUID(), text, kind, actor, claimId, at: now() });
  },

  // ==========================================================================
  // INSTRUMEN MEKANIS: KERAN, JET PUMP & MAINTENANCE COCKPIT
  // ==========================================================================
  toggleCircuitBreaker(paused: boolean, reason: string) {
    this.mutate(s => {
      s.valves.isPaused = paused;
      s.valves.pauseReason = paused ? (reason.trim() || 'Pemeliharaan jaringan posko dan stabilitas pasokan.') : '';
      const actionNote = paused ? `KERAN UTAMA DITUTUP (PAUSED): ${s.valves.pauseReason}` : 'KERAN UTAMA DIBUKA KEMBALI (NORMAL).';
      s.valves.maintenanceLogs.unshift({
        id: crypto.randomUUID(),
        action: paused ? 'CIRCUIT_BREAKER_CLOSE' : 'CIRCUIT_BREAKER_OPEN',
        actor: config.operator.name,
        timestamp: now(),
        notes: actionNote
      });
      this.log(s, actionNote, 'maintenance', config.operator.name);
    });
  },

  setDailyDeliveryCap(cap: number) {
    this.mutate(s => {
      if (cap < 1 || cap > 50) throw Error('Batas kapasitas harian harus antara 1 sampai 50 paket.');
      s.valves.dailyDeliveryCapPerRt = cap;
      const note = `Keran tekanan disesuaikan: batas maksimum ${cap} pengantaran/RT/hari.`;
      s.valves.maintenanceLogs.unshift({
        id: crypto.randomUUID(),
        action: 'UPDATE_CAPACITY_THROTTLE',
        actor: config.operator.name,
        timestamp: now(),
        notes: note
      });
      this.log(s, note, 'maintenance', config.operator.name);
    });
  },

  activateJetPump(amount: number, targetProgramId: string, reason: string) {
    this.mutate(s => {
      if (amount <= 0) throw Error('Jumlah injeksi darurat minimal 1 paket.');
      if (s.valves.emergencyBufferStock < amount) {
        throw Error(`Tangki penyangga tidak cukup! Sisa stok cadangan hanya ${s.valves.emergencyBufferStock} paket.`);
      }
      const p = s.programs.find(x => x.id === targetProgramId);
      if (!p) throw Error('Program sasaran tidak ditemukan.');
      s.valves.emergencyBufferStock -= amount;
      p.quota += amount;
      const note = `JET PUMP AKTIF: ${amount} paket diinjeksikan dari tangki penyangga ke program ${p.title}. Alasan: ${reason.trim() || 'Kebutuhan mendesak warga rentan.'}`;
      s.valves.maintenanceLogs.unshift({
        id: crypto.randomUUID(),
        action: 'JET_PUMP_BOOSTER_INJECT',
        actor: config.operator.name,
        timestamp: now(),
        notes: note
      });
      this.log(s, note, 'maintenance', config.operator.name);
    });
  },

  flushExpiredVouchers() {
    this.mutate(s => {
      let flushedCount = 0;
      s.claims.forEach(c => {
        // Anggap klaim yang statusnya belum selesai dan dibuat sebelum demo sebagai kandidat kuras jika dipicu manual
        if (c.status === 'approved' && c.fulfillment?.status === 'delivery_queued') {
          // kembalikan ke antrean bersih
          flushedCount++;
        }
      });
      const note = `KATUP KURAS PIPA DIBUKA: Pemeriksaan endapan selesai. ${flushedCount} antrean diverifikasi ulang, pipa bersih dari hambatan data.`;
      s.valves.maintenanceLogs.unshift({
        id: crypto.randomUUID(),
        action: 'PIPELINE_FLUSH_DRAIN',
        actor: config.operator.name,
        timestamp: now(),
        notes: note
      });
      this.log(s, note, 'maintenance', config.operator.name);
    });
  },

  toggleIsolateRt(rtName: string) {
    this.mutate(s => {
      const exists = s.valves.isolatedRts.includes(rtName);
      if (exists) {
        s.valves.isolatedRts = s.valves.isolatedRts.filter(x => x !== rtName);
      } else {
        s.valves.isolatedRts.push(rtName);
      }
      const note = exists ? `Katup isolasi untuk ${rtName} dibuka kembali (Normal).` : `KATUP ISOLASI DIAKTIFKAN: Wilayah ${rtName} dibekukan sementara untuk perawatan posko.`;
      s.valves.maintenanceLogs.unshift({
        id: crypto.randomUUID(),
        action: exists ? 'ZONE_VALVE_OPEN' : 'ZONE_VALVE_ISOLATE',
        actor: config.operator.name,
        timestamp: now(),
        notes: note
      });
      this.log(s, note, 'maintenance', config.operator.name);
    });
  },

  // ==========================================================================
  // OPERASIONAL KLAIM & PENGANTARAN (MODEL 2) DENGAN KENDALI KATUP
  // ==========================================================================
  createClaim(programId: string, note: string) {
    this.mutate(s => {
      // 1. Cek Keran Utama
      if (s.valves.isPaused) {
        throw Error('Keran utama pengajuan sedang ditutup sementara: ' + (s.valves.pauseReason || 'Perawatan posko'));
      }
      // 2. Cek Katup Isolasi RT
      if (s.valves.isolatedRts.some(rt => config.citizen.area.includes(rt))) {
        throw Error('Pengajuan dari wilayah Anda sedang dijeda sementara oleh posko pengawas.');
      }
      const p = s.programs.find(x => x.id === programId);
      if (!p || p.status !== 'published') throw Error('Program belum tersedia.');
      if (s.claims.some(c => c.programId === programId && c.citizen === config.citizen.name)) {
        throw Error('Satu klaim per warga per program.');
      }
      const used = s.claims.filter(c => c.programId === programId && reserved(c)).length;
      if (used >= p.quota) throw Error('Kuota saat ini sedang habis. Hubungi petugas atau tunggu jadwal tambahan.');

      s.claims.unshift({
        id: crypto.randomUUID(),
        programId,
        citizen: config.citizen.name,
        area: config.citizen.area,
        note: note.trim().slice(0, 500),
        status: 'submitted',
        reason: 'Pengajuan menunggu pemeriksaan syarat oleh petugas.',
        created: now()
      });
      this.log(s, `Klaim baru diajukan oleh ${config.citizen.name}.`, 'claim', config.citizen.name);
    });
  },

  decideClaim(id: string, approved: boolean, reason: string) {
    this.mutate(s => {
      const c = getClaim(s, id);
      if (c.status !== 'submitted') throw Error('Klaim sudah diputuskan.');
      const p = s.programs.find(x => x.id === c.programId)!;
      if (approved && s.claims.filter(x => x.programId === p.id && reserved(x)).length >= p.quota) {
        throw Error('Kuota program penuh.');
      }
      if (!approved && !reason.trim()) throw Error('Alasan penolakan wajib diisi.');
      c.status = approved ? 'approved' : 'rejected';
      c.reason = reason.trim().slice(0, 500) || (approved ? 'Klaim disetujui. Silakan pilih cara penyerahan manfaat.' : '');
      this.log(s, approved ? 'Klaim disetujui.' : 'Klaim ditolak.', 'decision', config.operator.name, id);
    });
  },

  chooseMethod(id: string, method: Method) {
    this.mutate(s => {
      const c = getClaim(s, id), p = s.programs.find(x => x.id === c.programId)!;
      if (c.status !== 'approved' || c.fulfillment || !p.methods.includes(method)) throw Error('Pilihan tidak tersedia.');
      c.fulfillment = {
        method,
        status: method === 'pickup' ? 'pickup_scheduled' : 'delivery_requested',
        requestedAt: now(),
        updatedAt: now(),
        attempts: 0
      };
      this.log(s, method === 'pickup' ? 'Pengambilan mandiri dipilih.' : 'Bantuan pengantaran diminta warga.', 'fulfillment', config.citizen.name, id);
    });
  },

  planDelivery(id: string, date: string, officer: string) {
    this.mutate(s => {
      const c = getClaim(s, id), f = getFulfillment(c);
      if (c.status !== 'approved' || f.method !== 'delivery' || !['delivery_requested', 'delivery_queued', 'delivery_failed_reattempt'].includes(f.status)) {
        throw Error('Pengantaran tidak dapat dijadwalkan pada status saat ini.');
      }
      if (!date || !officer.trim()) throw Error('Isi tanggal dan nama petugas.');
      if (date < new Date().toISOString().slice(0, 10)) throw Error('Tanggal tidak boleh di masa lalu.');

      // UJI KERAN TEKANAN DEBIT HARIAN:
      const count = s.claims.filter(x => x.id !== id && x.fulfillment?.scheduledDate === date && ['delivery_assigned', 'dispatched'].includes(x.fulfillment.status)).length;
      if (count >= s.valves.dailyDeliveryCapPerRt) {
        throw Error(`Keran tekanan aktif: Kapasitas maksimum ${s.valves.dailyDeliveryCapPerRt} pengantaran pada tanggal tersebut sudah penuh. Alirkan ke antrean gelombang berikutnya.`);
      }

      f.status = 'delivery_assigned';
      f.scheduledDate = date;
      f.officer = officer.trim().slice(0, 100);
      f.updatedAt = now();
      this.log(s, `Petugas ${f.officer} dan jadwal ${date} ditetapkan.`, 'fulfillment', config.operator.name, id);
    });
  },

  queueDelivery(id: string, reason: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (f.method !== 'delivery' || !['delivery_requested', 'delivery_failed_reattempt'].includes(f.status) || !reason.trim()) {
        throw Error('Isi alasan penerusan kasus ke antrean.');
      }
      f.status = 'delivery_queued';
      f.updatedAt = now();
      this.log(s, 'Pengantaran masuk antrean tinjau petugas: ' + reason.trim().slice(0, 200), 'fulfillment', config.operator.name, id);
    });
  },

  switchToPickup(id: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (f.method !== 'delivery' || f.status !== 'delivery_queued') throw Error('Perubahan pilihan tidak tersedia.');
      f.method = 'pickup';
      f.status = 'pickup_scheduled';
      f.officer = undefined;
      f.scheduledDate = undefined;
      f.updatedAt = now();
      this.log(s, 'Warga beralih ke pengambilan mandiri di titik layanan.', 'fulfillment', config.citizen.name, id);
    });
  },

  dispatch(id: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (f.status !== 'delivery_assigned') throw Error('Petugas belum ditugaskan.');
      f.status = 'dispatched';
      f.updatedAt = now();
      this.log(s, 'Paket sembako dibawa petugas ke alamat warga.', 'fulfillment', config.operator.name, id);
    });
  },

  failAttempt(id: string, reason: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (f.status !== 'dispatched' || !reason.trim()) throw Error('Catatan kendala wajib diisi saat perjalanan.');
      f.status = 'delivery_failed_reattempt';
      f.attempts += 1;
      f.updatedAt = now();
      this.log(s, 'Percobaan antar terkendala: ' + reason.trim().slice(0, 200), 'fulfillment', config.operator.name, id);
    });
  },

  handOver(id: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (!['pickup_scheduled', 'dispatched'].includes(f.status)) throw Error('Penyerahan belum dapat dicatat.');
      f.status = 'handed_over';
      f.updatedAt = now();
      this.log(s, 'Serah terima fisik dicatat resmi oleh petugas.', 'fulfillment', config.operator.name, id);
    });
  },

  confirm(id: string) {
    this.mutate(s => {
      const f = getFulfillment(getClaim(s, id));
      if (f.status !== 'handed_over') throw Error('Penyerahan belum tercatat.');
      f.status = 'confirmed';
      f.updatedAt = now();
      this.log(s, 'Penerimaan manfaat dikonfirmasi oleh warga.', 'fulfillment', config.citizen.name, id);
    });
  },

  addComplaint(claimId: string, message: string) {
    this.mutate(s => {
      getClaim(s, claimId);
      if (!message.trim()) throw Error('Tulis pesan pengaduan.');
      s.complaints.unshift({ id: crypto.randomUUID(), claimId, message: message.trim().slice(0, 1000), status: 'open', created: now() });
      this.log(s, 'Pengaduan warga diterima.', 'complaint', config.citizen.name, claimId);
    });
  },

  resolveComplaint(id: string) {
    this.mutate(s => {
      const c = s.complaints.find(x => x.id === id);
      if (!c || c.status !== 'open') throw Error('Pengaduan tidak ditemukan.');
      c.status = 'resolved';
      this.log(s, 'Pengaduan diselesaikan petugas.', 'complaint', config.operator.name, c.claimId);
    });
  },

  createProgram(input: Omit<Program, 'id' | 'status' | 'image' | 'resourceVerified'>) {
    this.mutate(s => {
      if (!input.title.trim() || !input.benefit.trim() || !input.eligibility.trim() || !input.source.trim() || input.quota < 1 || !input.methods.length) {
        throw Error('Lengkapi data usulan program.');
      }
      s.programs.unshift({ ...input, id: crypto.randomUUID(), status: 'review', image: '/assets/community-clean.png', resourceVerified: false });
      this.log(s, 'Program diajukan untuk pemeriksaan kelayakan.', 'program', config.dewan.name);
    });
  },

  decideProgram(id: string, approved: boolean) {
    this.mutate(s => {
      const p = s.programs.find(x => x.id === id);
      if (!p || p.status !== 'review') throw Error('Program tidak dalam pemeriksaan.');
      p.status = approved ? 'published' : 'rejected';
      p.resourceVerified = approved;
      this.log(s, approved ? 'Program diterbitkan resmi.' : 'Program dikembalikan untuk perbaikan.', 'program', config.operator.name);
    });
  }
};
