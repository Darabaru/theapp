import React, { useState, useEffect } from 'react';
import {
  Users,
  Building2,
  Network,
  Plus,
  Search,
  Filter,
  Link2,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  ChevronRight,
  Shield,
  Briefcase,
  X
} from 'lucide-react';
import { Pagination } from './Pagination';
import { ObsidianForceGraph } from './ObsidianForceGraph';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';

export type EntityType = 'INDIVIDU' | 'ORGANISASI' | 'LEMBAGA';
export type AffinityLevel = 'LOYAL_INTI' | 'SIMPATISAN' | 'MITRA_TAKTIK' | 'SWING_POTENSIAL' | 'OPOSISI';
export type RelationType =
  | 'JEJARING_KNPI_PEMUDA'
  | 'KULTURAL_NU_PESANTREN'
  | 'ADVOKASI_HUKUM_KOMISI_III'
  | 'JARINGAN_WARUNG_EKONOMI'
  | 'KEKERABATAN_KELUARGA'
  | 'ALIANSI_TAKTIK_POLITIK';

export interface NetworkEntity {
  id: string;
  name: string;
  type: EntityType;
  titleOrRole: string;
  cityName: string;
  kecamatanName: string;
  estimatedVoteReach: number;
  affinity: AffinityLevel;
  phone?: string;
  notes?: string;
  createdAt: string;
  oppositionPressure?: {
    rivalName: string;
    threatLevel: 'KRITIS' | 'SEDANG' | 'AMAN';
    statusText: string;
  };
}

export interface EntityRelation {
  id: string;
  fromEntityId: string;
  toEntityId: string;
  relationType: RelationType;
  description: string;
  influenceWeight: number; // 1 - 5
}

const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  INDIVIDU: 'Individu',
  ORGANISASI: 'Organisasi',
  LEMBAGA: 'Lembaga',
};

const AFFINITY_LABELS: Record<AffinityLevel, string> = {
  LOYAL_INTI: 'Loyal Inti',
  SIMPATISAN: 'Simpatisan',
  MITRA_TAKTIK: 'Mitra Taktik',
  SWING_POTENSIAL: 'Swing Potensial',
  OPOSISI: 'Oposisi',
};

const RELATION_TYPE_LABELS: Record<string, string> = {
  JEJARING_KNPI_PEMUDA: 'Jejaring Pemuda & KNPI',
  KULTURAL_NU_PESANTREN: 'Kultural NU & Pesantren',
  ADVOKASI_HUKUM_KOMISI_III: 'Advokasi Hukum Komisi III',
  JARINGAN_WARUNG_EKONOMI: 'Jaringan Warung & UMKM',
  KEKERABATAN_KELUARGA: 'Keluarga & Kekerabatan',
  ALIANSI_TAKTIK_POLITIK: 'Aliansi Taktik Politik',
};

function formatThreatLevel(lvl: string): string {
  if (lvl === 'KRITIS') return 'Kritis';
  if (lvl === 'SEDANG') return 'Sedang';
  return 'Aman';
}

const STORAGE_ENTITIES_KEY = 'green_os_network_entities_v1';
const STORAGE_RELATIONS_KEY = 'green_os_network_relations_v1';

// Initial realistic data of Moh. Rano Alfath's multi-layered network
const defaultEntities: NetworkEntity[] = [
  {
    id: 'ENT-001',
    name: 'Bung Ilham Ramadhan, S.IP.',
    type: 'INDIVIDU',
    titleOrRole: 'Ketua DPD KNPI Kota Tangerang / Tokoh Pemuda',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Cipondoh',
    estimatedVoteReach: 8500,
    affinity: 'LOYAL_INTI',
    phone: '0812-8877-****',
    notes: 'Kader binaan Rano Alfath sejak KNPI Banten. Memegang simpul OKP kepemudaan se-Kota Tangerang.',
    createdAt: '2026-11-10',
    oppositionPressure: {
      rivalName: 'Wahidin Halim (NasDem)',
      threatLevel: 'SEDANG',
      statusText: 'Upaya penggalangan ormas Betawi di Pinang oleh kubu WH untuk membendung pemuda KNPI.',
    },
  },
  {
    id: 'ENT-002',
    name: 'DPD KNPI Banten & Tangerang Raya',
    type: 'ORGANISASI',
    titleOrRole: 'Wadah Berhimpun Pemuda & Mahasiswa (OKP Cipayung)',
    cityName: 'Semua Wilayah',
    kecamatanName: 'Lintas Dapil Banten III',
    estimatedVoteReach: 45000,
    affinity: 'LOYAL_INTI',
    notes: 'Poros pemuda utama untuk penetrasi Gen-Z & turnamen e-sports guna menggusur suara Wahidin Halim.',
    createdAt: '2026-11-10',
  },
  {
    id: 'ENT-003',
    name: 'K.H. Syukron Ma\'mun Al-Bantani',
    type: 'INDIVIDU',
    titleOrRole: 'Rais Syuriyah MWCNU & Pengasuh Ponpes Tarbiyatul Huda',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Pasar Kemis',
    estimatedVoteReach: 6200,
    affinity: 'LOYAL_INTI',
    phone: '0813-1122-****',
    notes: 'Kiai kharismatik simpul majelis taklim dan santri salaf Pasar Kemis & Rajeg.',
    createdAt: '2026-11-12',
  },
  {
    id: 'ENT-004',
    name: 'Adv. M. Reza Pratama, S.H., M.H.',
    type: 'INDIVIDU',
    titleOrRole: 'Direktur LBH Keadilan Buruh Tangerang / Tim Advokasi Komisi III',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Cikupa',
    estimatedVoteReach: 5400,
    affinity: 'LOYAL_INTI',
    phone: '0857-9900-****',
    notes: 'Menangani sengketa PHK buruh pabrik dan advokasi gratis korban kriminalisasi rakyat.',
    createdAt: '2026-11-14',
  },
  {
    id: 'ENT-005',
    name: 'Serikat Pekerja Pabrik Cikupa & Balaraja (SPPB)',
    type: 'ORGANISASI',
    titleOrRole: 'Serikat Buruh Manufaktur & Industri',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Cikupa',
    estimatedVoteReach: 18000,
    affinity: 'MITRA_TAKTIK',
    notes: 'Kantong pemilih marhaen tradisional Marinus Gea (PDIP) yang siap direbut melalui advokasi UMR.',
    createdAt: '2026-11-15',
    oppositionPressure: {
      rivalName: 'Marinus Gea (PDIP)',
      threatLevel: 'KRITIS',
      statusText: 'Kubu Marinus mencoba mendekati mandor pabrik lewat komitmen bantuan taktis sembako.',
    },
  },
  {
    id: 'ENT-006',
    name: 'Ibu Hj. Maryam Hasan',
    type: 'INDIVIDU',
    titleOrRole: 'Koordinator Posyandu Balita & Pengurus Fatayat NU Kelapa Dua',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Kelapa Dua',
    estimatedVoteReach: 3200,
    affinity: 'LOYAL_INTI',
    phone: '0812-3344-****',
    notes: 'Menghubungkan 18 Warung Mitra DaraBaru dengan ratusan kader penimbang balita.',
    createdAt: '2026-11-16',
  },
  {
    id: 'ENT-007',
    name: 'H. Wahyu Budiman',
    type: 'INDIVIDU',
    titleOrRole: 'Ketua Paguyuban Warung Sembako Kelontong Madura Banten III',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Pondok Aren',
    estimatedVoteReach: 7500,
    affinity: 'SIMPATISAN',
    phone: '0878-4455-****',
    notes: 'Membawahi 340 warung kelontong 24 jam. Jalur distribusi kupon sembako digital DaraBaru.',
    createdAt: '2026-11-17',
  },
  {
    id: 'ENT-008',
    name: 'Pos Bantuan Hukum Keadilan Warga (Komisi III DPR RI)',
    type: 'LEMBAGA',
    titleOrRole: 'Layanan Bantuan Hukum & Advokasi Kebijakan Rakyat',
    cityName: 'Semua Wilayah',
    kecamatanName: 'Sekretariat Tangerang',
    estimatedVoteReach: 12000,
    affinity: 'LOYAL_INTI',
    notes: 'Lembaga advokasi payung hukum bentukan Moh. Rano Alfath untuk melayani konstituen langsung.',
    createdAt: '2026-11-17',
  },
];

const defaultRelations: EntityRelation[] = [
  {
    id: 'REL-001',
    fromEntityId: 'ENT-001', // Bung Ilham
    toEntityId: 'ENT-002', // DPD KNPI
    relationType: 'JEJARING_KNPI_PEMUDA',
    description: 'Bung Ilham adalah pimpinan harian KNPI Kota Tangerang, loyalis Rano Alfath.',
    influenceWeight: 5,
  },
  {
    id: 'ENT-REL-002',
    fromEntityId: 'ENT-004', // Adv. Reza
    toEntityId: 'ENT-008', // Pos Bantuan Hukum
    relationType: 'ADVOKASI_HUKUM_KOMISI_III',
    description: 'Koordinator Advokat Lapangan penanganan kasus hukum warga tidak mampu.',
    influenceWeight: 5,
  },
  {
    id: 'REL-003',
    fromEntityId: 'ENT-004', // Adv. Reza
    toEntityId: 'ENT-005', // Serikat Buruh
    relationType: 'ADVOKASI_HUKUM_KOMISI_III',
    description: 'Kuasa hukum resmi dalam advokasi sengketa ketenagakerjaan dan pesangon 1.200 buruh.',
    influenceWeight: 4,
  },
  {
    id: 'REL-004',
    fromEntityId: 'ENT-006', // Ibu Maryam
    toEntityId: 'ENT-003', // K.H. Syukron
    relationType: 'KULTURAL_NU_PESANTREN',
    description: 'Jaringan majelis taklim ibu-ibu rutin di bawah bimbingan Pesantren K.H. Syukron.',
    influenceWeight: 4,
  },
  {
    id: 'REL-005',
    fromEntityId: 'ENT-007', // H. Wahyu
    toEntityId: 'ENT-006', // Ibu Maryam
    relationType: 'JARINGAN_WARUNG_EKONOMI',
    description: 'Titik warung sembako H. Wahyu menjadi lokasi tebus beras kupon kader posyandu.',
    influenceWeight: 4,
  },
];

export const RelationshipGraphView: React.FC = () => {
  const { showToast } = useGreenToast();
  // Persistence state
  const [entities, setEntities] = useState<NetworkEntity[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ENTITIES_KEY);
      return saved ? JSON.parse(saved) : defaultEntities;
    } catch {
      return defaultEntities;
    }
  });

  const [relations, setRelations] = useState<EntityRelation[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RELATIONS_KEY);
      return saved ? JSON.parse(saved) : defaultRelations;
    } catch {
      return defaultRelations;
    }
  });

  // Save changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_ENTITIES_KEY, JSON.stringify(entities));
    } catch (e) {
      console.warn('Failed to save entities to localStorage', e);
    }
  }, [entities]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RELATIONS_KEY, JSON.stringify(relations));
    } catch (e) {
      console.warn('Failed to save relations to localStorage', e);
    }
  }, [relations]);

  // Hydrate cultural influencers from Supabase when authenticated
  useEffect(() => {
    let active = true;
    const hydrateInfluencers = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const rows = await greenService.fetchCulturalInfluencers();
        if (!active || !rows || rows.length === 0) return;
        const mapLoyalty = (loyalty: string): AffinityLevel => {
          if (loyalty === 'LOYAL_PKB_100') return 'LOYAL_INTI';
          if (loyalty === 'SIMPATIK_RANO_ALFATH') return 'SIMPATISAN';
          if (loyalty === 'SWING_BUDAYA') return 'SWING_POTENSIAL';
          if (loyalty === 'RESISTEN') return 'OPOSISI';
          return 'MITRA_TAKTIK';
        };
        const mapEntityType = (raw: string): EntityType => {
          const upper = (raw || '').toUpperCase();
          if (upper.includes('PESANTREN') || upper.includes('LEMBAGA') || upper.includes('KOPERASI')) return 'LEMBAGA';
          if (upper.includes('ORMAS') || upper.includes('ORGANISASI')) return 'ORGANISASI';
          return 'INDIVIDU';
        };
        const mapped: NetworkEntity[] = rows.map((row) => ({
          id: row.influencer_id,
          name: row.full_name,
          type: mapEntityType(row.influencer_type),
          titleOrRole: [row.title_honorific, row.institution_name].filter(Boolean).join(' · ') || 'Tokoh Masyarakat Banten III',
          cityName: 'Tangerang Raya',
          kecamatanName: (row.kelurahan_id || 'Wilayah').replace(/^KEL-/, '').replace(/-/g, ' '),
          estimatedVoteReach: row.estimated_followers_reach || 500,
          affinity: mapLoyalty(row.loyalty_level),
          phone: '-',
          notes: `Tersinkronisasi dari tabel tokoh kultural (${row.influencer_type.replace(/_/g, ' ')}).`,
          createdAt: new Date().toISOString().split('T')[0],
        }));
        setEntities((prev) => {
          const existingKeys = new Set(prev.map((e) => e.id.toLowerCase()));
          const existingNames = new Set(prev.map((e) => e.name.toLowerCase()));
          const uniqueNew = mapped.filter(
            (item) =>
              !existingKeys.has(item.id.toLowerCase()) &&
              !existingNames.has(item.name.toLowerCase())
          );
          return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
        });
      } catch {
        // Keep local curated tokoh network gracefully
      }
    };
    void hydrateInfluencers();
    return () => {
      active = false;
    };
  }, []);

  // Filters & Search
  const [filterType, setFilterType] = useState<string>('ALL');
  const [filterCity, setFilterCity] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [filterType, filterCity, searchQuery]);

  // Selected Entity for Detail Drawer
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(null);

  // Modal State: Add Entity
  const [showAddEntityModal, setShowAddEntityModal] = useState<boolean>(false);
  const [newEntity, setNewEntity] = useState<Partial<NetworkEntity>>({
    type: 'INDIVIDU',
    cityName: 'Kabupaten Tangerang',
    affinity: 'LOYAL_INTI',
    estimatedVoteReach: 1000,
  });

  // Modal State: Add Relation
  const [showAddRelationModal, setShowAddRelationModal] = useState<boolean>(false);
  const [newRelation, setNewRelation] = useState<Partial<EntityRelation>>({
    relationType: 'JEJARING_KNPI_PEMUDA',
    influenceWeight: 4,
  });

  // Filtered List
  const filteredEntities = entities.filter((e) => {
    if (filterType !== 'ALL' && e.type !== filterType) return false;
    if (filterCity !== 'ALL' && e.cityName !== filterCity) return false;
    if (
      searchQuery &&
      !e.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !e.titleOrRole.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !e.kecamatanName.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Calculations
  const totalVoteReach = entities.reduce((acc, curr) => acc + (curr.estimatedVoteReach || 0), 0);
  const individualCount = entities.filter((e) => e.type === 'INDIVIDU').length;
  const organizationCount = entities.filter((e) => e.type === 'ORGANISASI').length;
  const institutionCount = entities.filter((e) => e.type === 'LEMBAGA').length;

  // Handler: Add New Entity
  const handleSaveEntity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEntity.name || !newEntity.titleOrRole) {
      showToast('Nama dan Jabatan/Peran wajib diisi.', 'warning', 'Data Belum Lengkap');
      return;
    }

    const created: NetworkEntity = {
      id: `ENT-${Date.now().toString().slice(-4)}`,
      name: newEntity.name,
      type: (newEntity.type as EntityType) || 'INDIVIDU',
      titleOrRole: newEntity.titleOrRole,
      cityName: newEntity.cityName || 'Kabupaten Tangerang',
      kecamatanName: newEntity.kecamatanName || 'Semua Kecamatan',
      estimatedVoteReach: Number(newEntity.estimatedVoteReach) || 0,
      affinity: (newEntity.affinity as AffinityLevel) || 'LOYAL_INTI',
      phone: newEntity.phone || '-',
      notes: newEntity.notes || '',
      createdAt: new Date().toISOString().split('T')[0],
    };

    let syncedToDb = false;
    try {
      const res = await greenService.insertCulturalInfluencer({
        fullName: created.name,
        role: created.titleOrRole,
        entityType: created.type,
        cityName: created.cityName,
        kecamatanName: created.kecamatanName,
        estimatedVotes: created.estimatedVoteReach,
        affinity: created.affinity,
      });
      syncedToDb = Boolean(res.persisted);
    } catch {
      syncedToDb = false;
    }

    setEntities([created, ...entities]);
    setCurrentPage(1);
    setShowAddEntityModal(false);
    setNewEntity({
      type: 'INDIVIDU',
      cityName: 'Kabupaten Tangerang',
      affinity: 'LOYAL_INTI',
      estimatedVoteReach: 1000,
    });
    showToast(
      syncedToDb
        ? `Simpul "${created.name}" tersimpan permanen ke Supabase & jejaring.`
        : `Simpul "${created.name}" ditambahkan ke jejaring pengaruh.`,
      'success'
    );
  };

  // Handler: Add New Relation
  const handleSaveRelation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRelation.fromEntityId || !newRelation.toEntityId) {
      showToast('Pilih Tokoh/Lembaga Asal dan Tujuan relasi terlebih dahulu.', 'warning');
      return;
    }
    if (newRelation.fromEntityId === newRelation.toEntityId) {
      showToast('Entitas asal dan tujuan tidak boleh sama.', 'warning');
      return;
    }

    const created: EntityRelation = {
      id: `REL-${Date.now().toString().slice(-4)}`,
      fromEntityId: newRelation.fromEntityId,
      toEntityId: newRelation.toEntityId,
      relationType: (newRelation.relationType as RelationType) || 'JEJARING_KNPI_PEMUDA',
      description: newRelation.description || 'Terhubung dalam jejaring simpul pemenangan',
      influenceWeight: Number(newRelation.influenceWeight) || 3,
    };

    setRelations([created, ...relations]);
    setShowAddRelationModal(false);
    setNewRelation({
      relationType: 'JEJARING_KNPI_PEMUDA',
      influenceWeight: 4,
    });
    showToast('Hubungan relasi baru berhasil direkam.', 'success');
  };

  // Find relationships for a specific entity
  const getEntityConnections = (entityId: string) => {
    const directRelations = relations.filter(
      (r) => r.fromEntityId === entityId || r.toEntityId === entityId
    );

    return directRelations.map((r) => {
      const isOutgoing = r.fromEntityId === entityId;
      const targetId = isOutgoing ? r.toEntityId : r.fromEntityId;
      const partner = entities.find((e) => e.id === targetId);

      return {
        relation: r,
        partner,
        isOutgoing,
      };
    });
  };

  const selectedEntity = entities.find((e) => e.id === selectedEntityId);

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. Header Ringkasan Jejaring Relasi */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Pemetaan Aktor &amp; Jejaring Sosial · Moh. Rano Alfath</div>
            <h2 className="sim-title">Jejaring Tokoh &amp; Simpul Pengaruh</h2>
            <p className="sim-subtitle">
              Pusat pemetaan simpul kepemudaan (KNPI), kultural Nahdlatul Ulama, advokasi Komisi III DPR RI, dan jejaring warung warga.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.65rem' }}>
            <button
              className="mint-btn-secondary"
              onClick={() => setShowAddRelationModal(true)}
              style={{ padding: '0.55rem 0.9rem' }}
            >
              <Link2 size={15} />
              <span>+ Hubungkan Relasi</span>
            </button>
            <button
              className="mint-btn-primary"
              onClick={() => setShowAddEntityModal(true)}
              style={{ padding: '0.55rem 1rem' }}
            >
              <Plus size={16} />
              <span>+ Tambah Tokoh / Lembaga</span>
            </button>
          </div>
        </div>

        {/* 4 Metrik Kartu Poros Jejaring */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Tokoh &amp; Simpul</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {entities.length} Simpul
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>
              {individualCount} Tokoh · {organizationCount} Ormas · {institutionCount} Lembaga
            </span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Estimasi Basis Suara Terhubung</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {totalVoteReach.toLocaleString('id-ID')} Suara
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Target Pemilih Terikat Melalui Simpul</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Koneksi Relasi Aktif</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {relations.length} Hubungan
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>Multi-Tier Influence Graph</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Pilar Utama</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              KNPI &amp; Komisi III
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Advokasi Hukum &amp; Gerakan Pemuda</span>
          </div>
        </div>
      </div>

      {/* 2. Visualisasi Grafis Jejaring Relasi (Obsidian Force-Directed Graph) */}
      <div className="sim-table-card" style={{ padding: '1.25rem 1.25rem 1.5rem 1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Network size={18} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Grafik Interaktif Jejaring Aktor &amp; Simpul Pengaruh (Obsidian Canvas)
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.25rem 0 0' }}>
              Visualisasi fisika dinamis ala Obsidian Graph View. Drag node untuk memindahkan simpul, mouse wheel untuk zoom, klik node untuk fokus relasi dan filter tetangga.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', fontSize: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#0A5C36', fontWeight: 600 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#0A5C36' }} />
              Poros Sentral (Moh. Rano Alfath)
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#1E40AF', fontWeight: 600 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#2563EB' }} />
              Tokoh Individu
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#D97706', fontWeight: 600 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#D97706' }} />
              Ormas / Komunitas
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', color: '#059669', fontWeight: 600 }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#059669' }} />
              Lembaga / Pos
            </span>
          </div>
        </div>

        {/* Obsidian Interactive Force Canvas */}
        <ObsidianForceGraph
          entities={entities}
          relations={relations}
          selectedEntityId={selectedEntityId}
          onSelectEntity={(id) => setSelectedEntityId(id)}
        />
      </div>

      {/* 3. Controls & List of Entities */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="mint-table-search" style={{ width: '280px' }}>
              <Search size={14} color="#94A3B8" />
              <input
                type="text"
                placeholder="Cari nama tokoh, ormas, lembaga, peran..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              style={{
                background: 'var(--mint-bg-subtle)',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mint-text-main)',
                outline: 'none',
              }}
            >
              <option value="ALL">Semua Tipe Entitas</option>
              <option value="INDIVIDU">Tokoh / Individu Kunci</option>
              <option value="ORGANISASI">Organisasi / Ormas / OKP</option>
              <option value="LEMBAGA">Lembaga / Yayasan / LBH</option>
            </select>

            <select
              value={filterCity}
              onChange={(e) => setFilterCity(e.target.value)}
              style={{
                background: 'var(--mint-bg-subtle)',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mint-text-main)',
                outline: 'none',
              }}
            >
              <option value="ALL">Semua Teritori</option>
              <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
              <option value="Kota Tangerang">Kota Tangerang</option>
              <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
              <option value="Semua Wilayah">Lintas Wilayah Dapil</option>
            </select>
          </div>

          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Menampilkan <strong>{filteredEntities.length}</strong> dari {entities.length} Entitas Terdaftar
          </span>
        </div>

        {/* Tabel Data Entitas & Jejaring */}
        <div className="mint-table-scroll">
        <table className="sim-data-table">
          <thead>
            <tr>
              <th>Nama Entitas / Tokoh</th>
              <th>Kategori</th>
              <th>Peran / Afiliasi Organisasi</th>
              <th>Wilayah Basis</th>
              <th style={{ textAlign: 'right' }}>Estimasi Massa Suara</th>
              <th style={{ textAlign: 'center' }}>Afinitas</th>
              <th style={{ textAlign: 'center' }}>Jejaring Relasi</th>
              <th style={{ textAlign: 'center' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {filteredEntities.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                  Tidak ada tokoh/lembaga yang cocok dengan filter ini.
                </td>
              </tr>
            ) : (
              filteredEntities
                .slice((currentPage - 1) * pageSize, currentPage * pageSize)
                .map((entity) => {
                const conns = getEntityConnections(entity.id);

                return (
                  <tr
                    key={entity.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedEntityId(entity.id)}
                  >
                    <td>
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>
                          {entity.name}
                        </div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                          ID: {entity.id} · Telp: {entity.phone || '-'}
                        </div>
                        {entity.oppositionPressure && (
                          <div style={{ marginTop: '0.25rem' }}>
                            <span
                              className="status-pill"
                              style={{
                                background: entity.oppositionPressure.threatLevel === 'KRITIS' ? '#FEE2E2' : '#FEF3C7',
                                color: entity.oppositionPressure.threatLevel === 'KRITIS' ? '#B91C1C' : '#92400E',
                                fontSize: '0.625rem',
                                fontWeight: 800,
                              }}
                            >
                              ⚡ Radar: {entity.oppositionPressure.rivalName}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          background:
                            entity.type === 'INDIVIDU'
                              ? '#EFF6FF'
                              : entity.type === 'ORGANISASI'
                              ? '#FEF3C7'
                              : '#F0FDF4',
                          color:
                            entity.type === 'INDIVIDU'
                              ? '#1E40AF'
                              : entity.type === 'ORGANISASI'
                              ? '#92400E'
                              : '#166534',
                          fontSize: '0.7rem',
                          textTransform: 'none',
                        }}
                      >
                        {ENTITY_TYPE_LABELS[entity.type] || entity.type}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.825rem', color: '#334155', fontWeight: 500 }}>
                        {entity.titleOrRole}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.825rem' }}>{entity.cityName}</div>
                      <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                        {entity.kecamatanName}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                        {entity.estimatedVoteReach.toLocaleString('id-ID')}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className="status-pill"
                        style={{
                          background:
                            entity.affinity === 'LOYAL_INTI'
                              ? '#E8F5EE'
                              : entity.affinity === 'SIMPATISAN'
                              ? '#F0FDF4'
                              : entity.affinity === 'MITRA_TAKTIK'
                              ? '#EFF6FF'
                              : '#FEF3C7',
                          color:
                            entity.affinity === 'LOYAL_INTI'
                              ? '#0A5C36'
                              : entity.affinity === 'SIMPATISAN'
                              ? '#166534'
                              : entity.affinity === 'MITRA_TAKTIK'
                              ? '#1E40AF'
                              : '#B45309',
                          fontSize: '0.7rem',
                          textTransform: 'none',
                        }}
                      >
                        {AFFINITY_LABELS[entity.affinity] || entity.affinity}
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span
                        className="status-pill"
                        style={{ background: '#F8FAF9', border: '1px solid #CBD5E1', color: '#334155' }}
                      >
                        {conns.length} Relasi
                      </span>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEntityId(entity.id);
                        }}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: '#0A5C36',
                          cursor: 'pointer',
                          fontWeight: 600,
                          fontSize: '0.775rem',
                        }}
                      >
                        Lihat Peta ➔
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
        </div>

        {/* Pagination Anti-Slop */}
        <Pagination
          currentPage={currentPage}
          totalItems={filteredEntities.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="Tokoh & Lembaga"
        />
      </div>

      {/* 3. Detail Drawer: Visualisasi Relasi Tokoh Terpilih */}
      {selectedEntity && (
        <div style={{ background: '#FFFFFF', border: '1px solid var(--mint-border)', borderRadius: '20px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', boxShadow: 'var(--mint-shadow-card)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <Network size={20} color="#0A5C36" />
                <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--mint-text-main)' }}>
                  Peta Relasi: {selectedEntity.name}
                </h3>
                <span className="status-pill" style={{ background: '#E8F5EE', color: '#0A5C36', textTransform: 'none' }}>
                  {ENTITY_TYPE_LABELS[selectedEntity.type] || selectedEntity.type}
                </span>
              </div>
              <p style={{ margin: '0.35rem 0 0', fontSize: '0.825rem', color: 'var(--mint-text-muted)' }}>
                {selectedEntity.titleOrRole} · Wilayah: {selectedEntity.cityName} ({selectedEntity.kecamatanName})
              </p>
            </div>

            <button
              onClick={() => setSelectedEntityId(null)}
              style={{ background: '#F1F5F9', border: 'none', borderRadius: '8px', padding: '0.35rem 0.65rem', cursor: 'pointer', fontSize: '0.8rem', color: '#64748B' }}
            >
              ✕ Tutup Panel
            </button>
          </div>

          {/* Radar Tekanan Oposisi / Manuver Lawan Terhadap Tokoh Ini */}
          {selectedEntity.oppositionPressure && (
            <div
              style={{
                background:
                  selectedEntity.oppositionPressure.threatLevel === 'KRITIS'
                    ? '#FEF2F2'
                    : '#FFFBEB',
                borderLeft:
                  selectedEntity.oppositionPressure.threatLevel === 'KRITIS'
                    ? '3px solid #DC2626'
                    : '3px solid #D97706',
                padding: '0.75rem 1rem',
                borderRadius: '0 8px 8px 0',
                fontSize: '0.825rem',
                color:
                  selectedEntity.oppositionPressure.threatLevel === 'KRITIS'
                    ? '#7F1D1D'
                    : '#78350F',
              }}
            >
              <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <span>⚡ Radar Tekanan Oposisi:</span>
                <span>{selectedEntity.oppositionPressure.rivalName}</span>
                <span
                  className="status-pill"
                  style={{
                    background:
                      selectedEntity.oppositionPressure.threatLevel === 'KRITIS'
                        ? '#DC2626'
                        : '#D97706',
                    color: '#FFF',
                    fontSize: '0.625rem',
                    textTransform: 'none',
                  }}
                >
                  {formatThreatLevel(selectedEntity.oppositionPressure.threatLevel)}
                </span>
              </div>
              <div style={{ marginTop: '0.25rem', lineHeight: 1.45 }}>
                {selectedEntity.oppositionPressure.statusText}
              </div>
            </div>
          )}

          {/* Catatan Khusus Tokoh */}
          {selectedEntity.notes && (
            <div style={{ background: '#F8FAF9', borderLeft: '3px solid #0A5C36', padding: '0.75rem 1rem', borderRadius: '0 8px 8px 0', fontSize: '0.825rem', color: '#334155' }}>
              <strong>Analisis Intelijen Lapangan:</strong> {selectedEntity.notes}
            </div>
          )}

          {/* List of Connected Relations */}
          <div>
            <h4 style={{ margin: '0.5rem 0 0.75rem', fontSize: '0.9rem', color: 'var(--mint-text-main)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Link2 size={15} color="#0A5C36" />
              <span>Daftar Hubungan &amp; Simpul yang Terhubung Langsung ({getEntityConnections(selectedEntity.id).length}):</span>
            </h4>

            {getEntityConnections(selectedEntity.id).length === 0 ? (
              <p style={{ fontSize: '0.8rem', color: '#94A3B8', fontStyle: 'italic' }}>
                Belum ada relasi yang didaftarkan untuk tokoh ini. Klik tombol "+ Hubungkan Relasi" di atas untuk menghubungkan dengan tokoh lain.
              </p>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem' }}>
                {getEntityConnections(selectedEntity.id).map(({ relation, partner }) => (
                  <div
                    key={relation.id}
                    style={{
                      background: '#F8FAF9',
                      border: '1px solid var(--mint-border)',
                      borderRadius: '12px',
                      padding: '0.85rem 1rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.4rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span
                        style={{
                          fontSize: '0.675rem',
                          fontWeight: 700,
                          color: '#0A5C36',
                          background: '#E8F5EE',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                        }}
                      >
                        {RELATION_TYPE_LABELS[relation.relationType] || relation.relationType.replace(/_/g, ' ')}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                        Bobot Pengaruh: <strong>{'★'.repeat(relation.influenceWeight)}</strong>
                      </span>
                    </div>

                    <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>
                      {partner ? partner.name : 'Entitas Terhapus'}
                    </div>

                    <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                      {partner ? partner.titleOrRole : ''}
                    </div>

                    <div style={{ fontSize: '0.785rem', color: '#334155', marginTop: '0.25rem', lineHeight: 1.35 }}>
                      "{relation.description}"
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 4. MODAL FORM: Tambah Tokoh / Organisasi / Lembaga Baru */}
      {showAddEntityModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '520px', padding: '1.75rem', boxShadow: 'var(--mint-shadow-dropdown)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Plus size={18} color="#0A5C36" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>Daftarkan Tokoh / Lembaga Baru</h3>
              </div>
              <button
                onClick={() => setShowAddEntityModal(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEntity} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Nama Lengkap / Nama Lembaga</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Bung Fadli / Majelis Silaturahmi Pemuda"
                  value={newEntity.name || ''}
                  onChange={(e) => setNewEntity({ ...newEntity, name: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Tipe Entitas</label>
                  <select
                    value={newEntity.type}
                    onChange={(e) => setNewEntity({ ...newEntity, type: e.target.value as EntityType })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value="INDIVIDU">Individu / Tokoh</option>
                    <option value="ORGANISASI">Organisasi / Ormas / OKP</option>
                    <option value="LEMBAGA">Lembaga / Yayasan / Pesantren</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Tingkat Afinitas</label>
                  <select
                    value={newEntity.affinity}
                    onChange={(e) => setNewEntity({ ...newEntity, affinity: e.target.value as AffinityLevel })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value="LOYAL_INTI">Loyal Inti (PKB / Rano)</option>
                    <option value="SIMPATISAN">Simpatisan Kultural</option>
                    <option value="MITRA_TAKTIK">Mitra Taktis Organisasi</option>
                    <option value="SWING_POTENSIAL">Swing / Perlu Didekati</option>
                    <option value="OPOSISI">Pihak Lawan / Kompetitor</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Jabatan / Peran di Lapangan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Ketua Karang Taruna / Pengasuh Ponpes / Advokat"
                  value={newEntity.titleOrRole || ''}
                  onChange={(e) => setNewEntity({ ...newEntity, titleOrRole: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Wilayah Kabupaten / Kota</label>
                  <select
                    value={newEntity.cityName}
                    onChange={(e) => setNewEntity({ ...newEntity, cityName: e.target.value })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
                    <option value="Kota Tangerang">Kota Tangerang</option>
                    <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
                    <option value="Semua Wilayah">Semua Wilayah Dapil</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Estimasi Suara / Anggota</label>
                  <input
                    type="number"
                    value={newEntity.estimatedVoteReach || 0}
                    onChange={(e) => setNewEntity({ ...newEntity, estimatedVoteReach: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem', fontFamily: 'var(--mint-font-mono)' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Catatan Intelijen / Latar Belakang</label>
                <textarea
                  rows={2}
                  placeholder="Catatan kedekatan dengan figur, basis massa, atau potensi aliansi..."
                  value={newEntity.notes || ''}
                  onChange={(e) => setNewEntity({ ...newEntity, notes: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="mint-btn-secondary"
                  onClick={() => setShowAddEntityModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan Tokoh / Lembaga
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. MODAL FORM: Hubungkan Relasi Antar Tokoh */}
      {showAddRelationModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div style={{ background: '#FFFFFF', borderRadius: '20px', width: '100%', maxWidth: '520px', padding: '1.75rem', boxShadow: 'var(--mint-shadow-dropdown)', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Link2 size={18} color="#0A5C36" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>Hubungkan Relasi (Siapa Kenal Siapa)</h3>
              </div>
              <button
                onClick={() => setShowAddRelationModal(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveRelation} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Tokoh / Lembaga Asal (A)</label>
                <select
                  required
                  value={newRelation.fromEntityId || ''}
                  onChange={(e) => setNewRelation({ ...newRelation, fromEntityId: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  <option value="">-- Pilih Tokoh / Organisasi Asal --</option>
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ENTITY_TYPE_LABELS[ent.type] || ent.type} - {ent.titleOrRole})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Terhubung ke Tokoh / Lembaga Target (B)</label>
                <select
                  required
                  value={newRelation.toEntityId || ''}
                  onChange={(e) => setNewRelation({ ...newRelation, toEntityId: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                >
                  <option value="">-- Pilih Tokoh / Organisasi Tujuan --</option>
                  {entities.map((ent) => (
                    <option key={ent.id} value={ent.id}>
                      {ent.name} ({ENTITY_TYPE_LABELS[ent.type] || ent.type} - {ent.titleOrRole})
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Tipe Hubungan / Relasi</label>
                  <select
                    value={newRelation.relationType}
                    onChange={(e) => setNewRelation({ ...newRelation, relationType: e.target.value as RelationType })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value="JEJARING_KNPI_PEMUDA">Jejaring Pemuda &amp; KNPI</option>
                    <option value="KULTURAL_NU_PESANTREN">Kultural NU &amp; Pesantren</option>
                    <option value="ADVOKASI_HUKUM_KOMISI_III">Advokasi Hukum Komisi III</option>
                    <option value="JARINGAN_WARUNG_EKONOMI">Jaringan Warung &amp; UMKM</option>
                    <option value="KEKERABATAN_KELUARGA">Keluarga &amp; Kekerabatan</option>
                    <option value="ALIANSI_TAKTIK_POLITIK">Aliansi Taktis Politik</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Kekuatan Pengaruh (1 - 5 Bintang)</label>
                  <select
                    value={newRelation.influenceWeight}
                    onChange={(e) => setNewRelation({ ...newRelation, influenceWeight: Number(e.target.value) })}
                    style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                  >
                    <option value={5}>★★★★★ Sangat Kuat / Komando Langsung</option>
                    <option value={4}>★★★★ Solid / Rekan Dekat</option>
                    <option value={3}>★★★ Sedang / Mitra Kerjasama</option>
                    <option value={2}>★★ Kenal Baik</option>
                    <option value={1}>★ Kontak Awal</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569' }}>Deskripsi Hubungan</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Advokat mitra yang menangani advokasi buruh bersama Rano Alfath"
                  value={newRelation.description || ''}
                  onChange={(e) => setNewRelation({ ...newRelation, description: e.target.value })}
                  style={{ width: '100%', padding: '0.55rem', marginTop: '0.25rem', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '0.85rem' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="mint-btn-secondary"
                  onClick={() => setShowAddRelationModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan Relasi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
