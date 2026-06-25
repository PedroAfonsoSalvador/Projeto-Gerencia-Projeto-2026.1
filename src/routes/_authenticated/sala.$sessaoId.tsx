import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";

export const Route = createFileRoute("/_authenticated/sala/$sessaoId")({
  head: () => ({ meta: [{ title: "Sala — Presença Escolar" }] }),
  component: SalaPage,
});

type Sessao = {
  id: string;
  disciplina: string;
  turma: string;
  data_aula: string;
  token_qrcode: string;
  data_criacao: string;
  data_encerramento: string | null;
  status: "aberta" | "encerrada";
};

function SalaPage() {
  const { sessaoId } = Route.useParams();
  const navigate = useNavigate();
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [count, setCount] = useState(0);
  const [ending, setEnding] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase
        .from("sessoes_presenca")
        .select("*")
        .eq("id", sessaoId)
        .single();
      if (!active) return;
      if (error || !data) {
        toast.error("Sessão não encontrada");
        navigate({ to: "/dashboard" });
        return;
      }
      setSessao(data as Sessao);
      const url = `${window.location.origin}/presenca/${(data as Sessao).token_qrcode}`;
      const dataUrl = await QRCode.toDataURL(url, { width: 720, margin: 1, errorCorrectionLevel: "M" });
      if (active) setQrDataUrl(dataUrl);
    }
    load();
    return () => {
      active = false;
    };
  }, [sessaoId, navigate]);

  // Realtime-ish: poll presence count every 4s while open
  useEffect(() => {
    if (!sessao || sessao.status !== "aberta") return;
    let cancelled = false;
    async function tick() {
      const { count: c } = await supabase
        .from("presencas")
        .select("id", { count: "exact", head: true })
        .eq("sessao_id", sessaoId);
      if (!cancelled && typeof c === "number") setCount(c);
    }
    tick();
    const t = setInterval(tick, 4000);
    return () => {
      cancelled = true;
      clearInterval(t);
    };
  }, [sessao, sessaoId]);

  async function encerrar() {
    if (!sessao) return;
    if (!confirm("Encerrar a chamada? O QR Code ficará inválido.")) return;
    setEnding(true);
    const { error } = await supabase
      .from("sessoes_presenca")
      .update({ status: "encerrada", data_encerramento: new Date().toISOString() })
      .eq("id", sessao.id);
    setEnding(false);
    if (error) return toast.error(error.message);
    toast.success("Chamada encerrada");
    navigate({ to: "/historico/$sessaoId", params: { sessaoId: sessao.id } });
  }

  if (!sessao) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const dataFmt = new Date(sessao.data_aula + "T00:00:00").toLocaleDateString("pt-BR");
  const horaFmt = new Date(sessao.data_criacao).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <p className="text-sm text-muted-foreground">{dataFmt} · iniciada às {horaFmt}</p>
          <h1 className="text-2xl md:text-3xl font-semibold mt-1">{sessao.disciplina}</h1>
          <p className="text-muted-foreground">Turma {sessao.turma}</p>
        </div>

        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="p-6 flex flex-col items-center">
            {sessao.status === "encerrada" ? (
              <div className="py-20 text-center">
                <p className="text-lg font-medium">Chamada encerrada</p>
                <p className="text-sm text-muted-foreground mt-1">Este QR Code não aceita mais registros.</p>
              </div>
            ) : qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="QR Code da chamada"
                className="w-full max-w-md aspect-square rounded-lg"
              />
            ) : (
              <div className="w-full max-w-md aspect-square flex items-center justify-center bg-muted rounded-lg">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            )}

            <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
              <Users className="w-4 h-4" />
              <span>{count} presença{count === 1 ? "" : "s"} registrada{count === 1 ? "" : "s"}</span>
            </div>

            {sessao.status === "aberta" && (
              <Button variant="destructive" className="mt-6" onClick={encerrar} disabled={ending}>
                {ending ? "Encerrando..." : "Encerrar sala"}
              </Button>
            )}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground mt-4 break-all">
          Link: {window.location.origin}/presenca/{sessao.token_qrcode}
        </p>
      </main>
    </div>
  );
}
