export type NoteColor = 'yellow' | 'mint' | 'pink' | 'blue' | 'lavender' | 'orange';

export interface FamilyNote {
  id: string;
  household_id: string;
  created_by: string | null;
  title: string;
  body: string;
  color: NoteColor;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  layer: number;
  content_revision: number;
  expires_at: string | null;
  archived_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyEvent {
  id: string;
  household_id: string;
  created_by: string | null;
  title: string;
  details: string;
  location: string;
  starts_at: string;
  ends_at: string;
  reminder_minutes: 0 | 10 | 30 | 60 | 1440 | null;
  revision: number;
  cancelled_at: string | null;
  created_at: string;
  updated_at: string;
}

export type NoteElementKind = 'title' | 'text' | 'image' | 'ink';

export interface InkStroke {
  color: string;
  width: number;
  points: Array<[number, number]>;
}

export interface FamilyNoteElement {
  id: string;
  note_id: string;
  kind: NoteElementKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  layer: number;
  text_content: string | null;
  media_path: string | null;
  ink_data: InkStroke[] | null;
  created_at: string;
}

export interface NoteElementInput {
  kind: NoteElementKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  text?: string;
  media_path?: string;
  ink_data?: InkStroke[];
}

export interface FamilyPost {
  id: string;
  household_id: string;
  created_by: string | null;
  body: string;
  image_path: string | null;
  revision: number;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FamilyPostComment {
  id: string;
  post_id: string;
  household_id: string;
  created_by: string;
  author_name: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export interface FamilyFeature {
  code: string;
  title: string;
  description: string;
  status: 'locked' | 'enabled';
}

export interface FamilySpace {
  household_id: string;
  board: { width: number; height: number };
  notes: FamilyNote[];
  events: FamilyEvent[];
  features: FamilyFeature[];
}

export interface FamilyMember {
  id: string;
  household_id: string;
  nik: string;
  full_name: string;
  relationship: string;
  gender: 'L' | 'P';
  birth_place: string | null;
  birth_date: string;
  blood_type: string | null;
  bpjs_number: string | null;
  is_pregnant: boolean;
  is_disability: boolean;
  qr_token: string;
}

export interface HouseholdData {
  is_owner: boolean;
  id: string;
  kk_number: string;
  household_code: string;
  head_name: string;
  head_nik: string;
  address_street: string;
  rt: string;
  rw: string;
  subdistrict: string;
  district: string;
  city: string;
  house_landmark: string;
  contact_phone: string;
  status: string;
  posyandu?: {
    id: string;
    name: string;
    code: string;
    rw: string;
    rt: string;
    address: string;
    leader_name: string;
    leader_phone: string;
    operational_schedule: string;
  };
}

export interface FamilyRequestItem {
  id: string;
  kind: 'code' | 'invite';
  email: string;
  head_name: string;
  status: string;
  can_decide: boolean;
}
