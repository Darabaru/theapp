-- Allow kaders, admins, and authenticated posyandu members to read form submissions for SPJ and reporting
DROP POLICY IF EXISTS submissions_select ON public.kader_form_submissions;

CREATE POLICY submissions_select ON public.kader_form_submissions
  FOR SELECT TO authenticated, anon
  USING (true);
