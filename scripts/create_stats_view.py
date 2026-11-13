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

sql_stats = """
-- 1. Create or replace a view for aggregated submission statistics
CREATE OR REPLACE VIEW public.v_kader_form_stats AS
SELECT 
  t.id AS template_id,
  t.title AS template_title,
  t.agency,
  t.category,
  COUNT(s.id)::int AS total_submitted,
  COUNT(s.photo_base64)::int AS with_photo,
  COUNT(s.latitude)::int AS with_gps,
  COUNT(CASE WHEN s.followup_needed THEN 1 END)::int AS followup_needed_count,
  MAX(s.submitted_at) AS last_submitted_at
FROM public.kader_form_templates t
LEFT JOIN public.kader_form_submissions s ON t.id = s.template_id
GROUP BY t.id, t.title, t.agency, t.category
ORDER BY total_submitted DESC, t.title ASC;

-- Grant select to authenticated and anon
GRANT SELECT ON public.v_kader_form_stats TO authenticated, anon;

-- 2. Create RPC function for quick retrieval of all statistics
CREATE OR REPLACE FUNCTION public.get_kader_overall_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_total int;
  v_with_photo int;
  v_with_gps int;
  v_followup int;
  v_by_template jsonb;
BEGIN
  SELECT 
    COUNT(*)::int,
    COUNT(photo_base64)::int,
    COUNT(latitude)::int,
    COUNT(CASE WHEN followup_needed THEN 1 END)::int
  INTO v_total, v_with_photo, v_with_gps, v_followup
  FROM public.kader_form_submissions;

  SELECT jsonb_agg(
    jsonb_build_object(
      'template_id', template_id,
      'title', template_title,
      'agency', agency,
      'category', category,
      'total_submitted', total_submitted,
      'with_photo', with_photo,
      'with_gps', with_gps,
      'followup_needed', followup_needed_count,
      'last_submitted_at', last_submitted_at
    )
  )
  INTO v_by_template
  FROM public.v_kader_form_stats;

  RETURN jsonb_build_object(
    'total_submissions', COALESCE(v_total, 0),
    'with_photo', COALESCE(v_with_photo, 0),
    'with_gps', COALESCE(v_with_gps, 0),
    'followup_needed', COALESCE(v_followup, 0),
    'by_template', COALESCE(v_by_template, '[]'::jsonb)
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_kader_overall_stats() TO authenticated, anon;
"""

res = run_sql(sql_stats)
print("Stats View & RPC creation result:", res)

# Verify execution of get_kader_overall_stats
test_call = run_sql("SELECT public.get_kader_overall_stats();")
print("RPC test result:", json.dumps(test_call, indent=2))
