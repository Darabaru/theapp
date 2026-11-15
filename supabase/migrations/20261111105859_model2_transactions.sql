-- DaraBaru Model 2: Program, Kuota, Klaim Bantuan & Logistik Pengantaran

CREATE TABLE IF NOT EXISTS public.programs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  dewan_user_id uuid REFERENCES auth.users(id),
  title text NOT NULL,
  benefit_description text NOT NULL,
  area_code text NOT NULL REFERENCES public.service_areas(code),
  eligibility_text text NOT NULL,
  benefit_unit_label text NOT NULL DEFAULT 'paket',
  total_quota integer NOT NULL CHECK (total_quota > 0),
  reserved_quota integer NOT NULL DEFAULT 0 CHECK (reserved_quota >= 0),
  fulfilled_quota integer NOT NULL DEFAULT 0 CHECK (fulfilled_quota >= 0),
  status text NOT NULL DEFAULT 'published' CHECK (status IN ('draft','review','approved','published','paused','closed')),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL DEFAULT (now() + interval '90 days'),
  approved_by uuid REFERENCES auth.users(id),
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CHECK (reserved_quota + fulfilled_quota <= total_quota)
);
CREATE INDEX IF NOT EXISTS programs_public_idx ON public.programs(status, area_code, starts_at, ends_at);

CREATE TABLE IF NOT EXISTS public.program_resources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE CASCADE,
  source_kind text NOT NULL CHECK (source_kind IN ('money','goods','service')),
  description text NOT NULL,
  committed_quantity numeric(14,2) NOT NULL CHECK (committed_quantity > 0),
  received_quantity numeric(14,2) NOT NULL DEFAULT 0 CHECK (received_quantity >= 0),
  unit_label text NOT NULL,
  evidence_reference text,
  verified_by uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (received_quantity <= committed_quantity)
);

CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  citizen_user_id uuid NOT NULL REFERENCES auth.users(id),
  registration_case_id uuid REFERENCES public.registration_cases(id),
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','approved','rejected','cancelled')),
  eligibility_reason text,
  decided_by uuid REFERENCES auth.users(id),
  decided_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (program_id, citizen_user_id)
);
CREATE INDEX IF NOT EXISTS claims_queue_idx ON public.claims(status, created_at);

CREATE TABLE IF NOT EXISTS public.claim_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL REFERENCES public.claims(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  actor_user_id uuid NOT NULL REFERENCES auth.users(id),
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.fulfillments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  claim_id uuid NOT NULL UNIQUE REFERENCES public.claims(id) ON DELETE CASCADE,
  method text NOT NULL CHECK (method IN ('pickup','delivery')),
  status text NOT NULL CHECK (status IN ('pickup_scheduled','delivery_requested','delivery_queued','delivery_assigned','dispatched','delivery_failed_reattempt','handed_over','confirmed','disputed')),
  handed_over_by uuid REFERENCES auth.users(id),
  handed_over_at timestamptz,
  confirmed_at timestamptz,
  evidence_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (method = 'pickup' AND status IN ('pickup_scheduled','handed_over','confirmed','disputed'))
    OR (method = 'delivery' AND status IN ('delivery_requested','delivery_queued','delivery_assigned','dispatched','delivery_failed_reattempt','handed_over','confirmed','disputed'))
  )
);

CREATE TABLE IF NOT EXISTS public.program_stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  program_id uuid NOT NULL REFERENCES public.programs(id) ON DELETE RESTRICT,
  program_resource_id uuid REFERENCES public.program_resources(id),
  movement_kind text NOT NULL CHECK (movement_kind IN ('received','adjusted_in','adjusted_out','handed_over','returned')),
  quantity integer NOT NULL CHECK (quantity > 0),
  fulfillment_id uuid REFERENCES public.fulfillments(id),
  actor_user_id uuid NOT NULL REFERENCES auth.users(id),
  factual_note text NOT NULL CHECK (length(btrim(factual_note)) > 0),
  evidence_reference text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.delivery_capacity_days (
  service_date date NOT NULL,
  rt_code text NOT NULL DEFAULT 'all',
  daily_limit integer NOT NULL DEFAULT 10 CHECK (daily_limit > 0),
  booked_count integer NOT NULL DEFAULT 0 CHECK (booked_count >= 0),
  PRIMARY KEY (service_date, rt_code),
  CHECK (booked_count <= daily_limit)
);

CREATE TABLE IF NOT EXISTS public.delivery_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  fulfillment_id uuid NOT NULL UNIQUE REFERENCES public.fulfillments(id) ON DELETE CASCADE,
  assigned_kader_user_id uuid REFERENCES auth.users(id),
  scheduled_date date,
  rt_code text NOT NULL DEFAULT 'RT 01',
  attempt_count integer NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  last_attempt_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.civic_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  citizen_user_id uuid NOT NULL REFERENCES auth.users(id),
  claim_id uuid REFERENCES public.claims(id),
  message text NOT NULL CHECK (length(btrim(message)) > 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolved_by uuid REFERENCES auth.users(id),
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Seed awal program simulasi Model 2 di Cipondoh Indah
INSERT INTO public.programs (
  id,
  title,
  benefit_description,
  area_code,
  eligibility_text,
  benefit_unit_label,
  total_quota,
  status
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Paket Kebutuhan Pokok Keluarga',
  'Beras 5 kg, minyak goreng 1 L, gula pasir 1 kg, dan sarden/protein.',
  'cipondoh-indah',
  'Warga prasejahtera, lansia, atau keluarga dengan balita di RW 03 Cipondoh Indah yang telah terverifikasi.',
  'paket',
  100,
  'published'
) ON CONFLICT (id) DO NOTHING;

-- RLS
ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claim_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fulfillments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.program_stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_capacity_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.civic_feedback ENABLE ROW LEVEL SECURITY;

-- Warga bisa melihat program published
CREATE POLICY programs_select_published ON public.programs
  FOR SELECT TO authenticated
  USING (status = 'published' OR EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('admin','kader') AND revoked_at IS NULL
  ));

-- Warga bisa melihat klaimnya sendiri, kader & admin bisa melihat semua klaim
CREATE POLICY claims_select_user ON public.claims
  FOR SELECT TO authenticated
  USING (citizen_user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('admin','kader') AND revoked_at IS NULL
  ));

-- Warga bisa mengajukan klaim
CREATE POLICY claims_insert_user ON public.claims
  FOR INSERT TO authenticated
  WITH CHECK (citizen_user_id = auth.uid());

-- Fulfillments view
CREATE POLICY fulfillments_select ON public.fulfillments
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.claims c WHERE c.id = fulfillments.claim_id AND (
      c.citizen_user_id = auth.uid() OR EXISTS (
        SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('admin','kader') AND revoked_at IS NULL
      )
    )
  ));

-- Delivery tasks view
CREATE POLICY delivery_tasks_select ON public.delivery_tasks
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('admin','kader') AND revoked_at IS NULL
  ) OR EXISTS (
    SELECT 1 FROM public.fulfillments f
    JOIN public.claims c ON c.id = f.claim_id
    WHERE f.id = delivery_tasks.fulfillment_id AND c.citizen_user_id = auth.uid()
  ));

-- Civic feedback
CREATE POLICY feedback_select ON public.civic_feedback
  FOR SELECT TO authenticated
  USING (citizen_user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
  ));

CREATE POLICY feedback_insert ON public.civic_feedback
  FOR INSERT TO authenticated
  WITH CHECK (citizen_user_id = auth.uid());
