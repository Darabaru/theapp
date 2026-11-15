import type {SupabaseClient} from '@supabase/supabase-js';
import type {
  FamilySpace,
  FamilyNote,
  FamilyEvent,
  FamilyNoteElement,
  NoteElementInput,
  FamilyPost,
  FamilyPostComment,
  NoteColor
} from './types';

export function parseFamilyError(err: unknown, defaultMessage = 'Terjadi kesalahan sistem'): string {
  if (!err) return defaultMessage;
  const anyErr = err as { code?: string; message?: string };
  const code = anyErr.code;
  const msg = anyErr.message || '';

  if (code === '42501' || msg.includes('42501') || msg.includes('Akses keluarga ditolak')) {
    return 'Akses ditolak: Anda belum terdaftar atau belum disetujui sebagai anggota keluarga di rumah ini.';
  }
  if (code === '40001' || msg.includes('40001') || msg.includes('sudah diubah')) {
    return 'Konten telah diubah oleh anggota keluarga lain. Silakan muat versi terbaru agar perubahan tidak tertimpa.';
  }
  if (code === '54000' || msg.includes('54000') || msg.includes('Batas')) {
    return 'Batas maksimum catatan/kabar keluarga telah tercapai. Silakan arsipkan catatan lama yang sudah tidak aktif.';
  }
  if (code === 'P0002' || msg.includes('P0002') || msg.includes('tidak ditemukan')) {
    return 'Catatan atau kegiatan tidak ditemukan (mungkin telah diarsipkan atau dihapus oleh anggota lain).';
  }
  if (code === '22023' || msg.includes('22023')) {
    return `Pengaturan atau isian tidak valid: ${msg.replace(/.*exception:\s*/, '')}`;
  }
  return msg || defaultMessage;
}

export async function getFamilySpace(client: SupabaseClient): Promise<FamilySpace> {
  const { data, error } = await client.rpc('get_family_space');
  if (error) throw error;
  return data as FamilySpace;
}

export async function listFamilyNotes(
  client: SupabaseClient,
  archived: boolean,
  limit = 50,
  before: string | null = null
): Promise<FamilyNote[]> {
  const { data, error } = await client.rpc('list_family_notes', {
    p_archived: archived,
    p_limit: limit,
    p_before: before
  });
  if (error) throw error;
  return (data || []) as FamilyNote[];
}

export interface SaveFamilyNoteParams {
  id: string | null;
  expectedRevision: number | null;
  title: string;
  body: string;
  color: NoteColor;
  x: number;
  y: number;
  width?: number;
  height?: number;
  rotation?: number;
  days?: 1 | 3 | 7 | 30 | null;
  until?: string | null;
}

export async function saveFamilyNote(
  client: SupabaseClient,
  params: SaveFamilyNoteParams
): Promise<FamilyNote> {
  const { data, error } = await client.rpc('save_family_note', {
    p_id: params.id,
    p_expected_revision: params.expectedRevision,
    p_title: params.title.trim(),
    p_body: params.body,
    p_color: params.color,
    p_x: Math.round(params.x),
    p_y: Math.round(params.y),
    p_width: Math.round(params.width ?? 240),
    p_height: Math.round(params.height ?? 240),
    p_rotation: Math.round(params.rotation ?? 0),
    p_days: params.days ?? null,
    p_until: params.until ?? null
  });
  if (error) throw error;
  return data as FamilyNote;
}

export interface MoveFamilyNoteParams {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  layer: number;
}

export async function moveFamilyNote(
  client: SupabaseClient,
  params: MoveFamilyNoteParams
): Promise<FamilyNote> {
  // Constrain to backend boundary checks
  const safeX = Math.max(0, Math.min(4000 - params.width, Math.round(params.x)));
  const safeY = Math.max(0, Math.min(4000 - params.height, Math.round(params.y)));
  const safeWidth = Math.max(160, Math.min(600, Math.round(params.width)));
  const safeHeight = Math.max(160, Math.min(800, Math.round(params.height)));
  const safeRotation = Math.max(-8, Math.min(8, Math.round(params.rotation)));
  const safeLayer = Math.max(0, Math.min(1000000, Math.round(params.layer)));

  const { data, error } = await client.rpc('move_family_note', {
    p_id: params.id,
    p_x: safeX,
    p_y: safeY,
    p_width: safeWidth,
    p_height: safeHeight,
    p_rotation: safeRotation,
    p_layer: safeLayer
  });
  if (error) throw error;
  return data as FamilyNote;
}

export async function setFamilyNoteArchived(
  client: SupabaseClient,
  id: string,
  archived: boolean,
  days: 1 | 3 | 7 | 30 | null = null,
  until: string | null = null
): Promise<FamilyNote> {
  const { data, error } = await client.rpc('set_family_note_archived', {
    p_id: id,
    p_archived: archived,
    p_days: days,
    p_until: until
  });
  if (error) throw error;
  return data as FamilyNote;
}

export async function listFamilyEvents(
  client: SupabaseClient,
  fromIso: string,
  toIso: string
): Promise<FamilyEvent[]> {
  const { data, error } = await client.rpc('list_family_events', {
    p_from: fromIso,
    p_to: toIso
  });
  if (error) throw error;
  return (data || []) as FamilyEvent[];
}

export interface SaveFamilyEventParams {
  id: string | null;
  expectedRevision: number | null;
  title: string;
  details: string;
  location: string;
  startsAt: string;
  endsAt: string;
  reminderMinutes: 0 | 10 | 30 | 60 | 1440 | null;
}

export async function saveFamilyEvent(
  client: SupabaseClient,
  params: SaveFamilyEventParams
): Promise<FamilyEvent> {
  const { data, error } = await client.rpc('save_family_event', {
    p_id: params.id,
    p_expected_revision: params.expectedRevision,
    p_title: params.title.trim(),
    p_details: params.details.trim(),
    p_location: params.location.trim(),
    p_starts_at: params.startsAt,
    p_ends_at: params.endsAt,
    p_reminder_minutes: params.reminderMinutes
  });
  if (error) throw error;
  return data as FamilyEvent;
}

export async function cancelFamilyEvent(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.rpc('cancel_family_event', { p_id: id });
  if (error) throw error;
}

export async function getFamilyNoteElements(
  client: SupabaseClient,
  noteId: string
): Promise<FamilyNoteElement[]> {
  const { data, error } = await client.rpc('get_family_note_elements', {
    p_note_id: noteId
  });
  if (error) throw error;
  return (data || []) as FamilyNoteElement[];
}

export async function saveFamilyNoteElements(
  client: SupabaseClient,
  noteId: string,
  expectedRevision: number,
  elements: NoteElementInput[]
): Promise<{ note: FamilyNote; elements: FamilyNoteElement[] }> {
  // Ensure elements meet coordinate checks (0..1000) and layer order
  const validatedElements = elements.map((el) => {
    const width = Math.max(20, Math.min(1000, Math.round(el.width)));
    const height = el.kind === 'image' ? width : Math.max(20, Math.min(1000, Math.round(el.height)));
    const x = Math.max(0, Math.min(1000 - width, Math.round(el.x)));
    const y = Math.max(0, Math.min(1000 - height, Math.round(el.y)));
    const rotation = Math.max(-45, Math.min(45, Math.round(el.rotation || 0)));

    return {
      kind: el.kind,
      x,
      y,
      width,
      height,
      rotation,
      text: el.text || undefined,
      media_path: el.media_path || undefined,
      ink_data: el.ink_data || undefined
    };
  });

  const { data, error } = await client.rpc('save_family_note_elements', {
    p_note_id: noteId,
    p_expected_revision: expectedRevision,
    p_elements: validatedElements
  });
  if (error) throw error;
  return data as { note: FamilyNote; elements: FamilyNoteElement[] };
}

export async function listFamilyPosts(
  client: SupabaseClient,
  limit = 30,
  before: string | null = null
): Promise<FamilyPost[]> {
  const { data, error } = await client.rpc('list_family_posts', {
    p_limit: limit,
    p_before: before
  });
  if (error) throw error;
  return (data || []) as FamilyPost[];
}

export interface SaveFamilyPostParams {
  id: string | null;
  expectedRevision: number | null;
  body: string;
  imagePath?: string | null;
}

export async function saveFamilyPost(
  client: SupabaseClient,
  params: SaveFamilyPostParams
): Promise<FamilyPost> {
  const { data, error } = await client.rpc('save_family_post', {
    p_id: params.id,
    p_expected_revision: params.expectedRevision,
    p_body: params.body.trim(),
    p_image_path: params.imagePath ?? null
  });
  if (error) throw error;
  return data as FamilyPost;
}

export async function deleteFamilyPost(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.rpc('delete_family_post', { p_id: id });
  if (error) throw error;
}

// Media Cache & Loader
const mediaUrlCache = new Map<string, { url: string; refCount: number }>();

export async function getAuthenticatedMediaUrl(
  client: SupabaseClient,
  mediaPath: string
): Promise<string> {
  if (!mediaPath) return '';
  const cached = mediaUrlCache.get(mediaPath);
  if (cached) {
    cached.refCount++;
    return cached.url;
  }

  const { data, error } = await client.storage
    .from('family-media')
    .download(mediaPath);

  if (error || !data) {
    throw error || new Error('Gagal memuat gambar media keluarga');
  }

  const objectUrl = URL.createObjectURL(data);
  mediaUrlCache.set(mediaPath, { url: objectUrl, refCount: 1 });
  return objectUrl;
}

export function releaseAuthenticatedMediaUrl(mediaPath: string): void {
  if (!mediaPath) return;
  const cached = mediaUrlCache.get(mediaPath);
  if (!cached) return;
  cached.refCount--;
  if (cached.refCount <= 0) {
    URL.revokeObjectURL(cached.url);
    mediaUrlCache.delete(mediaPath);
  }
}

export function clearAllFamilyMediaCache(): void {
  for (const item of mediaUrlCache.values()) {
    URL.revokeObjectURL(item.url);
  }
  mediaUrlCache.clear();
}

export async function uploadFamilyMedia(
  client: SupabaseClient,
  storagePath: string,
  fileBlob: Blob,
  contentType: 'image/jpeg' | 'image/png' | 'image/webp' = 'image/webp'
): Promise<string> {
  if (fileBlob.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran foto melebihi batas 5 MB');
  }

  const { error } = await client.storage
    .from('family-media')
    .upload(storagePath, fileBlob, {
      contentType,
      upsert: true,
      cacheControl: '300'
    });

  if (error) throw error;
  return storagePath;
}

export async function listFamilyPostComments(
  client: SupabaseClient,
  postId: string
): Promise<FamilyPostComment[]> {
  const { data, error } = await client.rpc('list_family_post_comments', {
    p_post_id: postId
  });
  if (error) throw error;
  return (data || []) as FamilyPostComment[];
}

export async function addFamilyPostComment(
  client: SupabaseClient,
  postId: string,
  body: string
): Promise<FamilyPostComment> {
  const { data, error } = await client.rpc('add_family_post_comment', {
    p_post_id: postId,
    p_body: body.trim()
  });
  if (error) throw error;
  return data as FamilyPostComment;
}
