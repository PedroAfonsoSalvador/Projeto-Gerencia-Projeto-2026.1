
DROP POLICY IF EXISTS "alunos_auth_all" ON public.alunos;
CREATE POLICY "alunos_auth_select" ON public.alunos FOR SELECT TO authenticated USING (true);
CREATE POLICY "alunos_auth_insert" ON public.alunos FOR INSERT TO authenticated WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "alunos_auth_update" ON public.alunos FOR UPDATE TO authenticated USING (auth.uid() IS NOT NULL) WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "alunos_auth_delete" ON public.alunos FOR DELETE TO authenticated USING (auth.uid() IS NOT NULL);
