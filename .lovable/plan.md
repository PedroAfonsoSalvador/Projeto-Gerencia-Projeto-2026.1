# Sistema de Controle de Presença Escolar via QR Code (v2)

Ajustes incorporados conforme feedback: `data_aula` separada, snapshot de nome/matrícula na presença, validação de turma e captura de IP/user agent.

## Stack
- Frontend: React + TypeScript (TanStack Start)
- UI: TailwindCSS + shadcn/ui
- Backend: Lovable Cloud (Supabase) — Auth + PostgreSQL + RLS
- QR Code: `qrcode` (geração) — alunos abrem URL direto pela câmera

## Rotas

```
/auth                       Pública — login + cadastro do professor
/                           Pública — redireciona p/ /dashboard ou /auth
/dashboard                  Protegida — menu: Iniciar Sala / Histórico / Sair
/sala/nova                  Protegida — form: disciplina, turma, data da aula
/sala/$sessaoId             Protegida — QR Code grande + botão Encerrar
/historico                  Protegida — lista (mais recente primeiro)
/historico/$sessaoId        Protegida — detalhes + lista de presentes
/presenca/$token            Pública — aluno informa matrícula e registra
```

Rotas protegidas vivem em `src/routes/_authenticated/` (gate gerenciado).

## Modelo de dados

```
profiles                       (1:1 com auth.users — professor)
  id uuid PK (= auth.users.id)
  nome text
  email text
  created_at timestamptz

alunos
  id uuid PK
  nome text
  matricula text UNIQUE
  turma text
  created_at timestamptz

sessoes_presenca
  id uuid PK
  professor_id uuid FK profiles(id)
  disciplina text
  turma text
  data_aula date default current_date          -- NOVO: data da aula (≠ criação)
  token_qrcode text UNIQUE                     -- token aleatório seguro
  data_criacao timestamptz default now()
  data_encerramento timestamptz null
  status text check in ('aberta','encerrada') default 'aberta'

presencas
  id uuid PK
  sessao_id uuid FK sessoes_presenca(id) on delete cascade
  aluno_id uuid FK alunos(id)
  nome_snapshot text not null                  -- NOVO: snapshot no momento da chamada
  matricula_snapshot text not null             -- NOVO
  turma_snapshot text not null                 -- NOVO
  ip_address text                              -- NOVO
  user_agent text                              -- NOVO
  horario_registro timestamptz default now()
  UNIQUE (sessao_id, aluno_id)
```

Snapshots preservam o histórico mesmo se o aluno mudar de nome/matrícula/turma depois.

### Índices úteis
- `sessoes_presenca (professor_id, data_aula desc)` — histórico do professor.
- `sessoes_presenca (token_qrcode)` — lookup público (UNIQUE já cobre).
- `presencas (sessao_id)` — listagem na tela de detalhes.

## Validações de regra de negócio

1. **Turma**: registro de presença só é aceito se `alunos.turma = sessoes_presenca.turma`. Implementado em função `security definer` `registrar_presenca(token, matricula)` que executa as checagens atomicamente:
   - sessão existe e `status='aberta'`;
   - aluno com aquela matrícula existe;
   - turma do aluno === turma da sessão;
   - insert em `presencas` com snapshots + IP + user agent;
   - erro amigável se já registrou (`UNIQUE` violation).
2. **Token**: gerado via `crypto.getRandomValues` na server function (`createServerFn`) que abre a sala. Nunca reutilizado.
3. **Encerramento**: seta `status='encerrada'` + `data_encerramento=now()`. A função `registrar_presenca` recusa após isso.
4. **IP/User-Agent**: capturados na rota pública `/api/public/presenca` (server route) a partir do `request.headers` (`x-forwarded-for`, `user-agent`) e passados para a RPC. A página `/presenca/$token` chama esse endpoint — assim conseguimos o IP real do dispositivo do aluno.

## Fluxo do QR Code
1. Professor → "Iniciar Sala" → disciplina + turma + data da aula (default hoje).
2. Server function cria `sessoes_presenca` com token único.
3. Tela exibe QR apontando para `https://<app>/presenca/<token>`.
4. Aluno escaneia → form com matrícula → POST `/api/public/presenca` → RPC valida tudo.
5. Professor pode "Encerrar Sala" — QR fica inválido.

## RLS (resumo)
- `profiles`: cada professor lê/edita só o próprio.
- `sessoes_presenca`: SELECT/INSERT/UPDATE só do dono; SELECT público mínimo via RPC (sem expor coluna `token`).
- `presencas`: SELECT só pelo professor dono da sessão; INSERT apenas via RPC `security definer` (não há policy direta de insert para `anon`).
- `alunos`: SELECT controlado via RPC; sem acesso direto público amplo.
- Grants explícitos para `authenticated` e `service_role` em todas as tabelas; `anon` só executa a RPC pública.

## Fluxo de navegação

```
[/auth] → [/dashboard]
            ├─ Iniciar Sala → [/sala/nova] → [/sala/$id QR] → Encerrar → /dashboard
            ├─ Histórico → [/historico] → [/historico/$id detalhes]
            └─ Sair → /auth

[/presenca/$token] (aluno público) → matrícula → "Presença registrada"
```

## Tela de detalhes do histórico
Mostra disciplina, turma, data_aula, hora de criação, hora de encerramento, total de presentes, e tabela:

| Matrícula | Nome | Turma | Horário | IP | Dispositivo |

(IP/Dispositivo opcionalmente colapsáveis para não poluir o mobile.)

## Restrições respeitadas
Sem finanças, notas ou gestão escolar — apenas presença por QR.

## Próximos passos após aprovação
1. Habilitar Lovable Cloud.
2. Migration: tabelas + índices + RLS + grants + trigger de profile + RPC `registrar_presenca`.
3. Implementar páginas + server functions na ordem: auth → dashboard → nova sala/QR → registro público do aluno → histórico.
4. Polir design (tema limpo, responsivo, shadcn).

Confirma para eu seguir?