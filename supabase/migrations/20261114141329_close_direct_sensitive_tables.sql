-- Sensitive records are served by checked RPC functions, never by table-wide reads.
alter table public.child_growth_records enable row level security;
alter table public.medical_referrals enable row level security;
alter table public.posyandu_operational_sessions enable row level security;

revoke all on public.child_growth_records, public.medical_referrals,
  public.posyandu_operational_sessions, public.posyandu_units,
  public.citizen_posyandu_memberships, public.posyandu_kader_members
  from anon, authenticated;
