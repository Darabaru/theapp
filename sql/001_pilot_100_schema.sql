-- DaraBaru pilot 100: Supabase-oriented reference schema, not a migration.
-- Run only in a disposable Supabase development project after business review.
-- Cloudflare serves the UI; authenticated commands pass through server functions.
-- No anonymous or browser table grants. Privileged server code must check the
-- actor and requested operation before calling transactional database functions.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE app_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE RESTRICT,
  -- Email/password and account recovery live in Supabase Auth, not here.
  phone_e164 text UNIQUE,
  display_name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','closed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE role_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id),
  role_code text NOT NULL CHECK (role_code IN ('citizen','dewan','darabaru_kader','darabaru_pic','darabaru_operator','darabaru_reviewer','darabaru_admin')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  granted_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at > starts_at),
  UNIQUE (user_id, role_code, starts_at)
);
CREATE UNIQUE INDEX role_assignments_one_current_role_idx
  ON role_assignments(user_id, role_code) WHERE ends_at IS NULL;

CREATE TABLE citizen_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- A resident is not necessarily an account holder: a child acts through a
  -- verified guardian, and a posko-assisted adult may not have email yet.
  account_user_id uuid UNIQUE REFERENCES app_users(id),
  guardian_profile_id uuid REFERENCES citizen_profiles(id),
  is_minor boolean NOT NULL DEFAULT false,
  full_name_private text NOT NULL,
  guardian_relationship text CHECK (guardian_relationship IN ('parent','legal_guardian','other_documented')),
  guardian_verified_by uuid REFERENCES app_users(id),
  guardian_verified_at timestamptz,
  guardian_consent_evidence_reference text,
  area_code text NOT NULL,
  address_private text,
  accessibility_note_private text,
  notice_version text NOT NULL,
  notice_acknowledged_at timestamptz NOT NULL,
  notice_recorded_by_user_id uuid NOT NULL REFERENCES app_users(id),
  notice_evidence_reference text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (NOT is_minor OR (guardian_profile_id IS NOT NULL AND account_user_id IS NULL)),
  CHECK (guardian_profile_id IS NULL OR guardian_relationship IS NOT NULL),
  CHECK (guardian_profile_id IS NULL OR guardian_profile_id <> id),
  CHECK (guardian_verified_at IS NULL OR guardian_verified_by IS NOT NULL),
  CHECK (NOT is_minor OR guardian_consent_evidence_reference IS NOT NULL)
);

-- Kept outside exposed API schemas. Encryption and keyed lookup are performed
-- by server code with versioned keys stored outside the database. An HMAC is
-- still personal data and must not be exported to public reports.
CREATE SCHEMA IF NOT EXISTS private;
CREATE TABLE private.citizen_identity_vault (
  citizen_profile_id uuid PRIMARY KEY REFERENCES citizen_profiles(id),
  nik_ciphertext bytea NOT NULL,
  kk_ciphertext bytea NOT NULL,
  nik_lookup_hmac bytea NOT NULL UNIQUE,
  key_version integer NOT NULL CHECK (key_version > 0),
  lookup_key_version integer NOT NULL CHECK (lookup_key_version > 0),
  verified_by uuid REFERENCES app_users(id),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Phase 0: a seven-day registration and kader pilot. No benefit claim is
-- created by these records. Staff-assisted cases may lack a citizen login.
CREATE TABLE registration_cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_profile_id uuid NOT NULL UNIQUE REFERENCES citizen_profiles(id),
  submitted_by_user_id uuid NOT NULL REFERENCES app_users(id),
  assisted_by_user_id uuid REFERENCES app_users(id),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','assigned','needs_correction','verified','rejected')),
  reviewed_by uuid REFERENCES app_users(id),
  reviewed_at timestamptz,
  decision_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reviewed_at IS NULL OR reviewed_by IS NOT NULL)
);
CREATE INDEX registration_cases_queue_idx ON registration_cases(status, created_at);

CREATE TABLE kader_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_case_id uuid NOT NULL REFERENCES registration_cases(id),
  kader_user_id uuid NOT NULL REFERENCES app_users(id),
  assigned_by_user_id uuid NOT NULL REFERENCES app_users(id),
  due_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'assigned' CHECK (status IN ('assigned','visited','reschedule_needed','closed')),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);
CREATE UNIQUE INDEX kader_assignments_one_open_idx ON kader_assignments(registration_case_id)
  WHERE status IN ('assigned','visited','reschedule_needed');
CREATE INDEX kader_assignments_kader_idx ON kader_assignments(kader_user_id, due_at);

CREATE TABLE registration_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_case_id uuid NOT NULL REFERENCES registration_cases(id),
  captured_by_user_id uuid NOT NULL REFERENCES app_users(id),
  evidence_kind text NOT NULL CHECK (evidence_kind IN ('joint_photo_geotag','manual_alternative')),
  private_object_path text UNIQUE,
  photo_sha256 bytea,
  location_ciphertext bytea,
  location_accuracy_m integer CHECK (location_accuracy_m IS NULL OR location_accuracy_m >= 0),
  alternative_reason text,
  captured_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (evidence_kind = 'joint_photo_geotag' AND private_object_path IS NOT NULL AND photo_sha256 IS NOT NULL AND location_ciphertext IS NOT NULL)
    OR (evidence_kind = 'manual_alternative' AND private_object_path IS NULL AND nullif(btrim(alternative_reason),'') IS NOT NULL)
  )
);
CREATE INDEX registration_evidence_case_idx ON registration_evidence(registration_case_id, captured_at);

-- A reviewer checks visible people; these flags are human findings, not face
-- recognition. For a child photo, child, guardian and kader must all be true.
-- An alternative evidence path is reviewed separately without requiring a photo.
CREATE TABLE registration_evidence_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id uuid NOT NULL REFERENCES registration_evidence(id),
  reviewer_user_id uuid NOT NULL REFERENCES app_users(id),
  accepted boolean NOT NULL,
  subject_visible boolean,
  guardian_visible boolean,
  kader_visible boolean,
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  reviewed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX registration_evidence_reviews_evidence_idx
  ON registration_evidence_reviews(evidence_id, reviewed_at);

CREATE TABLE field_action_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_case_id uuid NOT NULL REFERENCES registration_cases(id),
  kader_assignment_id uuid REFERENCES kader_assignments(id),
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  action_type text NOT NULL CHECK (action_type IN ('assigned','visit_attempted','visit_completed','rescheduled','correction_requested','escalated','reviewed')),
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX field_action_events_case_idx ON field_action_events(registration_case_id, created_at);

CREATE TABLE registration_complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_case_id uuid NOT NULL REFERENCES registration_cases(id),
  submitted_by_user_id uuid NOT NULL REFERENCES app_users(id),
  against_user_id uuid REFERENCES app_users(id),
  message_private text NOT NULL CHECK (length(btrim(message_private)) > 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','escalated','resolved')),
  assigned_to_user_id uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);
CREATE INDEX registration_complaints_queue_idx ON registration_complaints(status, created_at);

CREATE TABLE dewan_profiles (
  user_id uuid PRIMARY KEY REFERENCES app_users(id),
  public_name text NOT NULL,
  office_or_candidacy_status text NOT NULL,
  area_code text NOT NULL,
  verification_status text NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','rejected','expired')),
  verified_by uuid REFERENCES app_users(id),
  verified_at timestamptz,
  public_bio text
);

CREATE TABLE programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dewan_user_id uuid NOT NULL REFERENCES dewan_profiles(user_id),
  title text NOT NULL,
  benefit_description text NOT NULL,
  area_code text NOT NULL,
  eligibility_text text NOT NULL,
  benefit_unit_label text NOT NULL DEFAULT 'paket' CHECK (benefit_unit_label = 'paket'),
  total_quota integer NOT NULL CHECK (total_quota > 0),
  reserved_quota integer NOT NULL DEFAULT 0 CHECK (reserved_quota >= 0),
  fulfilled_quota integer NOT NULL DEFAULT 0 CHECK (fulfilled_quota >= 0),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','review','approved','published','paused','closed')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  approved_by uuid REFERENCES app_users(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (reserved_quota + fulfilled_quota <= total_quota),
  CHECK (approved_by IS NULL OR approved_by <> dewan_user_id)
);
CREATE INDEX programs_public_idx ON programs(status, area_code, starts_at, ends_at);

CREATE TABLE program_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs(id),
  source_kind text NOT NULL CHECK (source_kind IN ('money','goods','service')),
  description text NOT NULL,
  committed_quantity numeric(14,2) NOT NULL CHECK (committed_quantity > 0),
  received_quantity numeric(14,2) NOT NULL DEFAULT 0 CHECK (received_quantity >= 0),
  unit_label text NOT NULL,
  evidence_reference text,
  verified_by uuid REFERENCES app_users(id),
  verified_at timestamptz,
  CHECK (received_quantity <= committed_quantity)
);

-- Physical packages, separate from funding/source records above. One
-- approved claim reserves one package. Receipt and handover must be reconciled.
CREATE TABLE program_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs(id),
  program_resource_id uuid REFERENCES program_resources(id),
  movement_kind text NOT NULL CHECK (movement_kind IN ('received','adjusted_in','adjusted_out','handed_over','returned')),
  quantity integer NOT NULL CHECK (quantity > 0),
  fulfillment_id uuid,
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  evidence_reference text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((movement_kind = 'handed_over') = (fulfillment_id IS NOT NULL)),
  CHECK (movement_kind <> 'received' OR program_resource_id IS NOT NULL),
  CHECK (movement_kind <> 'handed_over' OR quantity = 1)
);
CREATE INDEX program_stock_movements_program_idx
  ON program_stock_movements(program_id, created_at);
CREATE UNIQUE INDEX program_stock_one_handover_idx
  ON program_stock_movements(fulfillment_id) WHERE movement_kind = 'handed_over';

CREATE TABLE claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs(id),
  citizen_profile_id uuid NOT NULL REFERENCES citizen_profiles(id),
  -- Decision lifecycle only. Reservation and handover are tracked separately.
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','needs_info','approved','rejected','cancelled')),
  eligibility_reason text,
  decided_by uuid REFERENCES app_users(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (program_id, citizen_profile_id)
);
CREATE INDEX claims_queue_idx ON claims(status, created_at);

CREATE TABLE claim_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id),
  from_status text,
  to_status text NOT NULL,
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  reason text,
  public_message text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX claim_events_claim_idx ON claim_events(claim_id, created_at);

-- Factual contact history for a possible manual cancellation review. This
-- table does not expire claims or grant a cancellation right by itself.
CREATE TABLE claim_contact_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id),
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  contact_channel text NOT NULL CHECK (contact_channel IN ('email','phone','in_person')),
  outcome text NOT NULL CHECK (outcome IN ('no_response','undeliverable','responded','appointment_made')),
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  attempted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX claim_contact_attempts_claim_idx
  ON claim_contact_attempts(claim_id, attempted_at);

-- A proposal is not a cancellation. The approved claim and reservation remain
-- intact until notice, appeal window, and reviewer decision are complete.
CREATE TABLE claim_cancellation_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES claims(id),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','notice_delivered','appealed','closed_no_change','finalized')),
  opened_by uuid NOT NULL REFERENCES app_users(id),
  opened_at timestamptz NOT NULL DEFAULT now(),
  review_reason text NOT NULL CHECK (length(btrim(review_reason)) > 0),
  notice_delivered_at timestamptz,
  notice_channel text CHECK (notice_channel IN ('email','phone','in_person')),
  appeal_deadline_at timestamptz,
  appeal_received_at timestamptz,
  appeal_text_private text,
  finalized_by uuid REFERENCES app_users(id),
  finalized_at timestamptz,
  final_reason text,
  CHECK ((notice_delivered_at IS NULL) = (appeal_deadline_at IS NULL)),
  CHECK (notice_delivered_at IS NULL OR appeal_deadline_at >= notice_delivered_at + interval '7 days'),
  CHECK (notice_delivered_at IS NULL OR notice_channel IS NOT NULL),
  CHECK (finalized_at IS NULL OR finalized_by IS NOT NULL),
  CHECK (status <> 'notice_delivered' OR notice_delivered_at IS NOT NULL),
  CHECK (status <> 'appealed' OR appeal_received_at IS NOT NULL),
  CHECK (status <> 'finalized' OR (finalized_at IS NOT NULL AND nullif(btrim(final_reason),'') IS NOT NULL))
);
CREATE UNIQUE INDEX claim_cancellation_one_open_review_idx
  ON claim_cancellation_reviews(claim_id)
  WHERE status IN ('open','notice_delivered','appealed');
CREATE INDEX claim_cancellation_reviews_claim_idx
  ON claim_cancellation_reviews(claim_id, opened_at);

CREATE TABLE fulfillments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL UNIQUE REFERENCES claims(id),
  method text NOT NULL CHECK (method IN ('darabaru_pickup','darabaru_delivery')),
  status text NOT NULL CHECK (status IN ('pickup_scheduled','delivery_requested','delivery_queued','delivery_assigned','dispatched','delivery_failed_reattempt','handed_over','confirmed','disputed')),
  one_time_token_hash bytea UNIQUE,
  token_expires_at timestamptz,
  handed_over_by uuid REFERENCES app_users(id),
  handed_over_at timestamptz,
  confirmed_at timestamptz,
  evidence_reference text,
  CHECK ((one_time_token_hash IS NULL) = (token_expires_at IS NULL)),
  CHECK (
    (method = 'darabaru_pickup' AND status IN ('pickup_scheduled','handed_over','confirmed','disputed'))
    OR (method = 'darabaru_delivery' AND status IN ('delivery_requested','delivery_queued','delivery_assigned','dispatched','delivery_failed_reattempt','handed_over','confirmed','disputed'))
  )
);

ALTER TABLE program_stock_movements
  ADD CONSTRAINT program_stock_movements_fulfillment_fkey
  FOREIGN KEY (fulfillment_id) REFERENCES fulfillments(id);

-- One task is opened when a citizen requests delivery. Fulfillment.status is the
-- only status source; a task stores assignment and capacity data, not a second status.
CREATE TABLE delivery_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fulfillment_id uuid NOT NULL UNIQUE REFERENCES fulfillments(id),
  assigned_officer_user_id uuid REFERENCES app_users(id),
  scheduled_date date,
  scheduled_window text,
  review_due_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((assigned_officer_user_id IS NULL) = (scheduled_date IS NULL))
);
CREATE INDEX delivery_tasks_schedule_idx ON delivery_tasks(scheduled_date) WHERE scheduled_date IS NOT NULL;

-- A single date row is the lock target for capacity. Changes to booked_count
-- and delivery_tasks must be part of the same transaction.
CREATE TABLE delivery_capacity_days (
  service_date date PRIMARY KEY,
  daily_limit integer NOT NULL DEFAULT 10 CHECK (daily_limit > 0),
  booked_count integer NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (booked_count <= daily_limit)
);

CREATE TABLE officer_action_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_task_id uuid NOT NULL REFERENCES delivery_tasks(id),
  officer_user_id uuid NOT NULL REFERENCES app_users(id),
  action_type text NOT NULL CHECK (action_type IN ('assigned','queued','rescheduled','dispatched','attempt_failed','returned_to_posko','handed_over','escalated')),
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX officer_action_logs_task_idx ON officer_action_logs(delivery_task_id, created_at);

CREATE TABLE civic_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES programs(id),
  citizen_profile_id uuid NOT NULL REFERENCES citizen_profiles(id),
  submitted_by_user_id uuid NOT NULL REFERENCES app_users(id),
  relevance text CHECK (relevance IN ('very_relevant','somewhat_helpful','less_suitable','cannot_assess')),
  aspiration_text text,
  sharing_choice text NOT NULL DEFAULT 'private_darabaru' CHECK (sharing_choice IN ('private_darabaru','aggregate_only','share_with_dewan')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (relevance IS NOT NULL OR nullif(btrim(aspiration_text),'') IS NOT NULL)
);
CREATE INDEX civic_feedback_program_idx ON civic_feedback(program_id, created_at);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES app_users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  request_id text,
  safe_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_events_entity_idx ON audit_events(entity_type, entity_id, created_at);

-- The API records one key per command in the same transaction as its effects.
-- A retry with the same key and a different fingerprint is rejected.
CREATE TABLE command_idempotency (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  command_name text NOT NULL,
  idempotency_key uuid NOT NULL,
  request_fingerprint bytea NOT NULL,
  result_entity_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (actor_user_id, command_name, idempotency_key)
);

CREATE OR REPLACE FUNCTION prevent_append_only_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'append-only table'; END; $$;
CREATE TRIGGER claim_events_immutable BEFORE UPDATE OR DELETE ON claim_events
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER field_action_events_immutable BEFORE UPDATE OR DELETE ON field_action_events
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER registration_evidence_immutable BEFORE UPDATE OR DELETE ON registration_evidence
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER registration_evidence_reviews_immutable BEFORE UPDATE OR DELETE ON registration_evidence_reviews
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER claim_contact_attempts_immutable BEFORE UPDATE OR DELETE ON claim_contact_attempts
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER audit_events_immutable BEFORE UPDATE OR DELETE ON audit_events
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER officer_action_logs_immutable BEFORE UPDATE OR DELETE ON officer_action_logs
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER program_stock_movements_immutable BEFORE UPDATE OR DELETE ON program_stock_movements
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();
CREATE TRIGGER command_idempotency_immutable BEFORE UPDATE OR DELETE ON command_idempotency
FOR EACH ROW EXECUTE FUNCTION prevent_append_only_mutation();

-- Defense in depth. No table policies are added for client access.
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE citizen_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE private.citizen_identity_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE kader_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_evidence ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_evidence_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE field_action_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE dewan_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE program_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE claim_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE claim_contact_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE claim_cancellation_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE fulfillments ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_capacity_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE officer_action_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE civic_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE command_idempotency ENABLE ROW LEVEL SECURITY;

-- RLS alone is not a complete access contract. These tables have no browser
-- policies and no direct grants. Server functions use a separate secret key,
-- validate the caller, and return only the fields that caller may see.
REVOKE ALL ON TABLE app_users, role_assignments, citizen_profiles, dewan_profiles,
  registration_cases, kader_assignments, registration_evidence, registration_evidence_reviews, field_action_events,
  registration_complaints,
  programs, program_resources, program_stock_movements, claims, claim_events,
  claim_contact_attempts, claim_cancellation_reviews,
  fulfillments, delivery_tasks, delivery_capacity_days, officer_action_logs,
  civic_feedback, audit_events, command_idempotency FROM anon, authenticated;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE private.citizen_identity_vault FROM PUBLIC, anon, authenticated;

-- API transaction requirements, to be implemented before launch:
-- 1. SELECT program FOR UPDATE; require published, in time window, verified resources.
-- 2. SELECT claim FOR UPDATE; validate actor, state and eligibility.
-- 3. Reserve with UPDATE programs SET reserved_quota=reserved_quota+1 WHERE
--    id=:id AND reserved_quota+fulfilled_quota < total_quota; require one row.
-- 4. Change claim + write claim_event + audit_event in the same DB transaction.
-- 5. Fulfillment: lock claim/program, move reserved_quota down and fulfilled_quota
--    up once, mark token spent once, write events; rollback all on any failure.
-- 6. No automatic expiry of an approved claim because delivery is queued or
--    delayed. Any cancellation requires a separate reviewed policy; release
--    an existing reservation at most once and record the reason.
-- 7. Delivery assignment: lock delivery_capacity_days for the date, increment
--    booked_count conditionally, then update fulfillment + task + officer log
--    + audit together. A booking may be released only before dispatch; once
--    dispatched, that date's slot is consumed even if delivery later fails.
--    A retry on another date needs a new slot.
-- 8. Queue/retry never expires or releases an approved claim. Monitor review_due_at;
--    a 24-hour target needs an operational escalation process.
-- 9. Publication requires verified stock receipts in benefit units, not merely
--    committed money/goods. Handover adds one stock movement in the same
--    transaction as quota counters and fulfillment status; never below zero.
-- 10. A database RPC/function is still needed for every command above. This
--     schema alone does not enforce actor permissions, valid transitions, or
--     equality of physical stock and program counters.
-- 11. Only a DaraBaru operator records package receipts and handover. Only a
--     DaraBaru reviewer may open a cancellation review after at least 14 days
--     since approval and three factual unsuccessful contact attempts on
--     separate days. Failed email delivery requires an alternate-channel
--     attempt. These are review thresholds, never an automatic expiry.
-- 12. A delivered notice starts at least 7 days to appeal. Keep claim.status
--     approved and quota reserved through the notice/appeal period. Finalize
--     only after reviewer assessment, no unresolved appeal, and package return
--     to posko if it left custody. If notice cannot be delivered, escalate;
--     do not finalize automatically. The finalization command must release
--     the reservation once and write claim_event + audit in the transaction.
-- 13. Citizens self-register with email/password and verified email through
--     Supabase Auth. Provision app_users/citizen role only after verification
--     and acknowledgement of the service notice. Staff roles are admin-granted.
-- 14. Phase-0 registration is separate from claims. A child is linked to a
--     verified guardian; no child login is required. Kader access is limited
--     to assigned cases and a DaraBaru reviewer makes the final decision.
-- 15. NIK/KK ciphertext and keyed lookup are server-only; photo and location
--     evidence are private. No public URLs or public person-level exports.
-- 16. A child joint-photo is accepted only when a reviewer records child,
--     guardian and kader as visible. No face-recognition automation. The
--     manual-alternative path stays available and needs reviewer approval.
