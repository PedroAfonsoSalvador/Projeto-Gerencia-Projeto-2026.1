import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, ChevronRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/historico")({
  head: () => ({ meta: [{ title: "Histórico — Presença Escolar" }] }),
  component: HistoricoPage,
});

type Item = {
  id: string;
  disciplina: string;
  turma: string;
  data_aula: string;
  data_criacao: string;
  status: "aberta" | "encerrada";
  total: number;
};

function HistoricoPage() {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from("sessoes_presenca")
        .select("id, disciplina, turma, data_aula, data_criacao, status, presencas(count)")
        .order("data_aula", { ascending: false })
        .order("data_criacao", { ascending: false });
      if (error) {
        setItems([]);
        return;
      }
      setItems(
        (data ?? []).map((s: any) => ({
          id: s.id,
          disciplina: s.disciplina,
          turma: s.turma,
          data_aula: s.data_aula,
          data_criacao: s.data_criacao,
          status: s.status,
          total: s.presencas?.[0]?.count ?? 0,
        })),
      );
    })();
  }, []);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold mb-1">Histórico</h1>
        <p className="text-muted-foreground mb-6">Chamadas realizadas, da mais recente para a mais antiga.</p>

        {!items ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : items.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground">
              Nenhuma chamada registrada ainda.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-2">
            {items.map((it) => (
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
                        <span className="text-muted-foreground text-sm">· {it.turma}</span>
                        <Badge variant={it.status === "aberta" ? "default" : "secondary"}>
                          {it.status === "aberta" ? "Aberta" : "Encerrada"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {new Date(it.data_aula + "T00:00:00").toLocaleDateString("pt-BR")} ·{" "}
                        {new Date(it.data_criacao).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} ·{" "}
                        {it.total} presença{it.total === 1 ? "" : "s"}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
