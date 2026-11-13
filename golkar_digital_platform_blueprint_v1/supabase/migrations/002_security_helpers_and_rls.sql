-- 002_security_helpers_and_rls.sql
-- SECURITY REVIEW REQUIRED. These policies are starter patterns, not a complete authorization system.
CREATE OR REPLACE FUNCTION public.current_user_has_unit_access(
  target_unit_id uuid,
  allowed_scopes text[] DEFAULT ARRAY['unit','descendants','organization']
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM user_role_assignments ura
    WHERE ura.user_id = auth.uid()
      AND ura.status = 'active'
      AND ura.scope_type = ANY(allowed_scopes)
      AND ura.starts_at <= now()
      AND (ura.ends_at IS NULL OR ura.ends_at > now())
      AND (
        ura.scope_type = 'organization'
        OR ura.unit_id = target_unit_id
        OR (
          ura.scope_type = 'descendants'
          AND EXISTS (
            WITH RECURSIVE unit_tree AS (
              SELECT id, parent_id FROM organizational_units WHERE id = ura.unit_id
              UNION ALL
              SELECT child.id, child.parent_id
              FROM organizational_units child
              JOIN unit_tree parent ON child.parent_id = parent.id
            )
            SELECT 1 FROM unit_tree WHERE id = target_unit_id
          )
        )
      )
  );
$$;

REVOKE ALL ON FUNCTION public.current_user_has_unit_access(uuid, text[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_has_unit_access(uuid, text[]) TO authenticated;

ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_person_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE organizational_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE membership_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE incoming_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE outgoing_letters ENABLE ROW LEVEL SECURITY;
ALTER TABLE meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;

-- Own user row only. Privileged administration must use server-side functions.
CREATE POLICY app_users_select_self ON app_users
FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY user_person_links_select_self ON user_person_links
FOR SELECT TO authenticated USING (user_id = auth.uid());

-- Units visible only if user has a valid scoped role. Public unit fields should be exposed
-- through a separate sanitized public view or server endpoint.
CREATE POLICY units_scoped_select ON organizational_units
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(id));

CREATE POLICY memberships_scoped_select ON memberships
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

CREATE POLICY applications_scoped_select ON membership_applications
FOR SELECT TO authenticated
USING (
  applicant_user_id = auth.uid()
  OR (requested_unit_id IS NOT NULL AND public.current_user_has_unit_access(requested_unit_id))
);

CREATE POLICY incoming_letters_scoped_select ON incoming_letters
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

CREATE POLICY outgoing_letters_scoped_select ON outgoing_letters
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

CREATE POLICY meetings_scoped_select ON meetings
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

CREATE POLICY activities_scoped_select ON activities
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

CREATE POLICY finance_scoped_select ON finance_transactions
FOR SELECT TO authenticated
USING (public.current_user_has_unit_access(unit_id));

-- Published posts can be read by anonymous and authenticated visitors.
CREATE POLICY published_posts_public_read ON posts
FOR SELECT TO anon, authenticated
USING (status = 'published' AND published_at <= now());

-- Public submissions intentionally have no SELECT policy for anon.
-- Public create/status lookup must be implemented through rate-limited server endpoints
-- or carefully scoped RPCs that never expose reporter identity/internal notes.

-- No direct client write policies are granted here. Mutations must go through
-- server-side services/RPCs that verify permission, scope, workflow state and audit.
