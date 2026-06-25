// Demo store backed by localStorage.
export type Presenca = { id: string; nome: string; horario: string };
export type Sessao = {
  id: string;
  disciplina: string;
  turma: string;
  data_criacao: string; // ISO (abertura)
  data_encerramento?: string; // ISO
  status: "aberta" | "encerrada";
  token: string;
  presencas: Presenca[];
};

const KEY = "prense_sessoes_v2";
const AUTH_KEY = "prense_auth_v1";

function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

const NOMES = [
  "Gabriel Lima", "Lucas Ferreira", "João Pedro Costa", "Mariana Alves",
  "Beatriz Carvalho", "Rafael Oliveira", "Juliana Rocha", "Carlos Eduardo Santos",
  "Ana Beatriz Souza", "Pedro Henrique Almeida", "Bruno Martins", "Larissa Ribeiro",
  "Felipe Andrade", "Camila Nogueira", "Thiago Mendes", "Isabela Cardoso",
  "Vinícius Barbosa", "Letícia Gomes", "Matheus Pereira", "Natália Freitas",
  "Gustavo Moreira", "Renata Vieira", "Daniel Castro", "Patrícia Duarte",
  "Eduardo Ramos", "Sofia Pinheiro", "André Fernandes", "Carolina Barros",
  "Henrique Teixeira", "Júlia Machado", "Rodrigo Cunha", "Fernanda Lopes",
  "Vitor Hugo Cardoso", "Amanda Pires", "Leonardo Tavares", "Bianca Macedo",
];

function gerarPresencas(qtd: number, baseISO: string): Presenca[] {
  const base = new Date(baseISO).getTime();
  const usados = new Set<number>();
  const lista: Presenca[] = [];
  const nomes = [...NOMES].sort(() => Math.random() - 0.5).slice(0, qtd);
  for (let i = 0; i < qtd; i++) {
    let idx;
    do {
      idx = i;
    } while (usados.has(idx) && usados.size < qtd);
    usados.add(idx);
    // espalhar entre 1 e 12 minutos depois da abertura, com variações
    const minuto = 1 + Math.floor((i / qtd) * 10) + Math.floor(Math.random() * 3);
    const ts = new Date(base + minuto * 60_000 + Math.floor(Math.random() * 30_000));
    lista.push({ id: uid(), nome: nomes[i], horario: ts.toISOString() });
  }
  return lista.sort((a, b) => a.horario.localeCompare(b.horario));
}

function fechar(baseISO: string, minutos: number): string {
  return new Date(new Date(baseISO).getTime() + minutos * 60_000).toISOString();
}

function seed(): Sessao[] {
  const base = (iso: string) => iso;
  const mk = (
    id: string,
    disciplina: string,
    turma: string,
    abertura: string,
    qtd: number,
    duracao: number,
  ): Sessao => ({
    id,
    disciplina,
    turma,
    data_criacao: base(abertura),
    data_encerramento: fechar(abertura, duracao),
    status: "encerrada",
    token: "tk-" + id,
    presencas: gerarPresencas(qtd, abertura),
  });

  return [
    mk("ses-001", "Cálculo I", "AM", "2026-06-23T08:00:00", 24, 95),
    mk("ses-002", "Banco de Dados", "CM", "2026-06-22T14:00:00", 27, 100),
    mk("ses-003", "Sistemas Operacionais", "BM", "2026-06-22T10:00:00", 22, 90),
    mk("ses-004", "Estruturas de Dados", "AM", "2026-06-19T08:00:00", 26, 95),
    mk("ses-005", "Programação Orientada a Objetos", "BM", "2026-06-18T10:00:00", 29, 100),
    mk("ses-006", "Redes de Computadores", "DM", "2026-06-17T16:00:00", 21, 90),
    mk("ses-007", "Álgebra Linear", "AM", "2026-06-16T08:00:00", 25, 95),
    mk("ses-008", "Física Geral", "BM", "2026-06-15T10:00:00", 23, 95),
    mk("ses-009", "Arquitetura de Computadores", "CM", "2026-06-12T14:00:00", 28, 100),
    mk("ses-010", "Cálculo II", "EM", "2026-06-11T19:00:00", 20, 90),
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
  window.dispatchEvent(new Event("prense-store-change"));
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
  const next = all.map((s) =>
    s.id === id
      ? { ...s, status: "encerrada" as const, data_encerramento: new Date().toISOString() }
      : s,
  );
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
  window.addEventListener("prense-store-change", handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener("prense-store-change", handler);
  };
}

// --- auth mock ---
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
