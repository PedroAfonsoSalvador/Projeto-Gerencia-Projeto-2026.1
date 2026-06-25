import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";
import { listSessoes, subscribe, type Sessao } from "@/lib/demo-store";

export const Route = createFileRoute("/_authenticated/historico/")({
  head: () => ({ meta: [{ title: "Histórico — Prense" }] }),
  component: HistoricoPage,
});

function HistoricoPage() {
  const [items, setItems] = useState<Sessao[]>([]);

  useEffect(() => {
    const load = () =>
      setItems(
        [...listSessoes()].sort(
          (a, b) => new Date(b.data_criacao).getTime() - new Date(a.data_criacao).getTime(),
        ),
      );
    load();
    return subscribe(load);
  }, []);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold mb-1">Histórico</h1>
        <p className="text-muted-foreground mb-6">
          Chamadas realizadas, da mais recente para a mais antiga.
        </p>

        {items.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Nenhuma chamada registrada ainda.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {items.map((it) => {
              const dt = new Date(it.data_criacao);
              return (
                <Link
                  key={it.id}
                  to="/historico/$sessaoId"
                  params={{ sessaoId: it.id }}
                  className="block"
                >
                  <Card className="hover:border-primary transition-colors">
                    <CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium truncate">{it.disciplina}</span>
                          <span className="text-muted-foreground text-sm">· Turma {it.turma}</span>
                          <Badge variant={it.status === "aberta" ? "default" : "secondary"}>
                            {it.status === "aberta" ? "Aberta" : "Encerrada"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                          {dt.toLocaleDateString("pt-BR")} ·{" "}
                          {dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} ·{" "}
                          {it.presencas.length} presença{it.presencas.length === 1 ? "" : "s"}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
