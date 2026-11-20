-- ==============================================================================
-- GREEN OS: MISSING AUTHENTICATED READ POLICIES FOR SEEDED MASTER TABLES
-- Migration: 20261120165500_green_os_missing_authenticated_read_policies.sql
-- Purpose: Allow authenticated Ruang Komando sessions to read pre-seeded
--          legal advocates, split-ticket tandems, and RBAC role definitions.
-- ==============================================================================

DROP POLICY IF EXISTS "Authenticated Read Legal Advocates" ON public.green_master_legal_advocates;
CREATE POLICY "Authenticated Read Legal Advocates"
  ON public.green_master_legal_advocates
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated Read Split Ticket Tandems" ON public.green_split_ticket_tandems;
CREATE POLICY "Authenticated Read Split Ticket Tandems"
  ON public.green_split_ticket_tandems
  FOR SELECT TO authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "Authenticated Read Master Roles" ON public.green_master_roles;
CREATE POLICY "Authenticated Read Master Roles"
  ON public.green_master_roles
  FOR SELECT TO authenticated
  USING (TRUE);
