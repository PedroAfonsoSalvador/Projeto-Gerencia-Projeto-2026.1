// Demo-only store backed by localStorage. No backend.
export type Presenca = { id: string; nome: string; horario: string };
export type Sessao = {
  id: string;
  disciplina: string;
  turma: string;
  data_criacao: string; // ISO
  status: "aberta" | "encerrada";
  token: string;
  presencas: Presenca[];
};

const KEY = "demo_sessoes_v1";
const AUTH_KEY = "demo_auth_v1";

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

function seed(): Sessao[] {
  return [
    {
      id: "seed-1",
      disciplina: "Cálculo I",
      turma: "AM",
      data_criacao: "2026-06-12T08:00:00",
      status: "encerrada",
      token: "demo-token-calc1",
      presencas: [
        { id: "p1", nome: "João Silva", horario: "2026-06-12T08:02:00" },
        { id: "p2", nome: "Maria Souza", horario: "2026-06-12T08:03:00" },
        { id: "p3", nome: "Pedro Santos", horario: "2026-06-12T08:05:00" },
      ],
    },
    {
      id: "seed-2",
      disciplina: "Física Geral",
      turma: "BM",
      data_criacao: "2026-06-10T10:00:00",
      status: "encerrada",
      token: "demo-token-fisica",
      presencas: [
        { id: "p4", nome: "Ana Costa", horario: "2026-06-10T10:01:00" },
        { id: "p5", nome: "Lucas Almeida", horario: "2026-06-10T10:04:00" },
        { id: "p6", nome: "Bruno Lima", horario: "2026-06-10T10:05:00" },
      ],
    },
    {
      id: "seed-3",
      disciplina: "Estruturas de Dados",
      turma: "CM",
      data_criacao: "2026-06-08T14:00:00",
      status: "encerrada",
      token: "demo-token-ed",
      presencas: [
        { id: "p7", nome: "Rafael Oliveira", horario: "2026-06-08T14:02:00" },
        { id: "p8", nome: "Juliana Rocha", horario: "2026-06-08T14:03:00" },
        { id: "p9", nome: "Carlos Ferreira", horario: "2026-06-08T14:07:00" },
      ],
    },
  ];
}

function isBrowser() {
  return typeof window !== "undefined";
}

export function listSessoes(): Sessao[] {
  if (!isBrowser()) return [];
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    const s = seed();
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
  try {
    return JSON.parse(raw) as Sessao[];
  } catch {
    const s = seed();
    localStorage.setItem(KEY, JSON.stringify(s));
    return s;
  }
}

function save(all: Sessao[]) {
  localStorage.setItem(KEY, JSON.stringify(all));
  // notify same-tab listeners
  window.dispatchEvent(new Event("demo-store-change"));
}

export function getSessao(id: string): Sessao | undefined {
  return listSessoes().find((s) => s.id === id);
}

export function getSessaoByToken(token: string): Sessao | undefined {
  return listSessoes().find((s) => s.token === token);
}

export function criarSessao(input: { disciplina: string; turma: string }): Sessao {
  const all = listSessoes();
  const s: Sessao = {
    id: uid(),
    disciplina: input.disciplina,
    turma: input.turma,
    data_criacao: new Date().toISOString(),
    status: "aberta",
    token: uid() + uid(),
    presencas: [],
  };
  save([s, ...all]);
  return s;
}

export function encerrarSessao(id: string) {
  const all = listSessoes();
  const next = all.map((s) => (s.id === id ? { ...s, status: "encerrada" as const } : s));
  save(next);
}

export function registrarPresenca(token: string, nome?: string): { ok: boolean; sessao?: Sessao } {
  const all = listSessoes();
  const idx = all.findIndex((s) => s.token === token);
  if (idx === -1) return { ok: false };
  const sessao = all[idx];
  if (sessao.status !== "aberta") return { ok: true, sessao };
  const novo: Presenca = {
    id: uid(),
    nome: nome?.trim() || `Aluno ${sessao.presencas.length + 1}`,
    horario: new Date().toISOString(),
  };
  const updated: Sessao = { ...sessao, presencas: [...sessao.presencas, novo] };
  const next = [...all];
  next[idx] = updated;
  save(next);
  return { ok: true, sessao: updated };
}

export function subscribe(cb: () => void) {
  if (!isBrowser()) return () => {};
  const handler = () => cb();
  window.addEventListener("storage", handler);
  window.addEventListener("demo-store-change", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("demo-store-change", handler);
  };
}

// --- fake auth ---
export function isAuthed(): boolean {
  if (!isBrowser()) return false;
  return localStorage.getItem(AUTH_KEY) === "1";
}
export function signIn() {
  localStorage.setItem(AUTH_KEY, "1");
}
export function signOut() {
  localStorage.removeItem(AUTH_KEY);
}
