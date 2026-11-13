-- 003_workflow_and_audit.sql
-- Add status history, approval routing configuration and audit append-only protection.

CREATE TABLE approval_route_configs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id uuid REFERENCES organizational_units(id),
  document_type text NOT NULL,
  workflow_definition_id uuid NOT NULL REFERENCES workflow_definitions(id),
  effective_from date NOT NULL,
  effective_to date,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workflow_instance_id uuid NOT NULL REFERENCES workflow_instances(id),
  step_code text NOT NULL,
  assigned_role_id uuid REFERENCES roles(id),
  assigned_user_id uuid REFERENCES app_users(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','returned','cancelled')),
  due_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE TABLE approval_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  approval_request_id uuid NOT NULL REFERENCES approval_requests(id),
  actor_user_id uuid NOT NULL REFERENCES app_users(id),
  decision text NOT NULL CHECK (decision IN ('approved','rejected','returned')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE membership_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  membership_id uuid NOT NULL REFERENCES memberships(id),
  old_status text,
  new_status text NOT NULL,
  changed_by uuid REFERENCES app_users(id),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE publication_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES posts(id),
  reviewer_id uuid NOT NULL REFERENCES app_users(id),
  decision text NOT NULL CHECK (decision IN ('approved','rejected','revision_requested')),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE submission_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public_submissions(id),
  assigned_user_id uuid REFERENCES app_users(id),
  assigned_unit_id uuid REFERENCES organizational_units(id),
  assigned_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE submission_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public_submissions(id),
  visibility text NOT NULL CHECK (visibility IN ('internal','public')),
  message text NOT NULL,
  created_by uuid REFERENCES app_users(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Block ordinary UPDATE/DELETE. Database owner/superuser can still administer retention
-- under a documented and audited break-glass procedure.
CREATE OR REPLACE FUNCTION public.prevent_audit_mutation()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'audit_events is append-only';
END;
$$;

CREATE TRIGGER audit_events_no_update
BEFORE UPDATE OR DELETE ON audit_events
FOR EACH ROW EXECUTE FUNCTION public.prevent_audit_mutation();

ALTER TABLE approval_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE publication_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE submission_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE approval_route_configs ENABLE ROW LEVEL SECURITY;

-- No broad client policies are intentionally added for these sensitive tables.
-- Access through server-side services with explicit permission and unit-scope checks.
