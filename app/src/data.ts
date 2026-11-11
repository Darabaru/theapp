export type Role = 'warga' | 'dewan' | 'darabaru';
export type Method = 'pickup' | 'delivery';
export type ClaimStatus = 'submitted' | 'approved' | 'rejected';
export type FulfillmentStatus =
  | 'pickup_scheduled'
  | 'delivery_requested'
  | 'delivery_queued'
  | 'delivery_assigned'
  | 'dispatched'
  | 'delivery_failed_reattempt'
  | 'handed_over'
  | 'confirmed';

export type Program = {
  id: string;
  title: string;
  benefit: string;
  eligibility: string;
  area: string;
  quota: number;
  source: string;
  owner: string;
  status: 'review' | 'published' | 'rejected';
  methods: Method[];
  image: string;
};

export type Fulfillment = {
  method: Method;
  status: FulfillmentStatus;
  requestedAt: string;
  updatedAt: string;
  scheduledDate?: string;
  officer?: string;
  attempts: number;
};

export type Claim = {
  id: string;
  programId: string;
  citizen: string;
  area: string;
  note: string;
  status: ClaimStatus;
  reason: string;
  createdAt: string;
  fulfillment?: Fulfillment;
};

export type Complaint = {
  id: string;
  claimId: string;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
};

export type Activity = {
  id: string;
  claimId?: string;
  actor: string;
  action: string;
  note: string;
  at: string;
};

export type DemoState = {
  programs: Program[];
  claims: Claim[];
  complaints: Complaint[];
  activities: Activity[];
};

export const config = {
  citizen: { name: 'Warga Contoh', area: 'RW 06, Cipondoh Indah' },
  dewan: { name: 'Pengusul Contoh' },
  operator: { name: 'Petugas DaraBaru' },
  pickupPoint: 'Titik layanan DaraBaru (lokasi simulasi)',
  dailyDeliveryCapacity: 10,
  methods: {
    pickup: 'Ambil di titik layanan DaraBaru',
    delivery: 'Minta bantuan pengantaran'
  },
  copy: {
    demo: 'DaraBaru · Prototipe pilot tiga pihak',
    offline: 'Data simulasi tersimpan di browser ini. Jangan masukkan data pribadi nyata.'
  },
  status: {
    review: 'Dalam pemeriksaan',
    published: 'Tayang',
    rejected: 'Ditolak',
    submitted: 'Menunggu pemeriksaan',
    approved: 'Disetujui',
    pickup_scheduled: 'Pengambilan dipilih',
    delivery_requested: 'Pengantaran diminta',
    delivery_queued: 'Menunggu jadwal',
    delivery_assigned: 'Petugas ditugaskan',
    dispatched: 'Dalam perjalanan',
    delivery_failed_reattempt: 'Perlu jadwal ulang',
    handed_over: 'Serah terima tercatat',
    confirmed: 'Diterima warga'
  }
} as const;

const seed: DemoState = {
  programs: [{
    id: 'paket-contoh',
    title: 'Paket Kebutuhan Keluarga',
    benefit: 'Satu paket kebutuhan pokok contoh.',
    eligibility: 'Warga wilayah layanan sesuai kriteria program yang diumumkan. Petugas DaraBaru memeriksa pengajuan.',
    area: config.citizen.area,
    quota: 100,
    source: 'Sumber daya simulasi. Bukti penerimaan diperlukan sebelum program nyata.',
    owner: config.dewan.name,
    status: 'published',
    methods: ['pickup', 'delivery'],
    image: '/assets/delivery-clean.png'
  }],
  claims: [],
  complaints: [],
  activities: []
};

const KEY = 'darabaru-pilot-model2-v2';
const now = () => new Date().toISOString();
const localDate = () => {
  const date = new Date();
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
};
const findClaim = (state: DemoState, id: string) => {
  const claim = state.claims.find(item => item.id === id);
  if (!claim) throw Error('Klaim tidak ditemukan.');
  return claim;
};
const findFulfillment = (claim: Claim) => {
  if (!claim.fulfillment) throw Error('Cara penyerahan belum dipilih.');
  return claim.fulfillment;
};
const approvedCount = (state: DemoState, programId: string) =>
  state.claims.filter(claim => claim.programId === programId && claim.status === 'approved').length;

export const repository = {
  read(): DemoState {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(seed);
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return structuredClone(seed);
      const state = parsed as DemoState;
      if (!Array.isArray(state.programs) || !Array.isArray(state.claims) ||
          !Array.isArray(state.complaints) || !Array.isArray(state.activities)) return structuredClone(seed);
      return state;
    } catch {
      return structuredClone(seed);
    }
  },
  reset() {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new window.Event('demo-change'));
  },
  mutate(change: (state: DemoState) => void) {
    const state = this.read();
    change(state);
    localStorage.setItem(KEY, JSON.stringify(state));
    window.dispatchEvent(new window.Event('demo-change'));
  },
  record(state: DemoState, actor: string, action: string, note: string, claimId?: string) {
    state.activities.unshift({ id: crypto.randomUUID(), claimId, actor, action, note, at: now() });
  },
  createClaim(programId: string, note: string) {
    this.mutate(state => {
      const program = state.programs.find(item => item.id === programId);
      if (!program || program.status !== 'published') throw Error('Program belum tersedia.');
      if (state.claims.some(item => item.programId === programId && item.citizen === config.citizen.name))
        throw Error('Satu warga hanya dapat mengajukan satu klaim per program.');
      if (approvedCount(state, programId) >= program.quota) throw Error('Kuota program sedang penuh.');
      const claim: Claim = {
        id: crypto.randomUUID(), programId, citizen: config.citizen.name,
        area: config.citizen.area, note: note.trim().slice(0, 500),
        status: 'submitted', reason: 'Pengajuan menunggu pemeriksaan petugas.', createdAt: now()
      };
      state.claims.unshift(claim);
      this.record(state, config.citizen.name, 'claim_submitted', 'Klaim diajukan.', claim.id);
    });
  },
  decideClaim(id: string, approved: boolean, reason: string) {
    this.mutate(state => {
      const claim = findClaim(state, id);
      if (claim.status !== 'submitted') throw Error('Klaim sudah diputuskan.');
      const program = state.programs.find(item => item.id === claim.programId)!;
      if (approved && approvedCount(state, program.id) >= program.quota) throw Error('Kuota program sudah penuh.');
      if (!approved && !reason.trim()) throw Error('Alasan penolakan wajib diisi.');
      claim.status = approved ? 'approved' : 'rejected';
      claim.reason = reason.trim().slice(0, 500) || 'Klaim disetujui. Pilih cara penyerahan.';
      this.record(state, config.operator.name, approved ? 'claim_approved' : 'claim_rejected', claim.reason, id);
    });
  },
  chooseMethod(id: string, method: Method) {
    this.mutate(state => {
      const claim = findClaim(state, id);
      const program = state.programs.find(item => item.id === claim.programId)!;
      if (claim.status !== 'approved' || claim.fulfillment || !program.methods.includes(method))
        throw Error('Pilihan penyerahan tidak tersedia.');
      claim.fulfillment = {
        method, status: method === 'pickup' ? 'pickup_scheduled' : 'delivery_requested',
        requestedAt: now(), updatedAt: now(), attempts: 0
      };
      this.record(state, config.citizen.name, 'method_chosen',
        method === 'pickup' ? 'Warga memilih pengambilan.' : 'Warga meminta bantuan pengantaran.', id);
    });
  },
  queueDelivery(id: string, reason: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.method !== 'delivery' ||
          !['delivery_requested', 'delivery_failed_reattempt'].includes(fulfillment.status))
        throw Error('Permintaan ini tidak dapat dimasukkan antrean.');
      if (!reason.trim()) throw Error('Catat alasan antrean.');
      fulfillment.status = 'delivery_queued';
      fulfillment.scheduledDate = undefined;
      fulfillment.officer = undefined;
      fulfillment.updatedAt = now();
      this.record(state, config.operator.name, 'delivery_queued', reason.trim().slice(0, 200), id);
    });
  },
  planDelivery(id: string, date: string, officer: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.method !== 'delivery' ||
          !['delivery_requested', 'delivery_queued', 'delivery_failed_reattempt'].includes(fulfillment.status))
        throw Error('Pengantaran tidak dapat dijadwalkan pada tahap ini.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < localDate()) throw Error('Pilih tanggal hari ini atau setelahnya.');
      if (!officer.trim()) throw Error('Isi nama petugas contoh.');
      const used = state.claims.filter(item => item.id !== id &&
        item.fulfillment?.method === 'delivery' &&
        item.fulfillment.scheduledDate === date).length;
      if (used >= config.dailyDeliveryCapacity) throw Error('Kapasitas tanggal ini penuh. Masukkan antrean atau pilih hari lain.');
      fulfillment.status = 'delivery_assigned';
      fulfillment.scheduledDate = date;
      fulfillment.officer = officer.trim().slice(0, 100);
      fulfillment.updatedAt = now();
      this.record(state, config.operator.name, 'delivery_assigned', 'Jadwal ' + date + '; petugas ' + fulfillment.officer + '.', id);
    });
  },
  switchToPickup(id: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.method !== 'delivery' || fulfillment.status !== 'delivery_queued')
        throw Error('Perubahan pilihan hanya tersedia saat menunggu jadwal.');
      fulfillment.method = 'pickup';
      fulfillment.status = 'pickup_scheduled';
      fulfillment.scheduledDate = undefined;
      fulfillment.officer = undefined;
      fulfillment.updatedAt = now();
      this.record(state, config.citizen.name, 'method_changed', 'Warga memilih pengambilan.', id);
    });
  },
  dispatch(id: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.status !== 'delivery_assigned') throw Error('Petugas belum ditugaskan.');
      fulfillment.status = 'dispatched';
      fulfillment.updatedAt = now();
      this.record(state, config.operator.name, 'dispatched', 'Paket dalam perjalanan.', id);
    });
  },
  failAttempt(id: string, reason: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.status !== 'dispatched' || !reason.trim()) throw Error('Catat kendala pengantaran.');
      fulfillment.status = 'delivery_failed_reattempt';
      fulfillment.attempts += 1;
      fulfillment.updatedAt = now();
      this.record(state, config.operator.name, 'delivery_attempt_failed', reason.trim().slice(0, 200), id);
    });
  },
  handOver(id: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (!['pickup_scheduled', 'dispatched'].includes(fulfillment.status))
        throw Error('Penyerahan belum dapat dicatat.');
      fulfillment.status = 'handed_over';
      fulfillment.updatedAt = now();
      this.record(state, config.operator.name, 'handed_over', 'Serah terima dicatat petugas.', id);
    });
  },
  confirm(id: string) {
    this.mutate(state => {
      const fulfillment = findFulfillment(findClaim(state, id));
      if (fulfillment.status !== 'handed_over') throw Error('Serah terima belum tercatat.');
      fulfillment.status = 'confirmed';
      fulfillment.updatedAt = now();
      this.record(state, config.citizen.name, 'confirmed', 'Penerimaan dikonfirmasi warga.', id);
    });
  },
  addComplaint(claimId: string, message: string) {
    this.mutate(state => {
      findClaim(state, claimId);
      if (!message.trim()) throw Error('Tulis keluhan dahulu.');
      state.complaints.unshift({
        id: crypto.randomUUID(), claimId, message: message.trim().slice(0, 1000),
        status: 'open', createdAt: now()
      });
      this.record(state, config.citizen.name, 'complaint_opened', 'Keluhan diterima.', claimId);
    });
  },
  resolveComplaint(id: string) {
    this.mutate(state => {
      const complaint = state.complaints.find(item => item.id === id);
      if (!complaint || complaint.status !== 'open') throw Error('Keluhan sudah ditangani.');
      complaint.status = 'resolved';
      this.record(state, config.operator.name, 'complaint_resolved', 'Keluhan ditandai selesai.', complaint.claimId);
    });
  },
  createProgram(input: Omit<Program, 'id' | 'status' | 'image'>) {
    this.mutate(state => {
      if (!input.title.trim() || !input.benefit.trim() || !input.eligibility.trim() ||
          !input.source.trim() || !Number.isInteger(input.quota) || input.quota < 1 || !input.methods.length)
        throw Error('Lengkapi manfaat, syarat, kuota, sumber, dan cara penyerahan.');
      state.programs.unshift({
        ...input, id: crypto.randomUUID(), status: 'review', image: '/assets/community-clean.png'
      });
      this.record(state, config.dewan.name, 'program_submitted', 'Program diajukan untuk pemeriksaan.');
    });
  },
  decideProgram(id: string, approved: boolean) {
    this.mutate(state => {
      const program = state.programs.find(item => item.id === id);
      if (!program || program.status !== 'review') throw Error('Program tidak dalam pemeriksaan.');
      program.status = approved ? 'published' : 'rejected';
      this.record(state, config.operator.name, approved ? 'program_published' : 'program_rejected',
        'Keputusan program contoh dicatat.');
    });
  }
};
