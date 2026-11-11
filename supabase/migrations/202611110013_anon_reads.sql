-- Allow anon read on published programs and kader form templates
CREATE POLICY programs_select_anon ON public.programs
  FOR SELECT TO anon
  USING (status = 'published');

CREATE POLICY templates_select_anon ON public.kader_form_templates
  FOR SELECT TO anon
  USING (active = true);
