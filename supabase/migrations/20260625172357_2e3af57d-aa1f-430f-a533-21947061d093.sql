
-- profiles (professor)
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  nome text NOT NULL,
  email text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "profiles_self_select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "profiles_self_update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_self_insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- alunos
CREATE TABLE public.alunos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  matricula text NOT NULL UNIQUE,
  turma text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.alunos TO authenticated;
GRANT ALL ON public.alunos TO service_role;
ALTER TABLE public.alunos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "alunos_auth_all" ON public.alunos FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- sessoes_presenca
CREATE TABLE public.sessoes_presenca (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  professor_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  disciplina text NOT NULL,
  turma text NOT NULL,
  data_aula date NOT NULL DEFAULT current_date,
  token_qrcode text NOT NULL UNIQUE,
  data_criacao timestamptz NOT NULL DEFAULT now(),
  data_encerramento timestamptz,
  status text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','encerrada'))
);
CREATE INDEX idx_sessoes_professor_data ON public.sessoes_presenca(professor_id, data_aula DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sessoes_presenca TO authenticated;
GRANT ALL ON public.sessoes_presenca TO service_role;
ALTER TABLE public.sessoes_presenca ENABLE ROW LEVEL SECURITY;
CREATE POLICY "sessoes_owner_select" ON public.sessoes_presenca FOR SELECT TO authenticated USING (professor_id = auth.uid());
CREATE POLICY "sessoes_owner_insert" ON public.sessoes_presenca FOR INSERT TO authenticated WITH CHECK (professor_id = auth.uid());
CREATE POLICY "sessoes_owner_update" ON public.sessoes_presenca FOR UPDATE TO authenticated USING (professor_id = auth.uid()) WITH CHECK (professor_id = auth.uid());
CREATE POLICY "sessoes_owner_delete" ON public.sessoes_presenca FOR DELETE TO authenticated USING (professor_id = auth.uid());

-- presencas
CREATE TABLE public.presencas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sessao_id uuid NOT NULL REFERENCES public.sessoes_presenca(id) ON DELETE CASCADE,
  aluno_id uuid NOT NULL REFERENCES public.alunos(id) ON DELETE CASCADE,
  nome_snapshot text NOT NULL,
  matricula_snapshot text NOT NULL,
  turma_snapshot text NOT NULL,
  ip_address text,
  user_agent text,
  horario_registro timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sessao_id, aluno_id)
);
CREATE INDEX idx_presencas_sessao ON public.presencas(sessao_id);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.presencas TO authenticated;
GRANT ALL ON public.presencas TO service_role;
ALTER TABLE public.presencas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "presencas_owner_select" ON public.presencas FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.sessoes_presenca s WHERE s.id = sessao_id AND s.professor_id = auth.uid()));

-- trigger: cria profile no signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, nome, email)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nome', split_part(NEW.email, '@', 1)),
    NEW.email
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- RPC pública para registrar presença a partir do QR Code
CREATE OR REPLACE FUNCTION public.registrar_presenca(
  p_token text,
  p_matricula text,
  p_nome text,
  p_ip text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sessao public.sessoes_presenca%ROWTYPE;
  v_aluno public.alunos%ROWTYPE;
  v_matricula text := trim(p_matricula);
  v_nome text := trim(p_nome);
BEGIN
  IF v_matricula = '' OR v_nome = '' THEN
    RAISE EXCEPTION 'Matrícula e nome são obrigatórios' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_sessao FROM public.sessoes_presenca WHERE token_qrcode = p_token;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'QR Code inválido' USING ERRCODE = 'P0002';
  END IF;
  IF v_sessao.status <> 'aberta' THEN
    RAISE EXCEPTION 'Esta chamada já foi encerrada' USING ERRCODE = 'P0001';
  END IF;

  -- localiza ou cria aluno
  SELECT * INTO v_aluno FROM public.alunos WHERE matricula = v_matricula;
  IF NOT FOUND THEN
    INSERT INTO public.alunos (nome, matricula, turma)
    VALUES (v_nome, v_matricula, v_sessao.turma)
    RETURNING * INTO v_aluno;
  END IF;

  -- valida turma
  IF v_aluno.turma <> v_sessao.turma THEN
    RAISE EXCEPTION 'Aluno não pertence à turma desta chamada (% ≠ %)', v_aluno.turma, v_sessao.turma USING ERRCODE = 'P0001';
  END IF;

  -- evita duplicidade
  IF EXISTS (SELECT 1 FROM public.presencas WHERE sessao_id = v_sessao.id AND aluno_id = v_aluno.id) THEN
    RAISE EXCEPTION 'Presença já registrada para este aluno' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.presencas (sessao_id, aluno_id, nome_snapshot, matricula_snapshot, turma_snapshot, ip_address, user_agent)
  VALUES (v_sessao.id, v_aluno.id, v_aluno.nome, v_aluno.matricula, v_aluno.turma, p_ip, p_user_agent);

  RETURN jsonb_build_object(
    'ok', true,
    'disciplina', v_sessao.disciplina,
    'turma', v_sessao.turma,
    'aluno', v_aluno.nome
  );
END;
$$;

REVOKE ALL ON FUNCTION public.registrar_presenca(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.registrar_presenca(text, text, text, text, text) TO anon, authenticated, service_role;
