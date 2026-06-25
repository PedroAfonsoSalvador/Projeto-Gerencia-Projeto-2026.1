import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Loader2 } from "lucide-react";
import { getSessao, subscribe, type Sessao } from "@/lib/demo-store";

export const Route = createFileRoute("/_authenticated/historico/$sessaoId")({
  head: () => ({ meta: [{ title: "Detalhes da chamada — Prense" }] }),
  component: DetalhePage,
});

function DetalhePage() {
  const { sessaoId } = Route.useParams();
  const navigate = useNavigate();
  const [sessao, setSessao] = useState<Sessao | null>(null);

  useEffect(() => {
    const load = () => {
      const s = getSessao(sessaoId);
      if (!s) {
        navigate({ to: "/historico" });
        return;
      }
      setSessao(s);
    };
    load();
    return subscribe(load);
  }, [sessaoId, navigate]);

  if (!sessao) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const dt = new Date(sessao.data_criacao);
  const dataFmt = dt.toLocaleDateString("pt-BR");
  const horaInicio = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const horaFim = sessao.data_encerramento
    ? new Date(sessao.data_encerramento).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <Button variant="ghost" size="sm" asChild className="mb-4">
          <Link to="/historico">
            <ArrowLeft className="w-4 h-4 mr-2" /> Voltar
          </Link>
        </Button>

        <Card className="mb-6 shadow-[var(--shadow-card)]">
          <CardHeader>
            <div className="flex items-center gap-2 flex-wrap">
              <CardTitle>{sessao.disciplina}</CardTitle>
              <Badge variant={sessao.status === "aberta" ? "default" : "secondary"}>
                {sessao.status === "aberta" ? "Aberta" : "Encerrada"}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">Turma {sessao.turma}</p>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Data</p>
                <p className="font-medium">{dataFmt}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Abertura</p>
                <p className="font-medium">{horaInicio}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Encerramento</p>
                <p className="font-medium">{horaFim}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Presentes</p>
                <p className="font-medium">{sessao.presencas.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Alunos presentes</CardTitle>
          </CardHeader>
          <CardContent>
            {sessao.presencas.length === 0 ? (
              <p className="text-sm text-muted-foreground py-6 text-center">
                Nenhuma presença registrada nesta chamada.
              </p>
            ) : (
              <div className="overflow-x-auto -mx-4 md:mx-0">
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground border-b">
                    <tr>
                      <th className="px-4 py-2 font-medium">Nome</th>
                      <th className="px-4 py-2 font-medium">Horário da Presença</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessao.presencas.map((p) => (
                      <tr key={p.id} className="border-b last:border-b-0">
                        <td className="px-4 py-2">{p.nome}</td>
                        <td className="px-4 py-2 text-muted-foreground">
                          {new Date(p.horario).toLocaleTimeString("pt-BR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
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
