import {BankLogo} from './components/BankLogo';
import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import {
  ArrowLeft, Search, Share2, MoreVertical, CheckCircle2, ShieldCheck,
  Star, Phone, Navigation, Bookmark, Globe, MapPin, Clock, CreditCard,
  Printer, Send, Users, Edit3, Trash2, Plus, MessageCircle, AlertCircle,
  Building2, Save, FileText, Check, Camera, Upload, Calendar, RefreshCw, Baby
} from 'lucide-react';
import { GoogleMapView } from './components/GoogleMapView';
import './PosyanduManager.css';

interface PosyanduUnit {
  id: string;
  name: string;
  code: string;
  strata: string;
  city: string;
  district: string;
  subdistrict: string;
  rw: string;
  rt: string;
  address: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  leader_user_id?: string;
  leader_name: string;
  leader_phone: string;
  leader_email: string;
  status: string;
  operational_schedule: string;
  latitude?: number | null;
  longitude?: number | null;
  google_maps_url?: string | null;
  photo_url?: string | null;
  photo_base64?: string | null;
  open_days?: string[] | null;
  open_time?: string | null;
  close_time?: string | null;
  is_open_now?: boolean | null;
  gmaps_rating?: number | null;
  gmaps_reviews_count?: number | null;
  last_gmaps_synced_at?: string | null;
  target_sasaran?: {
    balita?: number;
    bumil?: number;
    lansia?: number;
  };
}

interface PosyanduEvent {
  id: string;
  posyandu_id: string;
  title: string;
  description?: string | null;
  event_date: string;
  start_time: string;
  end_time: string;
  location_note?: string | null;
  event_type: string;
  target_group: string;
  status: string;
}

interface KaderMember {
  id: string;
  posyandu_id: string;
  full_name: string;
  nik?: string;
  email: string;
  phone: string;
  role: string;
  sk_number?: string;
  status: string;
  deactivation_reason?: string | null;
  deactivation_requested_at?: string | null;
}

export function PosyanduManager({
  session,
  client,
  refresh,
  initialTab = 'overview'
}: {
  session: Session | null;
  client: SupabaseClient | null;
  refresh: (bg?: boolean) => Promise<void>;
  initialTab?: 'overview' | 'timbang' | 'spj' | 'kaders' | 'settings';
}) {
  const [params, setParams] = useSearchParams();
  const urlTab = params.get('tab') as 'overview' | 'timbang' | 'spj' | 'kaders' | 'settings' | null;
  const [activeTab, setActiveTab] = useState<'overview' | 'timbang' | 'spj' | 'kaders' | 'settings'>(urlTab || initialTab);

  useEffect(() => {
    if (urlTab && ['overview', 'timbang', 'spj', 'kaders', 'settings'].includes(urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const switchTab = (tab: 'overview' | 'timbang' | 'spj' | 'kaders' | 'settings') => {
    setActiveTab(tab);
    setParams({ tab });
  };

  const [loading, setLoading] = useState(true);
  const [posyandu, setPosyandu] = useState<PosyanduUnit | null>(null);
  const [kaders, setKaders] = useState<KaderMember[]>([]);
  const [events, setEvents] = useState<PosyanduEvent[]>([]);
  const [stats, setStats] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [weighingMembers,setWeighingMembers]=useState<{id:string;full_name:string;birth_date:string;gender:string;head_name:string;rt:string;rw:string}[]>([]);
  const [weighingMemberId,setWeighingMemberId]=useState('');
  const [measurementPosture,setMeasurementPosture]=useState('');
  useEffect(()=>{
    let active=true;
    setWeighingMembers([]);setWeighingMemberId('');
    if(client && posyandu?.id) void client.rpc('my_weighing_members',{p_unit:posyandu.id}).then(({data,error})=>{
      if(!active)return;
      if(error)setMessage({type:'error',text:'Daftar balita gagal dimuat.'});
      else setWeighingMembers(data??[]);
    });
    return ()=>{active=false};
  },[client,posyandu?.id]);
  // Fast Timbang Form States
  const [timbangChildName, setTimbangChildName] = useState('');
  const [timbangBirthDate, setTimbangBirthDate] = useState('');
  const [timbangGender, setTimbangGender] = useState<string>('');
  const [timbangMotherName, setTimbangMotherName] = useState('');
  const [timbangRt, setTimbangRt] = useState('');
  const [timbangRw, setTimbangRw] = useState('');
  const [timbangWeight, setTimbangWeight] = useState('');
  const [timbangHeight, setTimbangHeight] = useState('');
  const [timbangArm, setTimbangArm] = useState('');
  const [timbangVitA, setTimbangVitA] = useState(false);
  const [timbangPmt, setTimbangPmt] = useState(false);
  const [timbangImmunization, setTimbangImmunization] = useState('');
  const [timbangNotes, setTimbangNotes] = useState('');
  const [timbangSubmitting, setTimbangSubmitting] = useState(false);
  const [timbangResult, setTimbangResult] = useState<any | null>(null);

  // Rujukan Rumah Sakit States
  const [referralHospital, setReferralHospital] = useState('RSUD Kota Tangerang');
  const [referralDiagnosis, setReferralDiagnosis] = useState('Poli Tumbuh Kembang & Gizi Anak');
  const [referralUrgency, setReferralUrgency] = useState('SEDANG');
  const [referralNotes, setReferralNotes] = useState('Pemeriksaan berkala pertumbuhan balita.');
  const [referralsList, setReferralsList] = useState<any[]>([]);
  const [referralSubmitting, setReferralSubmitting] = useState(false);

  // Schedule & Open/Close state
  const [formOpenDays, setFormOpenDays] = useState<string>('Selasa, Jumat');
  const [formOpenTime, setFormOpenTime] = useState<string>('08:00');
  const [formCloseTime, setFormCloseTime] = useState<string>('12:00');
  const [formIsOpenNow, setFormIsOpenNow] = useState<boolean>(true);
  const [syncingGmaps, setSyncingGmaps] = useState<boolean>(false);

  // Weekly Google Maps Rating & Reviews Update
  const [showRatingModal, setShowRatingModal] = useState<boolean>(false);
  const [editRatingVal, setEditRatingVal] = useState<number>(5.0);
  const [editReviewsVal, setEditReviewsVal] = useState<number>(28);
  const [updatingRating, setUpdatingRating] = useState<boolean>(false);

  // Create Posyandu Event modal state (Locked >= today)
  const todayIso = new Date().toISOString().split('T')[0];
  const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split('T')[0];
  const [showEventModal, setShowEventModal] = useState(false);
  const [evTitle, setEvTitle] = useState('');
  const [evDesc, setEvDesc] = useState('');
  const [evDate, setEvDate] = useState(tomorrowIso);
  const [evStartTime, setEvStartTime] = useState('08:00');
  const [evEndTime, setEvEndTime] = useState('12:00');
  const [evLocation, setEvLocation] = useState('');
  const [evType, setEvType] = useState('ilp_bulanan');
  const [evTargetGroup, setEvTargetGroup] = useState('semua');
  const [savingEvent, setSavingEvent] = useState(false);

  // Posyandu Photo Upload state (Kader can replace photo with Google Maps / Balai Warga picture)
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const handlePhotoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !client || !posyandu) return;
    setUploadingPhoto(true);
    setMessage(null);
    try {
      // Progressive compression to ensure strictly < 500 KB while remaining crisp and sharp
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const MAX_WIDTH = 1200;
            const scale = img.width > MAX_WIDTH ? MAX_WIDTH / img.width : 1;
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);

            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Gagal memproses kanvas gambar'));
              return;
            }
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

            let quality = 0.88;
            let dataUrl = canvas.toDataURL('image/jpeg', quality);
            let bytes = Math.round((dataUrl.length * 3) / 4);

            while (bytes > 480 * 1024 && quality > 0.4) {
              quality -= 0.05;
              dataUrl = canvas.toDataURL('image/jpeg', quality);
              bytes = Math.round((dataUrl.length * 3) / 4);
            }

            const pureBase64 = dataUrl.replace(/^data:image\/[a-z]+;base64,/, '');
            resolve(pureBase64);
          };
          img.onerror = () => reject(new Error('Format gambar tidak dapat dimuat'));
          img.src = ev.target?.result as string;
        };
        reader.onerror = () => reject(new Error('Gagal membaca berkas gambar'));
        reader.readAsDataURL(file);
      });

      const { error: rpcError } = await client.rpc('update_posyandu_photo', {
        p_unit_id: posyandu.id,
        p_photo_base64: base64,
        p_photo_url: null
      });

      if (rpcError) throw rpcError;

      setPosyandu(prev => prev ? { ...prev, photo_base64: base64 } : prev);
      setMessage({ type: 'success', text: 'Foto Posyandu berhasil diperbarui oleh kader!' });
    } catch (err: any) {
      console.error('Photo upload error:', err);
      setMessage({ type: 'error', text: 'Gagal mengunggah foto Posyandu: ' + (err.message || 'Error') });
    } finally {
      setUploadingPhoto(false);
      if (photoInputRef.current) photoInputRef.current.value = '';
    }
  };

  // Google Drive Webhook state
  const [driveSending, setDriveSending] = useState(false);
  const [driveResult, setDriveResult] = useState<string | null>(null);

  // Form edit posyandu
  const [formName, setFormName] = useState('');
  const [formRw, setFormRw] = useState('');
  const [formRt, setFormRt] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formSchedule, setFormSchedule] = useState('');
  const [formBankName, setFormBankName] = useState('');
  const [formBankAccount, setFormBankAccount] = useState('');
  const [formAccountHolder, setFormAccountHolder] = useState('');
  const [formLeaderName, setFormLeaderName] = useState('');
  const [formLeaderPhone, setFormLeaderPhone] = useState('');
  const [formLeaderEmail, setFormLeaderEmail] = useState('');
  const [formBalita, setFormBalita] = useState(0);
  const [formBumil, setFormBumil] = useState(0);
  const [formLansia, setFormLansia] = useState(0);

  // Submissions & Form Templates
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);

  // Kader Add/Edit Modal
  const [showKaderModal, setShowKaderModal] = useState(false);
  const [editKaderId, setEditKaderId] = useState<string | null>(null);
  const [kaderName, setKaderName] = useState('');
  const [kaderNik, setKaderNik] = useState('');
  const [kaderEmail, setKaderEmail] = useState('');
  const [kaderPhone, setKaderPhone] = useState('');
  const [kaderRole, setKaderRole] = useState('kader_posyandu');
  const [kaderSk, setKaderSk] = useState('');
  const [identityChecking, setIdentityChecking] = useState(false);
  const [identityCheckResult, setIdentityCheckResult] = useState<{
    exists: boolean;
    is_complete: boolean;
    is_already_kader?: boolean;
    full_name?: string;
    nik?: string;
    phone?: string;
    address?: string;
    missing_fields?: string[];
  } | null>(null);
  const [promoCopied, setPromoCopied] = useState(false);

  const handleCheckCitizenIdentity = async (emailOverride?: string) => {
    const targetEmail = (emailOverride ?? kaderEmail).trim().toLowerCase();
    if (!client || !targetEmail) return;
    setIdentityChecking(true);
    setIdentityCheckResult(null);
    try {
      const { data, error } = await client.rpc('check_citizen_identity_completeness', {
        p_email: targetEmail
      });
      if (error) throw error;
      setIdentityCheckResult(data);
      if (data?.exists) {
        if (data.full_name && !kaderName) setKaderName(data.full_name);
        else if (data.full_name && data.is_complete) setKaderName(data.full_name);
        if (data.nik) setKaderNik(data.nik);
        if (data.phone) setKaderPhone(data.phone);
      }
    } catch (err: any) {
      console.error('Error checking citizen identity:', err);
      setMessage({ type: 'error', text: err.message || 'Gagal memeriksa kelengkapan identitas warga' });
    } finally {
      setIdentityChecking(false);
    }
  };

  const loadData = async () => {
    if (!client) return;
    setLoading(true);
    try {
      const { data, error } = await client.rpc('get_my_posyandu_unit');
      if (error) throw error;
      if (data && data.has_posyandu && data.unit) {
        setPosyandu(data.unit);
        setKaders(data.kaders || []);
        setEvents(data.events || []);
        setStats(data.stats || {});

        setFormName(data.unit.name || '');
        setFormRw(data.unit.rw || '');
        setFormRt(data.unit.rt || '');
        setFormAddress(data.unit.address || '');
        setFormSchedule(data.unit.operational_schedule || '');
        setFormOpenDays(Array.isArray(data.unit.open_days) ? data.unit.open_days.join(', ') : 'Selasa, Jumat');
        setFormOpenTime(data.unit.open_time || '08:00');
        setFormCloseTime(data.unit.close_time || '12:00');
        setFormIsOpenNow(data.unit.is_open_now ?? true);
        setFormBankName(data.unit.bank_name || 'Belum diisi');
        setFormBankAccount(data.unit.bank_account_number || '');
        setFormAccountHolder(data.unit.bank_account_holder || '');
        setFormLeaderName(data.unit.leader_name || '');
        setFormLeaderPhone(data.unit.leader_phone || '');
        setFormLeaderEmail(data.unit.leader_email || '');
        if (data.unit.gmaps_rating !== undefined && data.unit.gmaps_rating !== null) {
          setEditRatingVal(Number(data.unit.gmaps_rating));
        }
        if (data.unit.gmaps_reviews_count !== undefined && data.unit.gmaps_reviews_count !== null) {
          setEditReviewsVal(Number(data.unit.gmaps_reviews_count));
        }
        if (data.unit.target_sasaran) {
          setFormBalita(data.unit.target_sasaran.balita ?? 54);
          setFormBumil(data.unit.target_sasaran.bumil ?? 12);
          setFormLansia(data.unit.target_sasaran.lansia ?? 40);
        }
      }

      // Fetch filled form submissions for SPJ activity archive
      const { data: subData } = await client
        .from('kader_form_submissions')
        .select('*')
        .order('submitted_at', { ascending: false });
      if (subData) setSubmissions(subData);

      // Fetch templates for titles & agencies
      const { data: tmplData } = await client
        .from('kader_form_templates')
        .select('id, title, agency, category');
      if (tmplData) setTemplates(tmplData);
    } catch (err: any) {
      console.error('Error loading posyandu unit:', err);
      setMessage({ type: 'error', text: err.message || 'Gagal memuat data Posyandu' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [client]);

  // Submit Fast Timbang
  const handleFastTimbang = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    if(!weighingMemberId){setMessage({type:'error',text:'Pilih balita terlebih dahulu.'});return;}
    setTimbangSubmitting(true);
    setTimbangResult(null);
    try {
      const { data, error } = await client.rpc('rpc_posyandu_fast_record_balita', {
        p_posyandu_id: posyandu.id,
        p_session_id: null,
        p_member_id: weighingMemberId,
        p_full_name: timbangChildName,
        p_birth_date: timbangBirthDate,
        p_gender: timbangGender,
        p_mother_name: timbangMotherName,
        p_rt: timbangRt,
        p_rw: timbangRw,
        p_weight_kg: parseFloat(timbangWeight),
        p_height_cm: parseFloat(timbangHeight),
        p_posture: measurementPosture,
        p_head_circ: null,
        p_arm_circ: timbangArm ? parseFloat(timbangArm) : null,
        p_vitamin_a: timbangVitA,
        p_pmt: timbangPmt,
        p_immunization: timbangImmunization,
        p_notes: timbangNotes
      });
      if (error) throw error;
      setTimbangResult(data);
      setMessage({ type: 'success', text: `Berhasil mencatat timbangan ${timbangChildName}! Menunggu penilaian petugas kesehatan.` });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menyimpan data timbangan' });
    } finally {
      setTimbangSubmitting(false);
    }
  };

  // Submit Referral RS
  const handleCreateReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setReferralSubmitting(true);
    try {
      const { data, error } = await client.rpc('rpc_create_medical_referral', {
        p_member_id: '5d7078c1-da0e-4761-82ad-e697534b673d',
        p_origin_posyandu_id: posyandu.id,
        p_destination_hospital_name: referralHospital,
        p_diagnosis_category: referralDiagnosis,
        p_urgency: referralUrgency,
        p_clinical_notes: referralNotes
      });
      if (error) throw error;
      setMessage({ type: 'success', text: `Rujukan berhasil diterbitkan! No: ${data.referral_code} ke ${referralHospital}` });
      fetchReferrals();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal membuat tiket rujukan' });
    } finally {
      setReferralSubmitting(false);
    }
  };

  const fetchReferrals = async () => {
    if (!client || !posyandu) return;
    try {
      const { data, error } = await client.rpc('rpc_get_unit_referrals', {
        p_posyandu_id: posyandu.id
      });
      if (!error && data) {
        setReferralsList(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSavePosyandu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setSaving(true);
    setMessage(null);
    try {
      const { error } = await client.rpc('save_posyandu_unit_profile', {
        p_unit_id: posyandu.id,
        p_name: formName,
        p_rw: formRw,
        p_rt: formRt,
        p_address: formAddress,
        p_operational_schedule: formSchedule,
        p_bank_name: formBankName,
        p_bank_account_number: formBankAccount,
        p_bank_account_holder: formAccountHolder,
        p_leader_name: formLeaderName,
        p_leader_phone: formLeaderPhone,
        p_leader_email: formLeaderEmail,
        p_target_sasaran: {
          balita: Number(formBalita),
          bumil: Number(formBumil),
          lansia: Number(formLansia)
        }
      });
      if (error) throw error;

      const parsedDays = formOpenDays
        .split(',')
        .map(d => d.trim())
        .filter(Boolean);

      const { error: schedErr } = await client.rpc('update_posyandu_schedule_and_status', {
        p_posyandu_id: posyandu.id,
        p_open_days: parsedDays.length > 0 ? parsedDays : ['Selasa'],
        p_open_time: formOpenTime || '08:00',
        p_close_time: formCloseTime || '12:00',
        p_is_open_now: formIsOpenNow,
        p_operational_schedule: formSchedule,
        p_confirm_gmaps_weekly_sync: false
      });
      if (schedErr) throw schedErr;

      setMessage({ type: 'success', text: 'Profil Posyandu, Jadwal Buka/Tutup, & Rekening BJB berhasil diperbarui (Notifikasi terkirim ke Member Warga)!' });
      void loadData();
      switchTab('overview');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menyimpan profil posyandu' });
    } finally {
      setSaving(false);
    }
  };

  const handleWeeklyGmapsSync = async () => {
    if (!client || !posyandu) return;
    setSyncingGmaps(true);
    setMessage(null);
    try {
      const parsedDays = formOpenDays.split(',').map(d => d.trim()).filter(Boolean);
      const { error } = await client.rpc('update_posyandu_schedule_and_status', {
        p_posyandu_id: posyandu.id,
        p_open_days: parsedDays.length > 0 ? parsedDays : ['Selasa'],
        p_open_time: formOpenTime || '08:00',
        p_close_time: formCloseTime || '12:00',
        p_is_open_now: formIsOpenNow,
        p_operational_schedule: formSchedule,
        p_confirm_gmaps_weekly_sync: true
      });
      if (error) throw error;
      setMessage({
        type: 'success',
        text: 'Konfirmasi Pembaruan Mingguan Google Maps & Foto Posyandu berhasil dicatat!'
      });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal mencatat update mingguan Google Maps' });
    } finally {
      setSyncingGmaps(false);
    }
  };

  const handleUpdateWeeklyRating = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setUpdatingRating(true);
    setMessage(null);
    try {
      const { error } = await client.rpc('update_posyandu_weekly_gmaps_rating', {
        p_posyandu_id: posyandu.id,
        p_gmaps_rating: Number(editRatingVal),
        p_gmaps_reviews_count: Number(editReviewsVal)
      });
      if (error) throw error;
      setMessage({
        type: 'success',
        text: `Rating Google Maps mingguan berhasil diperbarui menjadi ${Number(editRatingVal).toFixed(1)} Bintang (${editReviewsVal} ulasan)! Notifikasi disiarkan ke warga member.`
      });
      setShowRatingModal(false);
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal memperbarui rating mingguan' });
    } finally {
      setUpdatingRating(false);
    }
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    if (evDate < todayIso) {
      setMessage({ type: 'error', text: 'Tanggal acara tidak boleh sebelum hari ini (hari H).' });
      return;
    }
    setSavingEvent(true);
    setMessage(null);
    try {
      const { error } = await client.rpc('create_posyandu_event', {
        p_posyandu_id: posyandu.id,
        p_title: evTitle.trim(),
        p_description: evDesc.trim() || 'Harap membawa Buku KIA/KMS dan KTP/QR Warga DaraBaru.',
        p_event_date: evDate,
        p_start_time: evStartTime || '08:00',
        p_end_time: evEndTime || '12:00',
        p_location_note: evLocation.trim() || posyandu.address,
        p_event_type: evType,
        p_target_group: evTargetGroup
      });
      if (error) throw error;
      setShowEventModal(false);
      setEvTitle('');
      setEvDesc('');
      setMessage({
        type: 'success',
        text: 'Acara Posyandu berhasil dibuat & notifikasi otomatis dikirim ke seluruh Warga yang mengikuti Posyandu ini!'
      });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal membuat acara Posyandu' });
    } finally {
      setSavingEvent(false);
    }
  };

  const handleSaveKader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setSaving(true);
    try {
      const { error } = await client.rpc('save_posyandu_kader_member', {
        p_member_id: editKaderId || null,
        p_posyandu_id: posyandu.id,
        p_full_name: kaderName,
        p_nik: kaderNik,
        p_email: kaderEmail,
        p_phone: kaderPhone,
        p_role: kaderRole,
        p_sk_number: kaderSk
      });
      if (error) throw error;
      setShowKaderModal(false);
      setEditKaderId(null);
      setKaderName('');
      setKaderNik('');
      setKaderEmail('');
      setKaderPhone('');
      setKaderSk('');
      setMessage({ type: 'success', text: 'Data kader berhasil disimpan.' });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menyimpan data kader' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKader = async (id: string, name: string) => {
    const reason = window.prompt(
      `Ajukan penonaktifan Kader ${name} kepada Tim Staff DaraBaru.\n\nKarena Kader merupakan ujung tombak lapangan, tuliskan alasan penonaktifan secara jelas (minimal 5 karakter):`,
      'Sudah tidak aktif bertugas di lapangan / pindah domisili'
    );
    if (!reason || reason.trim().length < 5) {
      if (reason !== null) {
        alert('Wajib mengisi alasan penonaktifan minimal 5 karakter untuk diverifikasi oleh Staff DaraBaru.');
      }
      return;
    }
    if (!client) return;
    try {
      const { error } = await client.rpc('request_kader_deactivation', {
        p_member_id: id,
        p_reason: reason.trim()
      });
      if (error) throw error;
      setMessage({
        type: 'success',
        text: `Pengajuan penonaktifan Kader ${name} beserta alasannya telah dikirim ke Staff DaraBaru untuk diverifikasi.`
      });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal mengajukan penonaktifan kader' });
    }
  };

  const handlePrintSpj = () => {
    if (activeTab !== 'spj') {
      switchTab('spj');
      setTimeout(() => {
        window.print();
      }, 350);
    } else {
      window.print();
    }
  };

  const handleSendToDrive = async () => {
    setDriveSending(true);
    setDriveResult(null);
    try {
      const webhookUrl =
        'https://script.google.com/macros/s/AKfycbxjwKGKJYvN4e_PVrCS5bmhaYH7QEGGF-U2Ey3dJnUrtXfznV0aHEwX2z7M4GWDEjbpWg/exec';

      const now = new Date();
      const monthNames = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const periodName = `${monthNames[now.getMonth()]}_${now.getFullYear()}`;
      const filename = `SPJ_${posyandu?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'Posyandu'}_${periodName}.pdf`;

      const spjTextContent =
        `SURAT PERTANGGUNGJAWABAN (SPJ) OPERASIONAL POSYANDU\n` +
        `KOTA TANGERANG - KECAMATAN CIPONDOH - KELURAHAN CIPONDOH INDAH\n` +
        `POSYANDU: ${posyandu?.name || 'Belum diisi'}\n` +
        `RW/RT: ${posyandu?.rw || 'Belum diisi'} / ${posyandu?.rt || 'Belum diisi'}\n` +
        `REKENING BJB: ${posyandu?.bank_account_number || 'Belum diisi'} a.n ${posyandu?.bank_account_holder || 'Belum diisi'}\n` +
        `KETUA POSYANDU: ${posyandu?.leader_name || 'Belum diisi'}\n` +
        `============================================================\n` +
        `Jumlah berkas pada daftar saat ini: ${submissions.length}
` +
        submissions.map((row:any)=>`${row.template_id} | ${row.submitted_at} | ${row.summary_text}`).join(String.fromCharCode(10)) +
        'Realisasi biaya dan distribusi paket belum dicatat.' +
        `Waktu Submit: ${now.toLocaleString('id-ID')}\n`;

      const base64Data = btoa(unescape(encodeURIComponent(spjTextContent)));

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          kelurahan: posyandu?.subdistrict ?? '',
          posyandu: posyandu?.name?.replace(/[^a-zA-Z0-9]/g, '_') || posyandu?.id,
          filename: filename,
          base64Pdf: base64Data
        })
      });

      const resJson = await response.json();
      if (resJson.status === 'SUCCESS') {
        setDriveResult(
          `Dokumen SPJ Resmi berhasil dikirim ke Google Drive! Berkas tersimpan di folder 02_ARSIP_POSYANDU_PERMANEN dan antrean cetak 01_SIAP_CETAK_HARI_INI (${filename}).`
        );
      } else {
        throw new Error(resJson.message || 'Gagal mengirim ke Google Drive');
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Gagal mengirim ke Google Drive: ' + (err.message || 'Error jaringan') });
    } finally {
      setDriveSending(false);
    }
  };

  const getWaUrl = (phone: string, name: string) => {
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) clean = '62' + clean.slice(1);
    return `https://wa.me/${clean}?text=${encodeURIComponent(`Halo ${name}, koordinasi layanan Posyandu ${posyandu?.name || ''}...`)}`;
  };

  const leaderPhoneClean = (posyandu?.leader_phone || 'Belum diisi').replace(/[^0-9]/g, '');

  return (
    <div className="place-profile-wrap">
      {/* 1. TOP BAR (Google Maps style) */}
      <div className="place-top-bar">
        <Link to="/" className="place-back-btn" title="Kembali ke Beranda">
          <ArrowLeft size={20} />
        </Link>

        <span style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0f172a' }}>
          Profil Posyandu
        </span>

        <div className="place-top-actions">
          <button
            type="button"
            className="place-top-icon-btn"
            title="Bagikan Profil"
            onClick={() => {
              if (navigator.share) {
                void navigator.share({
                  title: posyandu?.name || 'Belum diisi',
                  url: window.location.href
                });
              } else {
                navigator.clipboard.writeText(window.location.href);
                alert('Tautan profil Posyandu tersalin!');
              }
            }}
          >
            <Share2 size={18} />
          </button>
          <button
            type="button"
            className="place-top-icon-btn"
            onClick={() => switchTab('settings')}
            title="Pengaturan Posyandu"
          >
            <MoreVertical size={18} />
          </button>
        </div>
      </div>

      {/* 2. SPLIT MEDIA HEADER (Foto Posyandu di kiri, Peta Lokasi di kanan) */}
      <div className="place-media-header">
        {/* Left: Foto Balai Warga Posyandu (Dapat diganti oleh Kader / Member) */}
        <div className="place-photo-card">
          <img
            src={posyandu?.photo_base64 ? `data:image/jpeg;base64,${posyandu.photo_base64}` : (posyandu?.photo_url || '/assets/community-clean.png')}
            alt={posyandu?.name || 'Balai Posyandu'}
            className="place-photo-img"
          />
          <div className="place-photo-badge">
            RW {posyandu?.rw || 'Belum diisi'} {posyandu?.subdistrict}
          </div>
          {/* Tombol Ganti Foto oleh Kader */}
          <button
            type="button"
            className="place-photo-edit-btn"
            onClick={() => photoInputRef.current?.click()}
            disabled={uploadingPhoto}
            title="Ganti Foto Posyandu (Foto Balai / Google Maps)"
          >
            <Camera size={13} />
            <span>{uploadingPhoto ? 'Menyimpan…' : 'Ganti Foto'}</span>
          </button>
          <input
            type="file"
            ref={photoInputRef}
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handlePhotoFileChange}
          />
        </div>

        {/* Right: Peta Lokasi Google Maps Interaktif */}
        <div className="place-map-card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
          <GoogleMapView
            lat={posyandu?.latitude ? Number(posyandu.latitude) : -6.185265}
            lng={posyandu?.longitude ? Number(posyandu.longitude) : 106.678120}
            zoom={16}
            title={posyandu?.name || 'Belum diisi'}
            subtitle={posyandu?.address || 'Belum diisi'}
            interactive={true}
            showDirectionsBtn={true}
            photoUrl={posyandu?.photo_base64 ? `data:image/jpeg;base64,${posyandu.photo_base64}` : (posyandu?.photo_url || '/assets/community-clean.png')}
            canChangePhoto={true}
            onPhotoChangeRequest={() => photoInputRef.current?.click()}
            height="100%"
          />
        </div>
      </div>

      {/* 3. IDENTITY HEADER */}
      <div className="place-identity-block">
        <div className="place-name-row">
          <h1 className="place-title">{posyandu?.name || 'Belum diisi'}</h1>
          <span className="place-verified-check" title="Terverifikasi Resmi">
            <CheckCircle2 size={20} fill="#16a34a" color="#ffffff" />
          </span>
        </div>

        {/* You manage this profile banner */}
        <div className="place-manage-notice">
          <CheckCircle2 size={15} className="place-manage-check" fill="#0b4ec8" color="#ffffff" />
          <span>Anda mengelola Profil Posyandu ini (Ketua &amp; Pengurus)</span>
        </div>
      </div>

      {/* 4. HORIZONTAL PILL TABS */}
      <div className="place-pill-tabs">
        <button
          type="button"
          className={`place-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          style={activeTab === 'overview' ? { color: '#ffffff', backgroundColor: '#0052cc', borderColor: '#0052cc', fontWeight: 700 } : { color: '#475569', backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
          onClick={() => switchTab('overview')}
        >
          Ringkasan (Overview)
        </button>
        <button
          type="button"
          className={`place-tab-btn ${activeTab === 'timbang' ? 'active' : ''}`}
          style={activeTab === 'timbang' ? { color: '#ffffff', backgroundColor: '#16a34a', borderColor: '#16a34a', fontWeight: 700 } : { color: '#166534', backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }}
          onClick={() => switchTab('timbang')}
        >
          Meja Timbang &amp; Rujukan RS
        </button>
        <button
          type="button"
          className={`place-tab-btn ${activeTab === 'spj' ? 'active' : ''}`}
          style={activeTab === 'spj' ? { color: '#ffffff', backgroundColor: '#0052cc', borderColor: '#0052cc', fontWeight: 700 } : { color: '#475569', backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
          onClick={() => switchTab('spj')}
        >
          Layanan &amp; SPJ
        </button>
        <button
          type="button"
          className={`place-tab-btn ${activeTab === 'kaders' ? 'active' : ''}`}
          style={activeTab === 'kaders' ? { color: '#ffffff', backgroundColor: '#0052cc', borderColor: '#0052cc', fontWeight: 700 } : { color: '#475569', backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
          onClick={() => switchTab('kaders')}
        >
          Kader ({kaders.length})
        </button>
        <button
          type="button"
          className={`place-tab-btn ${activeTab === 'settings' ? 'active' : ''}`}
          style={activeTab === 'settings' ? { color: '#ffffff', backgroundColor: '#0052cc', borderColor: '#0052cc', fontWeight: 700 } : { color: '#475569', backgroundColor: '#ffffff', borderColor: '#e2e8f0' }}
          onClick={() => switchTab('settings')}
        >
          Pengaturan (Edit)
        </button>
      </div>

      {/* 5. CIRCULAR QUICK ACTION BUTTONS (CALL, WHATSAPP, PRINT SPJ, ARSIP DRIVE) */}
      <div className="place-actions-row">
        <a href={`tel:${leaderPhoneClean}`} className="place-action-circle-wrap">
          <div className="place-action-circle" style={{ color: '#0052cc', borderColor: '#bfdbfe', background: '#eff6ff' }}>
            <Phone size={20} />
          </div>
          <span className="place-action-circle-label">Telepon</span>
        </a>

        <a
          href={getWaUrl(posyandu?.leader_phone || 'Belum diisi', posyandu?.leader_name || 'Ketua')}
          target="_blank"
          rel="noopener noreferrer"
          className="place-action-circle-wrap"
        >
          <div className="place-action-circle" style={{ color: '#16a34a', borderColor: '#86efac', background: '#f0fdf4' }}>
            <MessageCircle size={20} />
          </div>
          <span className="place-action-circle-label">WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={handlePrintSpj}
          className="place-action-circle-wrap"
        >
          <div className="place-action-circle" style={{ color: '#0052cc', borderColor: '#bfdbfe', background: '#eff6ff' }}>
            <Printer size={20} />
          </div>
          <span className="place-action-circle-label">Cetak SPJ</span>
        </button>

        <button
          type="button"
          onClick={handleSendToDrive}
          disabled={driveSending}
          className="place-action-circle-wrap"
        >
          <div className="place-action-circle" style={{ color: '#0d9488', borderColor: '#99f6e4', background: '#f0fdfa' }}>
            <Send size={20} />
          </div>
          <span className="place-action-circle-label">
            {driveSending ? 'Kirim...' : 'Arsip Drive'}
          </span>
        </button>
      </div>

      {/* Alert Notification */}
      {message && (
        <div
          style={{
            margin: '1rem 1.15rem 0',
            padding: '0.85rem 1rem',
            borderRadius: '12px',
            background: message.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${message.type === 'success' ? '#86efac' : '#fecaca'}`,
            color: message.type === 'success' ? '#166534' : '#991b1b',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.85rem'
          }}
        >
          {message.type === 'success' ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
          <span>{message.text}</span>
        </div>
      )}

      {driveResult && (
        <div
          style={{
            margin: '1rem 1.15rem 0',
            background: '#ecfdf5',
            border: '1.5px solid #6ee7b7',
            padding: '0.85rem 1rem',
            borderRadius: '14px',
            color: '#065f46',
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}
        >
          <CheckCircle2 size={22} style={{ color: '#059669', flexShrink: 0 }} />
          <div style={{ fontSize: '0.82rem' }}>
            <strong>Terkirim ke Google Drive Posko!</strong>
            <p style={{ margin: '2px 0 0' }}>{driveResult}</p>
          </div>
        </div>
      )}

      {/* 6. OFFICIAL VERIFICATION BANNER */}
      <div className="place-verified-card">
        <div className="place-verified-badge-icon">
          <ShieldCheck size={20} />
        </div>
        <div className="place-verified-text">
          <h4>Terverifikasi Resmi DaraBaru &amp; Pemkot Tangerang</h4>
          <p>
            Profil Posyandu ini terverifikasi resmi dan dikelola langsung oleh Ketua Posyandu &amp; Pengurus RW 07 untuk pencairan operasional dan SPJ bulanan.
          </p>
          <button
            type="button"
            className="place-verified-link-btn"
            onClick={() => switchTab('settings')}
          >
            Kelola Data &amp; Rekening BJB →
          </button>
        </div>
      </div>

      {/* ======================================================== */}
      {/* TAB CONTENT 1: OVERVIEW (GOOGLE PLACE DETAIL ROWS)       */}
      {/* ======================================================== */}
      {activeTab === 'overview' && (
        <div className="place-detail-list">
          {/* Row 1: Lokasi & Wilayah Kerja */}
          <div className="place-detail-row">
            <div className="place-detail-icon-box">
              <MapPin size={20} className="place-detail-icon" />
            </div>
            <div className="place-detail-content">
              <div className="place-detail-title">Lokasi &amp; Wilayah Kerja</div>
              <p className="place-detail-value">
                {posyandu?.address || 'Belum diisi'}
              </p>
              <div className="place-detail-sub">
                RW {posyandu?.rw || 'Belum diisi'} / RT {posyandu?.rt || 'Belum diisi'} • Kel. {posyandu?.subdistrict || 'Belum diisi'}, Kec. {posyandu?.district || 'Belum diisi'}, 
              </div>
            </div>
            {/* Small Interactive Google Map Thumbnail */}
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${posyandu?.latitude || -6.185265},${posyandu?.longitude || 106.678120}`}
              target="_blank"
              rel="noopener noreferrer"
              className="place-detail-map-thumb"
              title="Buka Rute Google Maps"
              style={{ overflow: 'hidden', padding: 0, position: 'relative', display: 'block', textDecoration: 'none' }}
            >
              <GoogleMapView
                lat={posyandu?.latitude || -6.185265}
                lng={posyandu?.longitude || 106.678120}
                zoom={15}
                title={posyandu?.name || 'Belum diisi'}
                interactive={false}
                showDirectionsBtn={false}
                mini={true}
                height="100%"
              />
            </a>
          </div>

          {/* Row 2: Jadwal Operasional & Status Buka/Tutup */}
          <div className="place-detail-row">
            <div className="place-detail-icon-box">
              <Clock size={20} className="place-detail-icon" />
            </div>
            <div className="place-detail-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className="place-detail-title">Jadwal Buka Pelayanan &amp; Jam SPJ</div>
                <span style={{
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  color: (posyandu?.is_open_now ?? true) ? '#166534' : '#991b1b',
                  background: (posyandu?.is_open_now ?? true) ? '#dcfce7' : '#fee2e2',
                  padding: '2px 8px',
                  borderRadius: '999px'
                }}>
                  {(posyandu?.is_open_now ?? true) ? 'Buka Sesuai Jadwal' : 'Tutup Sementara'}
                </span>
              </div>
              <p className="place-detail-value" style={{ color: '#16a34a', fontWeight: 600 }}>
                {Array.isArray(posyandu?.open_days) && posyandu.open_days.length > 0 ? `Hari: ${posyandu.open_days.join(', ')} • ` : ''}
                Jam {posyandu?.open_time || '08:00'} - {posyandu?.close_time || '12:00'} WIB
              </p>
              <div className="place-detail-sub">
                {posyandu?.operational_schedule || 'Belum diisi'} • {stats?.citizen_members_count ?? 0} Warga Mengikuti Notifikasi Posyandu
              </div>
            </div>
          </div>

          {/* Row 2B: Acara & Kegiatan Posyandu (Panel Ketua Posyandu) */}
          <div className="place-detail-row place-detail-card-row" style={{ background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
            <div className="place-detail-icon-box">
              <Calendar size={20} className="place-detail-icon" style={{ color: '#16a34a' }} />
            </div>
            <div className="place-detail-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div className="place-detail-title" style={{ color: '#166534', fontWeight: 700, fontSize: '0.88rem' }}>
                  Jadwal Acara &amp; Kegiatan Posyandu ({events.length} Acara)
                </div>
                <button
                  type="button"
                  onClick={() => setShowEventModal(true)}
                  style={{
                    background: '#16a34a',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '6px 14px',
                    fontSize: '0.76rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}
                >
                  <Plus size={14} /> Buat Acara Baru
                </button>
              </div>
              <p style={{ margin: '6px 0 10px', fontSize: '0.8rem', color: '#15803d', lineHeight: 1.45 }}>
                Setiap acara yang dibuat oleh Ketua otomatis mengirim notifikasi ke akun warga yang mengikuti Posyandu ini dan terhubung ke pengisian daftar hadir atau formulir SPJ.
              </p>
              {events.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: '#475569', background: '#ffffff', padding: '10px 12px', borderRadius: '10px', border: '1px dashed #86efac' }}>
                  Belum ada jadwal acara aktif. Klik tombol <strong>Buat Acara Baru</strong> untuk menjadwalkan kegiatan Posyandu.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {events.slice(0, 4).map(ev => (
                    <div
                      key={ev.id}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #bbf7d0',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '10px',
                        flexWrap: 'wrap'
                      }}
                    >
                      <div>
                        <strong style={{ display: 'block', fontSize: '0.85rem', color: '#0f172a' }}>{ev.title}</strong>
                        <span style={{ fontSize: '0.75rem', color: '#475569', display: 'flex', alignItems: 'center', gap: '5px', marginTop: '3px' }}>
                          <Calendar size={13} color="#64748b" />
                          {new Date(ev.event_date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} • {ev.start_time} - {ev.end_time} WIB
                        </span>
                      </div>
                      <Link
                        to={`/formulir/kader_posyandu_ilp?event=${ev.id}&event_title=${encodeURIComponent(ev.title)}`}
                        style={{
                          background: '#eff6ff',
                          color: '#0052cc',
                          border: '1px solid #bfdbfe',
                          borderRadius: '8px',
                          padding: '6px 12px',
                          fontSize: '0.74rem',
                          fontWeight: 600,
                          textDecoration: 'none',
                          whiteSpace: 'nowrap'
                        }}
                      >
                        Isi Form Kehadiran →
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Rekening BJB Operasional */}
          <div className="place-detail-row">
            <div className="place-detail-icon-box">
              <CreditCard size={20} className="place-detail-icon" />
            </div>
            <div className="place-detail-content">
              <div className="place-detail-title">Rekening Operasional</div>
              <BankLogo name={posyandu?.bank_name || "Bank BJB"}/>
              <p className="place-detail-value" style={{ fontFamily: 'monospace', fontSize: '1rem', color: '#0052cc', marginTop: '2px' }}>
                {posyandu?.bank_account_number || 'Belum diisi'}
              </p>
              <div className="place-detail-sub">
                Atas nama <strong>{posyandu?.bank_account_holder || 'Belum diisi'}</strong> (Kas Resmi Posyandu)
              </div>
            </div>
          </div>

          {/* Row 4: Kontak Ketua Posyandu */}
          <div className="place-detail-row">
            <div className="place-detail-icon-box">
              <Phone size={20} className="place-detail-icon" />
            </div>
            <div className="place-detail-content">
              <div className="place-detail-title">Kontak Ketua Posyandu</div>
              <p className="place-detail-value">
                {posyandu?.leader_phone || 'Belum diisi'}
              </p>
              <div className="place-detail-sub">
                {posyandu?.leader_name || 'Astrie Susanti'} • {posyandu?.leader_email || 'astree.kasihibu@gmail.com'}
              </div>
            </div>
          </div>

          {/* Row 5: Target Sasaran Siklus Hidup */}
          <div className="place-detail-row">
            <div className="place-detail-icon-box">
              <Users size={20} className="place-detail-icon" />
            </div>
            <div className="place-detail-content">
              <div className="place-detail-title">Target Sasaran Warga Siklus Hidup (ILP)</div>
              <p className="place-detail-value">
                {formBalita} Balita • {formBumil} Ibu Hamil • {formLansia} Lansia
              </p>
              <div className="place-detail-sub">
                Total Binaan: {formBalita + formBumil + formLansia} Jiwa di Lingkungan RW {posyandu?.rw || 'Belum diisi'}
              </div>
            </div>
          </div>

          {/* Row 6: Kumpulan Berkas Formulir Masuk (SPJ Hub) */}
          <div
            className="place-detail-row"
            style={{ cursor: 'pointer', background: '#f8fbff', borderRadius: '12px', padding: '1rem', margin: '0.4rem 0', border: '1px solid #dbeafe', transition: 'background 0.2s' }}
            onClick={() => switchTab('spj')}
            title="Klik untuk membuka tab Layanan & SPJ"
          >
            <div className="place-detail-icon-box">
              <FileText size={20} className="place-detail-icon" style={{ color: '#0052cc' }} />
            </div>
            <div className="place-detail-content">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div className="place-detail-title" style={{ color: '#0052cc', fontWeight: 600 }}>
                  Koleksi Berkas Formulir Terisi ({submissions.length} Berkas)
                </div>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0052cc', background: '#e0edff', padding: '3px 10px', borderRadius: '999px' }}>
                  Buka SPJ →
                </span>
              </div>
              <p className="place-detail-value" style={{ fontSize: '0.86rem', marginTop: '2px', color: '#1e293b' }}>
                {submissions.length > 0
                  ? `${submissions.length} formulir telah terkumpul dan siap digabungkan untuk cetak SPJ dan arsip Google Drive.`
                  : 'Belum ada berkas formulir terisi. Isi formulir lapangan untuk mengumpulkan berkas SPJ.'}
              </p>
              <div className="place-detail-sub" style={{ color: '#64748b' }}>
                ILP Balita/Lansia, STBM Sanitasi, SPM Pendidikan, TPK Stunting, DTKS Bansos
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* ======================================================== */}
      {/* TAB CONTENT: MEJA TIMBANG KILAT KADER & RUJUKAN RS      */}
      {/* ======================================================== */}
      {activeTab === 'timbang' && (
        <div className="place-tab-pane">
          {/* Form Input Kilat Meja Timbang */}
          <div className="fast-timbang-card">
            <div className="fast-timbang-header">
              <h3><Baby size={20} style={{ color: '#16a34a' }} /> Meja Timbang Kilat (30 Detik)</h3>
              <span style={{ fontSize: '0.78rem', background: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: '999px', fontWeight: 700 }}>
                Z-Score WHO Otomatis
              </span>
            </div>

            <form onSubmit={handleFastTimbang}>
              <div className="fast-timbang-input">
                <label>Balita terdaftar di Posyandu</label>
                <select required value={weighingMemberId} onChange={e=>{
                  const member=weighingMembers.find(m=>m.id===e.target.value);
                  setWeighingMemberId(member?.id??'');
                  setTimbangChildName(member?.full_name??'');setTimbangBirthDate(member?.birth_date??'');
                  setTimbangGender(member?.gender??'');setTimbangMotherName(member?.head_name??'');
                  setTimbangRt(member?.rt??'');setTimbangRw(member?.rw??'');
                  setTimbangWeight('');setTimbangHeight('');setTimbangArm('');setTimbangNotes('');
                  setTimbangVitA(false);setTimbangPmt(false);setTimbangResult(null);setMeasurementPosture('');
                }}><option value="">Pilih balita</option>{weighingMembers.map(m=><option key={m.id} value={m.id}>{m.full_name} · {m.birth_date}</option>)}</select>
                {!weighingMembers.length && <p>Belum ada balita terdaftar di Posyandu ini.</p>}
                <label>Posisi pengukuran</label><select required value={measurementPosture} onChange={e=>setMeasurementPosture(e.target.value)}>
                  <option value="">Pilih posisi</option><option value="BERDIRI">Berdiri</option><option value="TELENTANG">Telentang</option>
                </select>
              </div>
              <div className="fast-timbang-grid">
                <div className="fast-timbang-input">
                  <label>Nama Balita</label>
                  <input
                    type="text"
                    required
                    readOnly value={timbangChildName}
                    onChange={(e) => setTimbangChildName(e.target.value)}
                    placeholder="e.g. Rayyan"
                  />
                </div>
                <div className="fast-timbang-input">
                  <label>Nama Ibu / Wali</label>
                  <input
                    type="text"
                    required
                    readOnly value={timbangMotherName}
                    onChange={(e) => setTimbangMotherName(e.target.value)}
                    placeholder="e.g. Ny. Russtan"
                  />
                </div>
              </div>

              <div className="fast-timbang-grid">
                <div className="fast-timbang-input">
                  <label>Tanggal Lahir</label>
                  <input
                    type="date"
                    required
                    readOnly value={timbangBirthDate}
                    onChange={(e) => setTimbangBirthDate(e.target.value)}
                  />
                </div>
                <div className="fast-timbang-input">
                  <label>Jenis Kelamin</label>
                  <select disabled value={timbangGender} onChange={(e) => setTimbangGender(e.target.value as 'L' | 'P')}>
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div className="fast-timbang-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <div className="fast-timbang-input">
                  <label>Berat Badan (kg)</label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={timbangWeight}
                    onChange={(e) => setTimbangWeight(e.target.value)}
                    placeholder="e.g. 10.45"
                  />
                </div>
                <div className="fast-timbang-input">
                  <label>Tinggi Badan (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    required
                    value={timbangHeight}
                    onChange={(e) => setTimbangHeight(e.target.value)}
                    placeholder="e.g. 81.5"
                  />
                </div>
                <div className="fast-timbang-input">
                  <label>LiLA (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={timbangArm}
                    onChange={(e) => setTimbangArm(e.target.value)}
                    placeholder="e.g. 15.0"
                  />
                </div>
              </div>

              <div className="fast-timbang-checkboxes" style={{ marginTop: '0.75rem' }}>
                <label>
                  <input
                    type="checkbox"
                    checked={timbangVitA}
                    onChange={(e) => setTimbangVitA(e.target.checked)}
                  />
                  <span>Vitamin A Diberikan</span>
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={timbangPmt}
                    onChange={(e) => setTimbangPmt(e.target.checked)}
                  />
                  <span>Diberi PMT Makanan Tambahan</span>
                </label>
              </div>

              <div className="fast-timbang-input" style={{ marginBottom: '1rem' }}>
                <label>Catatan &amp; Saran Kader untuk Ibu</label>
                <textarea
                  rows={2}
                  value={timbangNotes}
                  onChange={(e) => setTimbangNotes(e.target.value)}
                  placeholder="e.g. Berat badan naik baik. Tetap berikan makanan tinggi protein hewani."
                />
              </div>

              <button type="submit" disabled={timbangSubmitting} className="fast-timbang-btn">
                {timbangSubmitting ? 'Menghitung Z-Score…' : 'Simpan & Hitung Z-Score Kilat'}
              </button>
            </form>

            {timbangResult && (
              <div style={{ marginTop: '1rem', padding: '1rem', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '12px' }}>
                <strong style={{ color: '#166534' }}>✓ Berhasil Disimpan ke KMS Digital Warga!</strong>
                <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#14532d' }}>
                  Pengukuran tersimpan. Menunggu penilaian petugas kesehatan.
                </p>
              </div>
            )}
          </div>

          {/* Rujukan Rumah Sakit Terverifikasi */}
          <div className="fast-timbang-card" style={{ borderColor: '#fecdd3' }}>
            <div className="fast-timbang-header">
              <h3><Building2 size={20} style={{ color: '#e11d48' }} /> Terbitkan Rujukan Rumah Sakit</h3>
              <span style={{ fontSize: '0.78rem', background: '#ffe4e6', color: '#9f1239', padding: '3px 10px', borderRadius: '999px', fontWeight: 700 }}>
                Faskes Terverifikasi
              </span>
            </div>
            <p style={{ fontSize: '0.85rem', color: '#64748b', margin: '0 0 1rem' }}>
              Jika balita mengalami risiko stunting akut, gizi buruk, atau penyakit infeksi, terbitkan tiket rujukan digital ke RSUD mitra.
            </p>

            <form onSubmit={handleCreateReferral}>
              <div className="fast-timbang-grid">
                <div className="fast-timbang-input">
                  <label>Rumah Sakit Tujuan</label>
                  <select value={referralHospital} onChange={(e) => setReferralHospital(e.target.value)}>
                    <option value="RSUD Kota Tangerang">RSUD Kota Tangerang (Modernland)</option>
                    <option value="RSUD Kabupaten Tangerang">RSUD Kabupaten Tangerang (Ahmad Yani)</option>
                    <option value="RSUD Tangerang Selatan">RSUD Tangerang Selatan (Pamulang)</option>
                    <option value="RSUP Dr. Sitanala Tangerang">RSUP Dr. Sitanala (Neglasari)</option>
                  </select>
                </div>
                <div className="fast-timbang-input">
                  <label>Tingkat Urgensi</label>
                  <select value={referralUrgency} onChange={(e) => setReferralUrgency(e.target.value)}>
                    <option value="SEDANG">Sedang (Jadwal Poli Rutin)</option>
                    <option value="TINGGI">Tinggi (Perlu Penanganan &lt; 3 Hari)</option>
                    <option value="MENDESAK_DARURAT">Mendesak / Darurat (IGD 24 Jam)</option>
                  </select>
                </div>
              </div>

              <div className="fast-timbang-input" style={{ marginBottom: '1rem' }}>
                <label>Poli / Diagnosa Rujukan</label>
                <input
                  type="text"
                  value={referralDiagnosis}
                  onChange={(e) => setReferralDiagnosis(e.target.value)}
                  placeholder="e.g. Poli Tumbuh Kembang / Stunting"
                />
              </div>

              <div className="fast-timbang-input" style={{ marginBottom: '1rem' }}>
                <label>Catatan Klinis dari Posyandu</label>
                <textarea
                  rows={2}
                  value={referralNotes}
                  onChange={(e) => setReferralNotes(e.target.value)}
                  placeholder="Jelaskan kondisi balita/lansia yang memerlukan rujukan..."
                />
              </div>

              <button
                type="submit"
                disabled={referralSubmitting}
                className="fast-timbang-btn"
                style={{ background: '#e11d48' }}
              >
                {referralSubmitting ? 'Menerbitkan Tiket Rujukan…' : 'Terbitkan Tiket Rujukan RS Terverifikasi'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: LAYANAN & SPJ BULANAN                     */}
      {/* ======================================================== */}
      {activeTab === 'spj' && (
        <div className="place-tab-pane">
          <div className="place-info-card" style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)', color: '#ffffff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: 'rgba(255,255,255,0.2)',
                  color: '#86efac',
                  padding: '3px 10px',
                  borderRadius: '999px',
                  fontSize: '0.72rem',
                  fontWeight: 800
                }}>
                  ● SPJ Siap Cetak & Dicairkan
                </span>
                <h3 style={{ margin: '6px 0 2px', fontSize: '1.25rem', fontWeight: 800 }}>
                  Periode {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                </h3>
                <p style={{ margin: 0, fontSize: '0.82rem', color: 'rgba(255,255,255,0.8)' }}>
                  Rekening Penerima: {posyandu?.bank_name || 'Belum diisi'} - {posyandu?.bank_account_number || 'Belum diisi'}
                </p>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '1rem' }}>
              <div style={{ background: 'rgba(255,255,255,0.12)', padding: '10px', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.8)' }}>Balita Hadir</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#ffffff' }}>—</div>
                <div style={{ fontSize: '0.7rem', color: '#93c5fd' }}>Data kehadiran belum tersedia</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.12)', padding: '10px', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.8)' }}>Bumil & Lansia</div>
                <div style={{ fontSize: '1.3rem', fontWeight: 900, color: '#ffffff' }}>—</div>
                <div style={{ fontSize: '0.7rem', color: '#93c5fd' }}>Data pemeriksaan belum tersedia</div>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.12)', padding: '10px', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.8)' }}>Anggaran SPJ</div>
                <div style={{ fontSize: '1.15rem', fontWeight: 900, color: '#ffffff' }}>Belum dicatat</div>
                <div style={{ fontSize: '0.7rem', color: '#93c5fd' }}>5 Kader + PMT</div>
              </div>
            </div>
          </div>

          {/* SECTION: DAFTAR FORMULIR & BERKAS TERISI (SPJ ARCHIVE) */}
          <div style={{ marginTop: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' }}>
                  Berkas Formulir Terisi ({submissions.length})
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                  Daftar laporan lapangan kader yang sudah disimpan & siap disertakan ke SPJ
                </p>
              </div>
              <Link
                to="/formulir"
                style={{
                  background: '#eff6ff',
                  color: '#0052cc',
                  border: '1px solid #bfdbfe',
                  borderRadius: '10px',
                  padding: '5px 12px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Plus size={14}/> Tambah Berkas
              </Link>
            </div>

            {submissions.length === 0 ? (
              <div style={{
                background: '#ffffff',
                border: '1.5px dashed #cbd5e1',
                borderRadius: '16px',
                padding: '2rem 1.5rem',
                textAlign: 'center',
                color: '#64748b'
              }}>
                <FileText size={32} style={{ color: '#94a3b8', margin: '0 auto 8px', display: 'block' }}/>
                <strong style={{ display: 'block', fontSize: '0.92rem', color: '#1e293b', marginBottom: '4px' }}>
                  Belum Ada Formulir Terisi Bulan Ini
                </strong>
                <p style={{ fontSize: '0.8rem', margin: '0 0 1rem' }}>
                  Isi formulir kunjungan ILP, STBM, atau SPM untuk mengumpulkan berkas SPJ.
                </p>
                <Link
                  to="/formulir"
                  className="primary-button"
                  style={{ display: 'inline-flex', padding: '0.6rem 1.2rem', fontSize: '0.82rem' }}
                >
                  Buka Katalog Formulir
                </Link>
              </div>
            ) : (
              <div className="place-submissions-list" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {submissions.map((sub, idx) => {
                  const tmpl = templates.find(t => t.id === sub.template_id);
                  const dateStr = sub.submitted_at
                    ? new Date(sub.submitted_at).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })
                    : 'Baru saja';

                  return (
                    <div
                      key={sub.id || idx}
                      style={{
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        borderRadius: '14px',
                        padding: '1rem',
                        boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <div>
                          <span style={{
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            color: '#0b4ec8',
                            background: '#eff6ff',
                            padding: '2px 8px',
                            borderRadius: '6px',
                            display: 'inline-block',
                            marginBottom: '4px'
                          }}>
                            {tmpl?.agency || 'DaraBaru Lapangan'}
                          </span>
                          <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                            {tmpl?.title || sub.template_id || 'Formulir Layanan'}
                          </h4>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                          {dateStr}
                        </span>
                      </div>

                      <p style={{
                        margin: 0,
                        fontSize: '0.82rem',
                        color: '#334155',
                        lineHeight: 1.45,
                        background: '#f8fafc',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        borderLeft: '3px solid #0052cc'
                      }}>
                        {sub.summary_text}
                      </p>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '2px' }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: '#16a34a',
                          background: '#dcfce7',
                          padding: '2px 8px',
                          borderRadius: '999px'
                        }}>
                          <CheckCircle2 size={12}/> Siap Cetak SPJ
                        </span>

                        {sub.latitude && sub.longitude ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.7rem',
                            fontWeight: 500,
                            color: '#0369a1',
                            background: '#e0f2fe',
                            padding: '2px 8px',
                            borderRadius: '999px'
                          }}>
                            <MapPin size={12}/> Geotag GPS Valid
                          </span>
                        ) : null}

                        {sub.followup_needed ? (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            color: '#b45309',
                            background: '#fef3c7',
                            padding: '2px 8px',
                            borderRadius: '999px'
                          }}>
                            <AlertCircle size={12}/> Rujukan Puskesmas
                          </span>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* TINDAKAN CETAK & REQUEST PRINT SPJ */}
          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '1.25rem',
            marginTop: '1.25rem'
          }}>
            <div style={{ marginBottom: '1rem' }}>
              <strong style={{ fontSize: '0.92rem', color: '#0f172a', display: 'block' }}>
                Pengajuan & Cetak Laporan SPJ
              </strong>
              <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
                Seluruh {submissions.length} berkas formulir di atas akan digabungkan secara otomatis ke dalam dokumen cetak SPJ bulanan.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={handlePrintSpj}
                style={{
                  flex: 1,
                  minWidth: '180px',
                  background: '#0052cc',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '0.85rem 1.25rem',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(0, 82, 204, 0.25)'
                }}
              >
                <Printer size={18} /> Cetak SPJ Resmi (PDF)
              </button>
              <button
                type="button"
                onClick={handleSendToDrive}
                disabled={driveSending}
                style={{
                  flex: 1,
                  minWidth: '180px',
                  background: '#059669',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '12px',
                  padding: '0.85rem 1.25rem',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  boxShadow: '0 4px 12px rgba(5, 150, 105, 0.25)'
                }}
              >
                <Send size={18} />
                {driveSending ? 'Mengirim ke Drive...' : 'Kirim ke Arsip Google Drive'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB CONTENT 3: DAFTAR KADER POSYANDU                     */}
      {/* ======================================================== */}
      {activeTab === 'kaders' && (
        <div className="place-tab-pane">
          {/* KARTU PROMOSI & UNDANGAN CALON KADER (WARGA-FIRST) */}
          <div
            style={{
              background: 'linear-gradient(135deg, #072a72 0%, #0052cc 65%, #0284c7 100%)',
              color: '#ffffff',
              borderRadius: '16px',
              padding: '1.15rem 1.25rem',
              marginBottom: '1.15rem',
              boxShadow: '0 8px 22px rgba(0, 82, 204, 0.2)'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  color: '#e0f2fe',
                  fontSize: '0.68rem',
                  fontWeight: 800,
                  padding: '3px 9px',
                  borderRadius: '999px',
                  letterSpacing: '0.03em'
                }}
              >
                ATURAN REKRUTMEN KADER (WARGA-FIRST)
              </span>
            </div>
            <h4 style={{ margin: '0 0 6px', fontSize: '0.98rem', fontWeight: 800, color: '#ffffff' }}>
              Promosikan Calon Kader untuk Buat Akun Warga Lebih Dahulu
            </h4>
            <p style={{ margin: '0 0 12px', fontSize: '0.8rem', color: 'rgba(255,255,255,0.9)', lineHeight: 1.45 }}>
              Sebelum Ketua Posyandu mendaftarkan email kader sebagai anggota, calon kader <strong>wajib mendaftar sebagai Warga</strong> dan <strong>melengkapi identitas diri &amp; keluarga</strong> di <strong>warga.darabaru.online</strong>. Setelah diangkat, akun mereka otomatis memiliki <strong>2-Switch (Akun Warga ⇄ Akun Kader)</strong>.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <a
                href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                  `Halo Ibu/Rekan Calon Kader ${posyandu?.name || 'Belum diisi'}! 👋\n\nSesuai aturan resmi DaraBaru, sebelum didaftarkan sebagai anggota Kader Posyandu, silakan:\n1️⃣ Buat akun Warga terlebih dahulu di https://warga.darabaru.online/masuk\n2️⃣ Isi lengkap Identitas Warga & Profil Keluarga (/warga/daftar atau /warga/keluarga)\n3️⃣ Kirimkan alamat email akun Anda kepada saya (${posyandu?.leader_name || 'Ketua Posyandu'}) untuk diangkat menjadi Kader Resmi.\n\nSetelah diangkat, akun Anda otomatis memiliki tombol 2-Switch untuk berpindah antara Akun Warga & Akun Kader!`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  background: '#25D366',
                  color: '#ffffff',
                  textDecoration: 'none',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '10px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 4px 10px rgba(37, 211, 102, 0.3)'
                }}
              >
                <MessageCircle size={15} /> Undang Calon Kader via WhatsApp
              </a>
              <button
                type="button"
                onClick={() => {
                  void navigator.clipboard.writeText('https://warga.darabaru.online/masuk');
                  setPromoCopied(true);
                  setTimeout(() => setPromoCopied(false), 2500);
                }}
                style={{
                  background: 'rgba(255,255,255,0.16)',
                  color: '#ffffff',
                  border: '1px solid rgba(255,255,255,0.35)',
                  padding: '0.55rem 0.95rem',
                  borderRadius: '10px',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  cursor: 'pointer'
                }}
              >
                {promoCopied ? <Check size={15} /> : <Share2 size={15} />}
                {promoCopied ? 'Tautan Warga Tersalin!' : 'Salin Link warga.darabaru.online'}
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800, color: '#0f172a' }}>
                Kader Posyandu ({kaders.length})
              </h3>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748b' }}>
                Daftar pengurus dan petugas pelayanan lapangan
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditKaderId(null);
                setKaderName('');
                setKaderNik('');
                setKaderEmail('');
                setKaderPhone('');
                setKaderRole('kader_posyandu');
                setKaderSk('');
                setIdentityCheckResult(null);
                setShowKaderModal(true);
              }}
              style={{
                background: '#0052cc',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.55rem 0.95rem',
                fontSize: '0.82rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                cursor: 'pointer'
              }}
            >
              <Plus size={15} /> Daftarkan Email Kader
            </button>
          </div>

          <div className="place-kader-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {kaders.map((k) => {
              const initials = k.full_name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              return (
                <div key={k.id} className="place-info-card" style={{ padding: '1rem', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div style={{
                        width: '42px',
                        height: '42px',
                        borderRadius: '50%',
                        background: '#eff6ff',
                        color: '#0b4ec8',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '1.5px solid #bfdbfe'
                      }}>
                        {initials}
                      </div>
                      <div>
                        <strong style={{ fontSize: '0.95rem', color: '#0f172a', display: 'block' }}>{k.full_name}</strong>
                        <span style={{ fontSize: '0.76rem', color: '#64748b' }}>Telp/WA: {k.phone} • {k.email}</span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
                      <span className={`badge ${k.role === 'ketua' ? 'green' : k.role === 'sekretaris' ? 'blue' : k.role === 'bendahara' ? 'amber' : 'blue'}`}>
                        {k.role === 'ketua' ? 'Ketua' : k.role === 'sekretaris' ? 'Sekretaris' : k.role === 'bendahara' ? 'Bendahara' : 'Kader'}
                      </span>
                      {k.status === 'pending_deactivation' ? (
                        <span style={{ fontSize: '0.68rem', fontWeight: 700, background: '#fef3c7', color: '#b45309', padding: '2px 7px', borderRadius: '999px', border: '1px solid #fde68a' }}>
                          Menunggu Verifikasi DaraBaru
                        </span>
                      ) : null}
                    </div>
                  </div>

                  {k.status === 'pending_deactivation' && k.deactivation_reason ? (
                    <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '8px', padding: '6px 10px', fontSize: '0.76rem', color: '#92400e' }}>
                      <strong>Alasan Penonaktifan (Sedang Diverifikasi Staff DaraBaru):</strong> {k.deactivation_reason}
                    </div>
                  ) : null}

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderTop: '1px solid #f1f5f9', paddingTop: '8px' }}>
                    <a
                      href={getWaUrl(k.phone, k.full_name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        flex: 1,
                        background: '#25D366',
                        color: '#ffffff',
                        borderRadius: '8px',
                        padding: '6px 12px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px'
                      }}
                    >
                      <MessageCircle size={15} /> Chat WhatsApp
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        setEditKaderId(k.id);
                        setKaderName(k.full_name);
                        setKaderNik(k.nik || '');
                        setKaderEmail(k.email);
                        setKaderPhone(k.phone);
                        setKaderRole(k.role);
                        setKaderSk(k.sk_number || '');
                        setIdentityCheckResult(null);
                        setShowKaderModal(true);
                        if (k.email) {
                          void handleCheckCitizenIdentity(k.email);
                        }
                      }}
                      style={{ background: '#f1f5f9', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', color: '#475569' }}
                      title="Edit Data Kader"
                    >
                      <Edit3 size={15} />
                    </button>

                    {k.role !== 'ketua' && k.status !== 'pending_deactivation' && (
                      <button
                        type="button"
                        onClick={() => handleDeleteKader(k.id, k.full_name)}
                        style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '8px', padding: '6px 10px', cursor: 'pointer', color: '#dc2626' }}
                        title="Ajukan Nonaktifkan Kader ke Staff DaraBaru"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB CONTENT 4: PENGATURAN (EDIT PROFIL & REKENING BJB)   */}
      {/* ======================================================== */}
      {activeTab === 'settings' && (
        <div className="place-tab-pane">
          <form onSubmit={handleSavePosyandu} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {/* Profil Posyandu */}
            <div className="place-info-card">
              <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', fontWeight: 800 }}>Profil & Wilayah</h4>
              <div className="place-kader-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>NAMA POSYANDU</label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>KETERANGAN JADWAL BUKA (NARASI SPJ)</label>
                  <input
                    type="text"
                    value={formSchedule}
                    onChange={(e) => setFormSchedule(e.target.value)}
                    placeholder="Contoh: Setiap Selasa Minggu Kedua (08.00 - 12.00 WIB)"
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>HARI BUKA POSYANDU (PISAHKAN KOMA)</label>
                  <input
                    type="text"
                    value={formOpenDays}
                    onChange={(e) => setFormOpenDays(e.target.value)}
                    placeholder="Contoh: Selasa, Jumat"
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>JAM BUKA (SPJ)</label>
                    <input
                      type="time"
                      value={formOpenTime}
                      onChange={(e) => setFormOpenTime(e.target.value)}
                      style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>JAM TUTUP (SPJ)</label>
                    <input
                      type="time"
                      value={formCloseTime}
                      onChange={(e) => setFormCloseTime(e.target.value)}
                      style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>STATUS LAYANAN</label>
                    <select
                      value={formIsOpenNow ? 'open' : 'closed'}
                      onChange={(e) => setFormIsOpenNow(e.target.value === 'open')}
                      style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                    >
                      <option value="open">Buka Sesuai Jadwal</option>
                      <option value="closed">Tutup Sementara</option>
                    </select>
                  </div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>RW</label>
                    <input
                      type="text"
                      value={formRw}
                      onChange={(e) => setFormRw(e.target.value)}
                      required
                      style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>RT</label>
                    <input
                      type="text"
                      value={formRt}
                      onChange={(e) => setFormRt(e.target.value)}
                      style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                    />
                  </div>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>ALAMAT BALAI WARGA</label>
                  <input
                    type="text"
                    value={formAddress}
                    onChange={(e) => setFormAddress(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>
            </div>

            {/* Rekening BJB */}
            <div className="place-info-card">
              <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', fontWeight: 800 }}>Rekening operasional</h4>
              <div className="place-kader-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>NOMOR REKENING</label>
                  <input
                    type="text"
                    value={formBankAccount}
                    onChange={(e) => setFormBankAccount(e.target.value)}
                    placeholder="Nomor rekening"
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>ATAS NAMA KAS POSYANDU</label>
                  <input
                    type="text"
                    value={formAccountHolder}
                    onChange={(e) => setFormAccountHolder(e.target.value)}
                    placeholder="POSYANDU KASIH IBU RW 07"
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>
            </div>

            {/* Target Sasaran */}
            <div className="place-info-card">
              <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', fontWeight: 800 }}>Target Sasaran Warga</h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>BALITA</label>
                  <input
                    type="number"
                    value={formBalita}
                    onChange={(e) => setFormBalita(Number(e.target.value))}
                    style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1', textAlign: 'center' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>BUMIL</label>
                  <input
                    type="number"
                    value={formBumil}
                    onChange={(e) => setFormBumil(Number(e.target.value))}
                    style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1', textAlign: 'center' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>LANSIA</label>
                  <input
                    type="number"
                    value={formLansia}
                    onChange={(e) => setFormLansia(Number(e.target.value))}
                    style={{ width: '100%', padding: '0.75rem 0.6rem', borderRadius: '10px', border: '1.5px solid #cbd5e1', textAlign: 'center' }}
                  />
                </div>
              </div>
            </div>

            {/* Kontak Ketua */}
            <div className="place-info-card">
              <h4 style={{ margin: '0 0 0.75rem', fontSize: '0.95rem', fontWeight: 800 }}>Ketua Posyandu</h4>
              <div className="place-kader-list" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>NAMA KETUA</label>
                  <input
                    type="text"
                    value={formLeaderName}
                    onChange={(e) => setFormLeaderName(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '3px' }}>NO TELEPON / WHATSAPP</label>
                  <input
                    type="tel"
                    value={formLeaderPhone}
                    onChange={(e) => setFormLeaderPhone(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.75rem 1rem', borderRadius: '10px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              style={{
                width: '100%',
                background: '#0052cc',
                color: '#ffffff',
                border: 'none',
                borderRadius: '14px',
                padding: '0.9rem 1.5rem',
                fontWeight: 700,
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0, 82, 204, 0.25)'
              }}
            >
              <Save size={18} /> {saving ? 'Menyimpan...' : 'Simpan profil dan rekening'}
            </button>
          </form>
        </div>
      )}

      {/* ========================================================= */}
      {/* HIDDEN PRINTABLE SPJ OFFICIAL TEMPLATE (@media print)     */}
      {/* ========================================================= */}
      <div className="spj-print-template" id="printable-spj">
        <div className="spj-kop-print">
          <h2>Rekap Posyandu</h2>
          <h3>{posyandu?.district} • {posyandu?.subdistrict}</h3>
          <h2 style={{ marginTop: '2px' }}>
            {posyandu?.name?.toUpperCase() || 'Belum diisi'}
          </h2>
          <p>
            Sekretariat: {posyandu?.address || 'Belum diisi'} • 
          </p>
        </div>

        <div className="spj-title-print">
          <h1>SURAT PERTANGGUNGJAWABAN (SPJ) & REKAPITULASI PELAYANAN</h1>
          <p>Periode: {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</p>
          <p style={{ fontSize: '9pt', marginTop: '2px' }}>
            Rekening Kas Operasional: <strong>{posyandu?.bank_name || 'Belum diisi'} - {posyandu?.bank_account_number || 'Belum diisi'}</strong> a.n <strong>{posyandu?.bank_account_holder || 'Belum diisi'}</strong>
          </p>
        </div>

        <div style={{ marginBottom: '10px', fontSize: '9pt' }}>
          <div><strong>Nama Posyandu</strong>: {posyandu?.name || 'Belum diisi'}</div>
          <div><strong>Wilayah Kerja</strong>: RW {posyandu?.rw || 'Belum diisi'} / RT {posyandu?.rt || 'Belum diisi'}, Kelurahan {posyandu?.subdistrict || 'Belum diisi'}</div>
          <div><strong>Ketua Posyandu</strong>: {posyandu?.leader_name || 'Belum diisi'} (Telp: {posyandu?.leader_phone || 'Belum diisi'})</div>
        </div>

        <h4>Rekap formulir tersimpan</h4>
        <p>Jumlah berkas pada daftar saat ini: {submissions.length}</p>
        <table className="spj-table-print"><thead><tr><th>Formulir</th><th>Waktu</th><th>Ringkasan</th></tr></thead>
          <tbody>{submissions.map((row:any)=><tr key={row.id}><td>{row.template_id}</td><td>{row.submitted_at}</td><td>{row.summary_text}</td></tr>)}</tbody>
        </table>
        <p>Realisasi biaya dan distribusi paket belum dicatat pada rekap ini.</p>
        <div className="spj-sign-row-print">
          <div className="spj-sign-box-print">
            <div>Mengetahui,</div>
            <div style={{ fontWeight: 'bold' }}>Ketua RW {posyandu?.rw}</div>
            <div className="spj-sign-space-print"></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>( ____________________ )</div>
          </div>

          <div className="spj-sign-box-print">
            <div>Tangerang, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div style={{ fontWeight: 'bold' }}>Ketua Posyandu {posyandu?.name || 'Belum diisi'}</div>
            <div className="spj-sign-space-print"></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>
              ( {posyandu?.leader_name || 'Belum diisi'} )
            </div>
            <div style={{ fontSize: '8pt', color: '#64748b' }}>SK: 411.2/04/Kel-CI/2026</div>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH/EDIT KADER */}
      {showKaderModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem', fontWeight: 800 }}>
              {editKaderId ? 'Edit Data Kader' : 'Daftarkan Email Warga sebagai Kader'}
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: '#64748b', lineHeight: 1.4 }}>
              Masukkan email akun warga yang telah melengkapi identitas di <strong>warga.darabaru.online</strong>. Sistem akan memfilter kelengkapan identitas sebelum mengangkat kader.
            </p>

            <form onSubmit={handleSaveKader} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                  1. EMAIL AKUN WARGA (WAJIB TERDAFTAR DI WARGA.DARABARU.ONLINE)
                </label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="email"
                    value={kaderEmail}
                    onChange={(e) => {
                      setKaderEmail(e.target.value);
                      setIdentityCheckResult(null);
                    }}
                    placeholder="contoh: kader@gmail.com"
                    required
                    style={{ flex: 1, padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                  <button
                    type="button"
                    onClick={() => void handleCheckCitizenIdentity()}
                    disabled={identityChecking || !kaderEmail.trim()}
                    style={{
                      padding: '0 0.9rem',
                      borderRadius: '8px',
                      border: '1.5px solid #0052cc',
                      background: '#eff6ff',
                      color: '#0052cc',
                      fontWeight: 700,
                      fontSize: '0.78rem',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap'
                    }}
                  >
                    {identityChecking ? 'Mengecek...' : '🔍 Cek Identitas'}
                  </button>
                </div>
              </div>

              {identityCheckResult && (
                <div
                  style={{
                    padding: '0.75rem 0.9rem',
                    borderRadius: '10px',
                    background: identityCheckResult.is_complete ? '#f0fdf4' : '#fffbeb',
                    border: `1.5px solid ${identityCheckResult.is_complete ? '#86efac' : '#fcd34d'}`,
                    fontSize: '0.8rem'
                  }}
                >
                  {identityCheckResult.is_complete ? (
                    <div style={{ color: '#166534' }}>
                      <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                        <CheckCircle2 size={16} /> Identitas Warga Lengkap &amp; Terverifikasi
                      </strong>
                      <div>
                        Data ditemukan: <strong>{identityCheckResult.full_name}</strong> ({identityCheckResult.phone || 'No HP terdata'}). Siap diangkat menjadi Kader Posyandu!
                      </div>
                    </div>
                  ) : (
                    <div style={{ color: '#92400e' }}>
                      <strong style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        <AlertCircle size={16} /> {identityCheckResult.exists ? 'Identitas Warga Belum Lengkap!' : 'Email Belum Terdaftar sebagai Warga!'}
                      </strong>
                      <div style={{ marginBottom: '6px' }}>
                        Belum lengkap: <strong>{(identityCheckResult.missing_fields || []).join(', ')}</strong>. Minta calon kader login ke <strong>warga.darabaru.online</strong> terlebih dahulu.
                      </div>
                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent(
                          `Halo, untuk dapat diangkat menjadi Kader di ${posyandu?.name || 'Posyandu'}, mohon lengkapi dulu pendaftaran akun & identitas Warga Anda (${kaderEmail}) di https://warga.darabaru.online ya. Terima kasih!`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                          background: '#25D366',
                          color: '#ffffff',
                          textDecoration: 'none',
                          padding: '4px 10px',
                          borderRadius: '6px',
                          fontWeight: 700,
                          fontSize: '0.75rem'
                        }}
                      >
                        <MessageCircle size={13} /> Kirim Pengingat WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>NAMA LENGKAP KADER (SESUAI IDENTITAS WARGA)</label>
                <input
                  type="text"
                  value={kaderName}
                  onChange={(e) => setKaderName(e.target.value)}
                  required
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>NIK (KTP)</label>
                <input
                  type="text"
                  value={kaderNik}
                  onChange={(e) => setKaderNik(e.target.value)}
                  placeholder="3671..."
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>NO TELEPON / WA</label>
                  <input
                    type="tel"
                    value={kaderPhone}
                    onChange={(e) => setKaderPhone(e.target.value)}
                    required
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>PERAN POSYANDU</label>
                  <select
                    value={kaderRole}
                    onChange={(e) => setKaderRole(e.target.value)}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="kader_posyandu">Kader Posyandu</option>
                    <option value="sekretaris">Sekretaris</option>
                    <option value="bendahara">Bendahara</option>
                    <option value="jumantik">Jumantik</option>
                    <option value="ketua">Ketua Posyandu</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>NOMOR SK (OPSIONAL)</label>
                <input
                  type="text"
                  value={kaderSk}
                  onChange={(e) => setKaderSk(e.target.value)}
                  placeholder="411.2/04/Kel-CI/2026"
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowKaderModal(false)}
                  style={{ padding: '0.7rem 1.2rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontWeight: 600 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || (identityCheckResult !== null && !identityCheckResult.is_complete)}
                  style={{
                    padding: '0.7rem 1.4rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: identityCheckResult !== null && !identityCheckResult.is_complete ? '#94a3b8' : '#0052cc',
                    color: '#ffffff',
                    cursor: identityCheckResult !== null && !identityCheckResult.is_complete ? 'not-allowed' : 'pointer',
                    fontWeight: 700
                  }}
                >
                  {saving ? 'Menyimpan...' : 'Angkat & Simpan Kader'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL BUAT ACARA POSYANDU OLEH KETUA (WAJIB >= HARI H) */}
      {showEventModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
            }}
          >
            <h3 style={{ margin: '0 0 0.35rem', fontSize: '1.15rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <Calendar size={18} color="#16a34a" />
              <span>Buat Jadwal Acara Posyandu</span>
            </h3>
            <p style={{ margin: '0 0 1rem', fontSize: '0.8rem', color: '#64748b', lineHeight: 1.4 }}>
              Acara hanya dapat dijadwalkan untuk <strong>hari ini atau setelahnya</strong> (tidak dapat memilih tanggal yang sudah lewat). Notifikasi otomatis dikirim ke warga member Posyandu.
            </p>

            <form onSubmit={handleCreateEvent} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                  NAMA ACARA / KEGIATAN POSYANDU
                </label>
                <input
                  type="text"
                  required
                  value={evTitle}
                  onChange={(e) => setEvTitle(e.target.value)}
                  placeholder="Contoh: Penimbangan Balita, PMT & Cek Tensi Lansia"
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                    JENIS KEGIATAN
                  </label>
                  <select
                    value={evType}
                    onChange={(e) => setEvType(e.target.value)}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="ilp_bulanan">Pelayanan ILP Bulanan</option>
                    <option value="imunisasi">Imunisasi & Vitamin A</option>
                    <option value="pmt">Pembagian PMT Gizi</option>
                    <option value="penyuluhan">Penyuluhan Kesehatan</option>
                    <option value="lainnya">Kegiatan Lainnya</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                    SASARAN UTAMA
                  </label>
                  <select
                    value={evTargetGroup}
                    onChange={(e) => setEvTargetGroup(e.target.value)}
                    style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  >
                    <option value="semua">Semua Siklus Hidup</option>
                    <option value="balita">Balita (0-59 Bulan)</option>
                    <option value="bumil">Ibu Hamil & Menyusui</option>
                    <option value="lansia">Dewasa & Lansia</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1fr', gap: '0.6rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '3px' }}>
                    TANGGAL (MIN HARI H)
                  </label>
                  <input
                    type="date"
                    required
                    min={todayIso}
                    value={evDate}
                    onChange={(e) => setEvDate(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.6rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '3px' }}>
                    JAM BUKA
                  </label>
                  <input
                    type="time"
                    required
                    value={evStartTime}
                    onChange={(e) => setEvStartTime(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '3px' }}>
                    JAM SELESAI
                  </label>
                  <input
                    type="time"
                    required
                    value={evEndTime}
                    onChange={(e) => setEvEndTime(e.target.value)}
                    style={{ width: '100%', padding: '0.65rem 0.5rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                  LOKASI PELAKSANAAN
                </label>
                <input
                  type="text"
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '3px' }}>
                  PESAN UNTUK NOTIFIKASI WARGA (OPSIONAL)
                </label>
                <textarea
                  rows={2}
                  value={evDesc}
                  onChange={(e) => setEvDesc(e.target.value)}
                  placeholder="Contoh: Harap membawa Buku KIA/KMS dan QR Warga DaraBaru."
                  style={{ width: '100%', padding: '0.7rem 0.9rem', borderRadius: '8px', border: '1.5px solid #cbd5e1' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowEventModal(false)}
                  style={{ padding: '0.7rem 1.2rem', borderRadius: '10px', border: '1px solid #cbd5e1', background: '#f8fafc', cursor: 'pointer', fontWeight: 600 }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingEvent}
                  style={{
                    padding: '0.7rem 1.4rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#16a34a',
                    color: '#ffffff',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  {savingEvent ? 'Menyimpan…' : 'Terbitkan Acara & Kirim Notif'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
