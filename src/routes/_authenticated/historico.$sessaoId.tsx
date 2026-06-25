import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/historico/$sessaoId")({
  head: () => ({ meta: [{ title: "Detalhes da chamada" }] }),
  component: DetalhePage,
});

type Sessao = {
  id: string;
  disciplina: string;
  turma: string;
  data_aula: string;
  data_criacao: string;
  data_encerramento: string | null;
  status: "aberta" | "encerrada";
};
type Presenca = {
  id: string;
  nome_snapshot: string;
  matricula_snapshot: string;
  turma_snapshot: string;
  horario_registro: string;
  ip_address: string | null;
  user_agent: string | null;
};

function DetalhePage() {
  const { sessaoId } = Route.useParams();
  const navigate = useNavigate();
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [presencas, setPresencas] = useState<Presenca[] | null>(null);

  useEffect(() => {
    (async () => {
      const [s, p] = await Promise.all([
        supabase.from("sessoes_presenca").select("*").eq("id", sessaoId).single(),
        supabase
          .from("presencas")
          .select("id, nome_snapshot, matricula_snapshot, turma_snapshot, horario_registro, ip_address, user_agent")
          .eq("sessao_id", sessaoId)
          .order("horario_registro", { ascending: true }),
      ]);
      if (s.error || !s.data) {
        navigate({ to: "/historico" });
        return;
      }
      setSessao(s.data as Sessao);
      setPresencas((p.data ?? []) as Presenca[]);
    })();
  }, [sessaoId, navigate]);

  if (!sessao || !presencas) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const dataFmt = new Date(sessao.data_aula + "T00:00:00").toLocaleDateString("pt-BR");
  const horaInicio = new Date(sessao.data_criacao).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const horaFim = sessao.data_encerramento
    ? new Date(sessao.data_encerramento).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
    : null;

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link to="/historico"><ArrowLeft className="w-4 h-4 mr-2" /> Voltar</Link>
        </Button>

        <Card className="mb-6 shadow-[var(--shadow-card)]">
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle>{sessao.disciplina}</CardTitle>
              <Badge variant={sessao.status === "aberta" ? "default" : "secondary"}>
                {sessao.status === "aberta" ? "Aberta" : "Encerrada"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              Turma {sessao.turma} · {dataFmt} · {horaInicio}
              {horaFim ? ` – ${horaFim}` : ""}
            </p>
          </CardHeader>
          <CardContent>
            <p className="text-sm">
              <span className="font-medium">{presencas.length}</span>{" "}
              presença{presencas.length === 1 ? "" : "s"} registrada{presencas.length === 1 ? "" : "s"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alunos presentes</CardTitle>
          </CardHeader>
          <CardContent>
            {presencas.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhuma presença registrada nesta chamada.
              </p>
            ) : (
              <div className="overflow-x-auto -mx-4 md:mx-0">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground border-b">
                    <tr>
                      <th className="px-4 py-2 font-medium">Matrícula</th>
                      <th className="px-4 py-2 font-medium">Nome</th>
                      <th className="px-4 py-2 font-medium">Horário</th>
                      <th className="px-4 py-2 font-medium hidden md:table-cell">IP</th>
                      <th className="px-4 py-2 font-medium hidden lg:table-cell">Dispositivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {presencas.map((p) => (
                      <tr key={p.id} className="border-b last:border-b-0">
                        <td className="px-4 py-2 font-mono text-xs">{p.matricula_snapshot}</td>
                        <td className="px-4 py-2">{p.nome_snapshot}</td>
                        <td className="px-4 py-2 text-muted-foreground">
                          {new Date(p.horario_registro).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                        </td>
                        <td className="px-4 py-2 text-xs text-muted-foreground hidden md:table-cell">
                          {p.ip_address ?? "—"}
                        </td>
                        <td className="px-4 py-2 text-xs text-muted-foreground hidden lg:table-cell truncate max-w-[260px]">
                          {p.user_agent ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
