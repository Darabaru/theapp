import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Trash2,
  X
} from 'lucide-react';
import type { FamilyEvent } from './types';
import { saveFamilyEvent, cancelFamilyEvent, parseFamilyError } from './familyApi';

interface FamilyCalendarProps {
  client: SupabaseClient;
  events: FamilyEvent[];
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export function FamilyCalendar({ client, events, onRefresh, onError }: FamilyCalendarProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingEvent, setEditingEvent] = useState<FamilyEvent | null>(null);
  const [busy, setBusy] = useState(false);

  // Form states
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [location, setLocation] = useState('');
  const [startDateStr, setStartDateStr] = useState('');
  const [startTimeStr, setStartTimeStr] = useState('09:00');
  const [endDateStr, setEndDateStr] = useState('');
  const [endTimeStr, setEndTimeStr] = useState('10:00');
  const [reminderMinutes, setReminderMinutes] = useState<number | null>(null);

  const today = new Date();
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];

  const getDaysArray = () => {
    const days: Date[] = [];
    const base = new Date(selectedDate);
    base.setDate(base.getDate() - 3);
    for (let i = 0; i < 7; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      days.push(d);
    }
    return days;
  };

  const daysStrip = getDaysArray();

  const isSameDay = (d1: Date, d2: Date) => {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  };

  const dayEvents = events.filter((ev) => {
    if (ev.cancelled_at) return false;
    const start = new Date(ev.starts_at);
    const end = new Date(ev.ends_at);
    const sel = new Date(selectedDate);
    sel.setHours(0, 0, 0, 0);
    const selNext = new Date(sel);
    selNext.setDate(selNext.getDate() + 1);
    return start < selNext && end >= sel;
  });

  const openAddModal = () => {
    const d = selectedDate;
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const dateFormatted = `${yyyy}-${mm}-${dd}`;

    setEditingEvent(null);
    setTitle('');
    setDetails('');
    setLocation('');
    setStartDateStr(dateFormatted);
    setStartTimeStr('09:00');
    setEndDateStr(dateFormatted);
    setEndTimeStr('10:00');
    setReminderMinutes(null);
    setShowAddModal(true);
  };

  const openEditModal = (ev: FamilyEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setDetails(ev.details || '');
    setLocation(ev.location || '');

    const start = new Date(ev.starts_at);
    const end = new Date(ev.ends_at);

    const sYyyy = start.getFullYear();
    const sMm = String(start.getMonth() + 1).padStart(2, '0');
    const sDd = String(start.getDate()).padStart(2, '0');
    setStartDateStr(`${sYyyy}-${sMm}-${sDd}`);
    setStartTimeStr(
      `${String(start.getHours()).padStart(2, '0')}:${String(start.getMinutes()).padStart(2, '0')}`
    );

    const eYyyy = end.getFullYear();
    const eMm = String(end.getMonth() + 1).padStart(2, '0');
    const eDd = String(end.getDate()).padStart(2, '0');
    setEndDateStr(`${eYyyy}-${eMm}-${eDd}`);
    setEndTimeStr(
      `${String(end.getHours()).padStart(2, '0')}:${String(end.getMinutes()).padStart(2, '0')}`
    );

    setReminderMinutes(ev.reminder_minutes ?? null);
    setShowAddModal(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onError('Judul kegiatan wajib diisi');
      return;
    }

    try {
      setBusy(true);
      const startsAt = new Date(`${startDateStr}T${startTimeStr}:00+07:00`).toISOString();
      const endsAt = new Date(`${endDateStr}T${endTimeStr}:00+07:00`).toISOString();

      if (new Date(endsAt) <= new Date(startsAt)) {
        onError('Waktu selesai harus setelah waktu mulai kegiatan');
        setBusy(false);
        return;
      }

      await saveFamilyEvent(client, {
        id: editingEvent ? editingEvent.id : null,
        expectedRevision: editingEvent ? editingEvent.revision : null,
        title: title.trim(),
        details: details.trim(),
        location: location.trim(),
        startsAt,
        endsAt,
        reminderMinutes: (reminderMinutes as 0 | 10 | 30 | 60 | 1440 | null) ?? null
      });

      setShowAddModal(false);
      await onRefresh();
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal menyimpan kegiatan keluarga'));
    } finally {
      setBusy(false);
    }
  };

  const handleCancelEvent = async (id: string) => {
    if (!window.confirm('Batalkan kegiatan keluarga ini?')) return;
    try {
      setBusy(true);
      await cancelFamilyEvent(client, id);
      setShowAddModal(false);
      await onRefresh();
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal membatalkan kegiatan'));
    } finally {
      setBusy(false);
    }
  };

  const formatEventTime = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta'
    });
  };

  return (
    <section className="family-calendar-card" aria-label="Kalender Kegiatan Keluarga">
      {/* Month & Nav header */}
      <div className="cal-header-row">
        <h2 className="cal-month-title">
          <CalendarIcon size={16} className="text-blue-600" />
          <span>
            {selectedDate.toLocaleDateString('id-ID', {
              month: 'long',
              year: 'numeric'
            })}
          </span>
        </h2>
        <div className="cal-nav-buttons">
          <button
            type="button"
            className="cal-nav-pill-btn"
            onClick={() => {
              const d = new Date(selectedDate);
              d.setDate(d.getDate() - 7);
              setSelectedDate(d);
            }}
            title="Minggu Sebelumnya"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            className="cal-nav-pill-btn"
            onClick={() => setSelectedDate(new Date())}
          >
            Hari Ini
          </button>
          <button
            type="button"
            className="cal-nav-pill-btn"
            onClick={() => {
              const d = new Date(selectedDate);
              d.setDate(d.getDate() + 7);
              setSelectedDate(d);
            }}
            title="Minggu Berikutnya"
          >
            <ChevronRight size={14} />
          </button>
          <button
            type="button"
            className="cal-nav-pill-btn primary"
            onClick={openAddModal}
          >
            <Plus size={13} />
            <span>Kegiatan</span>
          </button>
        </div>
      </div>

      {/* 7-Day Capsule Strip */}
      <div className="cal-days-row" role="tablist" aria-label="Deret 7 Hari">
        {daysStrip.map((day, idx) => {
          const isSelected = isSameDay(day, selectedDate);
          const hasEvents = events.some((ev) => {
            if (ev.cancelled_at) return false;
            const start = new Date(ev.starts_at);
            const end = new Date(ev.ends_at);
            const d = new Date(day);
            d.setHours(0, 0, 0, 0);
            const dNext = new Date(d);
            dNext.setDate(dNext.getDate() + 1);
            return start < dNext && end >= d;
          });

          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={isSelected}
              className={`cal-day-capsule ${isSelected ? 'active' : ''}`}
              onClick={() => setSelectedDate(day)}
            >
              <span className="cal-day-name">{dayNames[day.getDay()]}</span>
              <span className="cal-day-num">{day.getDate()}</span>
              {hasEvents && <span className="cal-day-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {/* Agenda for selected day */}
      <div className="cal-agenda-block" aria-live="polite">
        {dayEvents.length === 0 ? (
          <div className="cal-agenda-empty">
            <span>Tidak ada kegiatan keluarga pada tanggal ini.</span>
          </div>
        ) : (
          dayEvents.map((ev) => (
            <div
              key={ev.id}
              className="cal-agenda-card"
              onClick={() => openEditModal(ev)}
              role="button"
              tabIndex={0}
              title="Ketuk untuk melihat atau mengedit kegiatan"
            >
              <span className="cal-agenda-time-pill">
                <Clock size={11} style={{ display: 'inline', marginRight: 3 }} />
                {formatEventTime(ev.starts_at)} - {formatEventTime(ev.ends_at)} WIB
              </span>
              <div className="cal-agenda-info">
                <h4 className="cal-agenda-title">{ev.title}</h4>
                {ev.location && (
                  <p className="cal-agenda-sub">
                    <MapPin size={11} />
                    <span>{ev.location}</span>
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal: Tambah / Edit Kegiatan */}
      {showAddModal && (
        <div className="family-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="family-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <h3>{editingEvent ? 'Ubah Kegiatan Keluarga' : 'Tambah Kegiatan Keluarga'}</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowAddModal(false)}
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveEvent} className="modal-body-form">
              <div className="form-group">
                <label className="form-label" htmlFor="event-title">
                  Judul Kegiatan *
                </label>
                <input
                  id="event-title"
                  type="text"
                  required
                  maxLength={120}
                  className="form-input"
                  placeholder="Contoh: Belanja Bulanan, Arisan Keluarga"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Waktu Mulai *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={startDateStr}
                    onChange={(e) => setStartDateStr(e.target.value)}
                  />
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={startTimeStr}
                    onChange={(e) => setStartTimeStr(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Waktu Selesai *</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                  <input
                    type="date"
                    required
                    className="form-input"
                    value={endDateStr}
                    onChange={(e) => setEndDateStr(e.target.value)}
                  />
                  <input
                    type="time"
                    required
                    className="form-input"
                    value={endTimeStr}
                    onChange={(e) => setEndTimeStr(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="event-loc">
                  Lokasi (Opsional)
                </label>
                <input
                  id="event-loc"
                  type="text"
                  maxLength={240}
                  className="form-input"
                  placeholder="Contoh: Pasar Anyar, Rumah Kakek"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="event-details">
                  Catatan (Opsional)
                </label>
                <textarea
                  id="event-details"
                  rows={2}
                  maxLength={2000}
                  className="form-textarea"
                  placeholder="Catatan tambahan untuk keluarga..."
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                />
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: editingEvent ? 'space-between' : 'flex-end',
                  alignItems: 'center',
                  marginTop: '0.5rem',
                  gap: '0.5rem'
                }}
              >
                {editingEvent && (
                  <button
                    type="button"
                    className="cal-nav-pill-btn"
                    style={{ color: '#dc2626', borderColor: '#fca5a5', background: '#fef2f2' }}
                    onClick={() => handleCancelEvent(editingEvent.id)}
                    disabled={busy}
                  >
                    <Trash2 size={13} />
                    <span>Hapus Kegiatan</span>
                  </button>
                )}
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="cal-nav-pill-btn"
                    onClick={() => setShowAddModal(false)}
                    disabled={busy}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="notes-add-btn"
                    disabled={busy}
                  >
                    {busy ? 'Menyimpan…' : 'Simpan Kegiatan'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
