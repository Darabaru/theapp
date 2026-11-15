-- Migration: Add evidence photo and GPS geotagging to kader_form_submissions
ALTER TABLE public.kader_form_submissions 
  ADD COLUMN IF NOT EXISTS photo_base64 text,
  ADD COLUMN IF NOT EXISTS photo_mime_type text,
  ADD COLUMN IF NOT EXISTS latitude numeric(10, 7),
  ADD COLUMN IF NOT EXISTS longitude numeric(10, 7),
  ADD COLUMN IF NOT EXISTS gps_accuracy numeric(8, 2),
  ADD COLUMN IF NOT EXISTS photo_captured_at timestamp with time zone;

COMMENT ON COLUMN public.kader_form_submissions.photo_base64 IS 'Compressed JPEG/WebP base64 of physical field evidence (KMS balita, sanitasi jamban, kunjungan rumah).';
COMMENT ON COLUMN public.kader_form_submissions.latitude IS 'GPS latitude coordinate captured during field submission.';
COMMENT ON COLUMN public.kader_form_submissions.longitude IS 'GPS longitude coordinate captured during field submission.';
