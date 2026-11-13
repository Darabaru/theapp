-- 001_core_schema.sql
-- Starter baseline. Review and test in a disposable project before production.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organizational_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  parent_id uuid REFERENCES organizational_units(id),
  unit_type text NOT NULL CHECK (unit_type IN ('central','province','city_regency','district','village')),
  code text NOT NULL,
  name text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code),
  CHECK (parent_id IS NULL OR parent_id <> id)
);
CREATE INDEX idx_units_parent ON organizational_units(parent_id);
CREATE INDEX idx_units_org_type ON organizational_units(organization_id, unit_type);

CREATE TABLE persons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text,
  phone text,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','deceased','merged')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app_users (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','disabled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_person_links (
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES persons(id),
  link_type text NOT NULL DEFAULT 'primary',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, person_id),
  UNIQUE (user_id, link_type)
);

CREATE TABLE positions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  code text NOT NULL,
  name text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, code)
);

CREATE TABLE appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES persons(id),
  position_id uuid NOT NULL REFERENCES positions(id),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  starts_on date NOT NULL,
  ends_on date,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','ended','revoked')),
  decision_document_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid REFERENCES app_users(id),
  CHECK (ends_on IS NULL OR ends_on >= starts_on)
);
CREATE INDEX idx_appointments_unit_period ON appointments(unit_id, starts_on, ends_on);
CREATE INDEX idx_appointments_person ON appointments(person_id);

CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  description text
);

CREATE TABLE permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  module text NOT NULL,
  description text
);

CREATE TABLE role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_role_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id),
  unit_id uuid REFERENCES organizational_units(id),
  scope_type text NOT NULL CHECK (scope_type IN ('self','assigned','unit','descendants','organization')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','expired','revoked')),
  granted_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at > starts_at),
  CHECK ((scope_type IN ('self','assigned')) OR unit_id IS NOT NULL)
);
CREATE INDEX idx_user_roles_user_active ON user_role_assignments(user_id, status, starts_at, ends_at);
CREATE INDEX idx_user_roles_unit ON user_role_assignments(unit_id);

CREATE TABLE membership_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_ref text NOT NULL UNIQUE,
  applicant_user_id uuid REFERENCES app_users(id),
  applicant_name text NOT NULL,
  contact_email text,
  contact_phone text,
  requested_unit_id uuid REFERENCES organizational_units(id),
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('draft','submitted','under_review','needs_correction','approved','rejected','withdrawn')),
  applicant_notice_version text NOT NULL,
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES app_users(id),
  reviewed_at timestamptz,
  review_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_membership_apps_status ON membership_applications(status, submitted_at);

CREATE TABLE memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id),
  person_id uuid NOT NULL REFERENCES persons(id),
  unit_id uuid REFERENCES organizational_units(id),
  member_number text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','suspended','ended')),
  approved_application_id uuid UNIQUE REFERENCES membership_applications(id),
  joined_on date NOT NULL DEFAULT current_date,
  ended_on date,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, member_number),
  CHECK (ended_on IS NULL OR ended_on >= joined_on)
);
CREATE INDEX idx_memberships_unit_status ON memberships(unit_id, status);

CREATE TABLE stored_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket_name text NOT NULL,
  object_key text NOT NULL,
  original_filename text NOT NULL,
  mime_type text NOT NULL,
  byte_size bigint NOT NULL CHECK (byte_size >= 0),
  checksum_sha256 text,
  visibility text NOT NULL DEFAULT 'private' CHECK (visibility IN ('private','public_approved')),
  uploaded_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (bucket_name, object_key)
);

CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid REFERENCES organizational_units(id),
  document_type text NOT NULL,
  title text NOT NULL,
  confidentiality text NOT NULL DEFAULT 'internal'
    CHECK (confidentiality IN ('public','internal','confidential','restricted_personal')),
  status text NOT NULL DEFAULT 'draft',
  current_version integer NOT NULL DEFAULT 1,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  version_number integer NOT NULL,
  file_id uuid REFERENCES stored_files(id),
  content_text text,
  checksum_sha256 text,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, version_number)
);

CREATE TABLE incoming_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  document_id uuid REFERENCES documents(id),
  register_number text NOT NULL,
  sender_name text NOT NULL,
  subject text NOT NULL,
  received_on date NOT NULL,
  status text NOT NULL DEFAULT 'received',
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unit_id, register_number)
);
CREATE INDEX idx_incoming_unit_date ON incoming_letters(unit_id, received_on DESC);

CREATE TABLE outgoing_letters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  document_id uuid REFERENCES documents(id),
  register_number text,
  recipient_name text NOT NULL,
  subject text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  issued_on date,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unit_id, register_number)
);
CREATE INDEX idx_outgoing_unit_status ON outgoing_letters(unit_id, status);

CREATE TABLE letter_dispositions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  incoming_letter_id uuid NOT NULL REFERENCES incoming_letters(id),
  assigned_to uuid REFERENCES app_users(id),
  instruction text NOT NULL,
  due_on date,
  status text NOT NULL DEFAULT 'assigned',
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE meetings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  title text NOT NULL,
  meeting_type text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  location_text text,
  visibility text NOT NULL DEFAULT 'internal' CHECK (visibility IN ('internal','public')),
  status text NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at > starts_at)
);
CREATE INDEX idx_meetings_unit_start ON meetings(unit_id, starts_at);

CREATE TABLE meeting_invitees (
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES persons(id),
  invitation_status text NOT NULL DEFAULT 'invited',
  PRIMARY KEY (meeting_id, person_id)
);

CREATE TABLE meeting_attendance (
  meeting_id uuid NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES persons(id),
  attendance_status text NOT NULL CHECK (attendance_status IN ('present','absent','excused')),
  recorded_by uuid REFERENCES app_users(id),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (meeting_id, person_id)
);

CREATE TABLE meeting_minutes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL UNIQUE REFERENCES meetings(id),
  version integer NOT NULL DEFAULT 1,
  content text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  approved_by uuid REFERENCES app_users(id),
  approved_at timestamptz,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE meeting_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  meeting_id uuid NOT NULL REFERENCES meetings(id),
  decision_text text NOT NULL,
  owner_user_id uuid REFERENCES app_users(id),
  due_on date,
  status text NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE work_programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  title text NOT NULL,
  period_label text,
  starts_on date,
  ends_on date,
  status text NOT NULL DEFAULT 'draft',
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  program_id uuid REFERENCES work_programs(id),
  title text NOT NULL,
  description text,
  activity_date date NOT NULL,
  location_text text,
  status text NOT NULL DEFAULT 'proposed',
  owner_user_id uuid REFERENCES app_users(id),
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_activities_unit_date ON activities(unit_id, activity_date DESC);

CREATE TABLE activity_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES activities(id),
  version integer NOT NULL DEFAULT 1,
  summary text NOT NULL,
  outcome text,
  evaluation text,
  status text NOT NULL DEFAULT 'draft',
  submitted_by uuid REFERENCES app_users(id),
  submitted_at timestamptz,
  reviewed_by uuid REFERENCES app_users(id),
  reviewed_at timestamptz,
  UNIQUE (activity_id, version)
);

CREATE TABLE activity_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id uuid NOT NULL REFERENCES activities(id),
  file_id uuid NOT NULL REFERENCES stored_files(id),
  evidence_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE finance_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  name text NOT NULL,
  account_type text NOT NULL CHECK (account_type IN ('cash','bank','other')),
  opening_balance numeric(18,2) NOT NULL DEFAULT 0,
  currency char(3) NOT NULL DEFAULT 'IDR',
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE finance_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid REFERENCES organizational_units(id),
  code text NOT NULL,
  name text NOT NULL,
  transaction_type text NOT NULL CHECK (transaction_type IN ('income','expense')),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (unit_id, code)
);

CREATE TABLE finance_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid NOT NULL REFERENCES organizational_units(id),
  account_id uuid NOT NULL REFERENCES finance_accounts(id),
  category_id uuid NOT NULL REFERENCES finance_categories(id),
  transaction_type text NOT NULL CHECK (transaction_type IN ('income','expense','reversal','adjustment')),
  amount numeric(18,2) NOT NULL CHECK (amount > 0),
  transaction_date date NOT NULL,
  description text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','submitted','under_review','approved','posted','rejected','cancelled')),
  reference_transaction_id uuid REFERENCES finance_transactions(id),
  created_by uuid REFERENCES app_users(id),
  posted_by uuid REFERENCES app_users(id),
  posted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_finance_unit_date ON finance_transactions(unit_id, transaction_date DESC);

CREATE TABLE finance_transaction_files (
  transaction_id uuid NOT NULL REFERENCES finance_transactions(id),
  file_id uuid NOT NULL REFERENCES stored_files(id),
  PRIMARY KEY (transaction_id, file_id)
);

CREATE TABLE posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid REFERENCES organizational_units(id),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  excerpt text,
  body text NOT NULL,
  status text NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','submitted','in_review','approved','scheduled','published','rejected','unpublished')),
  published_at timestamptz,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_posts_public ON posts(status, published_at DESC);

CREATE TABLE public_submissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_ref text NOT NULL UNIQUE,
  category text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  reporter_name text,
  reporter_contact text,
  status text NOT NULL DEFAULT 'received',
  public_summary text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_submissions_status_date ON public_submissions(status, created_at DESC);

CREATE TABLE submission_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public_submissions(id),
  old_status text,
  new_status text NOT NULL,
  public_message text,
  changed_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE workflow_definitions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_code text NOT NULL,
  version integer NOT NULL,
  module text NOT NULL,
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','retired')),
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (workflow_code, version)
);

CREATE TABLE workflow_instances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_definition_id uuid NOT NULL REFERENCES workflow_definitions(id),
  entity_type text NOT NULL,
  entity_id uuid NOT NULL,
  current_state text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  started_by uuid REFERENCES app_users(id),
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  UNIQUE (workflow_definition_id, entity_type, entity_id)
);

CREATE TABLE workflow_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_instance_id uuid NOT NULL REFERENCES workflow_instances(id),
  action_code text NOT NULL,
  from_state text,
  to_state text NOT NULL,
  actor_user_id uuid REFERENCES app_users(id),
  reason text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES app_users(id),
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  unit_id uuid REFERENCES organizational_units(id),
  request_id text,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_actor_date ON audit_events(actor_user_id, created_at DESC);
CREATE INDEX idx_audit_entity_date ON audit_events(entity_type, entity_id, created_at DESC);

CREATE TABLE notification_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES app_users(id),
  channel text NOT NULL,
  template_code text NOT NULL,
  status text NOT NULL,
  provider_reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);
