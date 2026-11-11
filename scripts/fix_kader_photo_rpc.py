import urllib.request
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
env_lines = (root / '.env').read_text().splitlines()
values = {}
for line in env_lines:
    if '=' in line and not line.lstrip().startswith('#'):
        k, v = line.split('=', 1)
        values[k.strip()] = v.strip()

sql = """
CREATE OR REPLACE FUNCTION public.upload_identity_photo(
  p_task_id uuid,
  p_mime_type text,
  p_photo_base64 text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_photo bytea;
  v_id uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.kader_tasks t
    WHERE t.id = p_task_id AND t.kader_user_id = v_actor
  ) THEN
    RAISE EXCEPTION 'Task assignment required' USING errcode='42501';
  END IF;

  IF p_mime_type NOT IN ('image/jpeg', 'image/webp') THEN
    RAISE EXCEPTION 'Invalid mime type' USING errcode='22023';
  END IF;

  v_photo := decode(p_photo_base64, 'base64');
  IF octet_length(v_photo) NOT BETWEEN 1000 AND 250000 THEN
    RAISE EXCEPTION 'Photo size must be between 1KB and 250KB' USING errcode='22023';
  END IF;

  INSERT INTO public.identity_photos(task_id, uploaded_by, mime_type, photo_bytes)
  VALUES (p_task_id, v_actor, p_mime_type, v_photo)
  ON CONFLICT (task_id) DO UPDATE SET 
    mime_type = EXCLUDED.mime_type,
    photo_bytes = EXCLUDED.photo_bytes, 
    uploaded_by = EXCLUDED.uploaded_by, 
    uploaded_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.upload_identity_photo(uuid, text, text) TO authenticated;
"""

req = urllib.request.Request(
    f"https://api.supabase.com/v1/projects/{values['SUPABASE_PROJECT_REF']}/database/query",
    json.dumps({'query': sql, 'read_only': False}).encode(),
    {'Authorization': f"Bearer {values['SUPABASE_ACCESS_TOKEN']}", 'Content-Type': 'application/json'},
    method='POST'
)
with urllib.request.urlopen(req) as resp:
    print("SUCCESS:", resp.read().decode())
