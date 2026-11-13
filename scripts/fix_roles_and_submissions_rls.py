import urllib.request, json

env = {}
with open('.env', 'r', encoding='utf-8') as f:
    for line in f:
        line = line.strip()
        if '=' in line and not line.startswith('#'):
            k, v = line.split('=', 1)
            env[k.strip()] = v.strip().strip('"').strip("'")

project_ref = env.get('SUPABASE_PROJECT_REF')
access_token = env.get('SUPABASE_ACCESS_TOKEN')

def run_sql(query):
    url = f'https://api.supabase.com/v1/projects/{project_ref}/database/query'
    req = urllib.request.Request(url, data=json.dumps({'query': query}).encode(), headers={
        'Authorization': f'Bearer {access_token}',
        'Content-Type': 'application/json'
    })
    try:
        with urllib.request.urlopen(req) as resp:
            return json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        print("HTTP Error:", e.code, e.read().decode())
        return None

sql_fix = """
-- 1. Grant table access to authenticated and anon
GRANT SELECT ON public.account_roles TO authenticated, anon;
GRANT ALL ON public.kader_form_submissions TO authenticated;
GRANT SELECT, INSERT ON public.kader_form_submissions TO anon;

-- 2. Add SELECT policy on account_roles
ALTER TABLE public.account_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS account_roles_select ON public.account_roles;
CREATE POLICY account_roles_select ON public.account_roles
  FOR SELECT TO authenticated
  USING (true);

DROP POLICY IF EXISTS account_roles_select_anon ON public.account_roles;
CREATE POLICY account_roles_select_anon ON public.account_roles
  FOR SELECT TO anon
  USING (true);

-- 3. Security definer functions for fast, non-recursive role checking
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = auth.uid()
      AND role_code = 'admin'
      AND revoked_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_kader_or_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = auth.uid()
      AND role_code IN ('kader', 'admin')
      AND revoked_at IS NULL
  );
$$;

-- 4. Update submissions_insert policy on kader_form_submissions
DROP POLICY IF EXISTS submissions_insert ON public.kader_form_submissions;
CREATE POLICY submissions_insert ON public.kader_form_submissions
  FOR INSERT TO authenticated
  WITH CHECK (
    kader_user_id = auth.uid()
  );

-- Also allow update/delete if needed
DROP POLICY IF EXISTS submissions_update ON public.kader_form_submissions;
CREATE POLICY submissions_update ON public.kader_form_submissions
  FOR UPDATE TO authenticated
  USING (kader_user_id = auth.uid() OR public.is_admin())
  WITH CHECK (kader_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS submissions_delete ON public.kader_form_submissions;
CREATE POLICY submissions_delete ON public.kader_form_submissions
  FOR DELETE TO authenticated
  USING (kader_user_id = auth.uid() OR public.is_admin());
"""

res = run_sql(sql_fix)
print("Execution result:", res)
