import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { encerrarSessao, getSessao, subscribe, type Sessao } from "@/lib/demo-store";

export const Route = createFileRoute("/_authenticated/sala/$sessaoId")({
  head: () => ({ meta: [{ title: "Sala — Presença Universitária" }] }),
  component: SalaPage,
});

function SalaPage() {
  const { sessaoId } = Route.useParams();
  const navigate = useNavigate();
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    function load() {
      const s = getSessao(sessaoId);
      if (!s) {
        toast.error("Sessão não encontrada");
        navigate({ to: "/dashboard" });
        return;
      }
      setSessao(s);
    }
    load();
    return subscribe(load);
  }, [sessaoId, navigate]);

  // ==========================================
  // O SEU AJUSTE FOI FEITO EXATAMENTE AQUI:
  // ==========================================
  useEffect(() => {
    if (!sessao) return;
    
    // Criamos uma mensagem em texto plano aproveitando os dados da própria chamada
    const textoMensagem = `✓ Presença Confirmada!\nDisciplina: ${sessao.disciplina}\nTurma: ${sessao.turma}`;
    
    // Passamos o texto direto para o gerador de QR Code
    QRCode.toDataURL(textoMensagem, { width: 720, margin: 1, errorCorrectionLevel: "M" }).then(setQrDataUrl);
  }, [sessao]);

  function encerrar() {
    if (!sessao) return;
    if (!confirm("Encerrar a chamada? O QR Code ficará inválido.")) return;
    encerrarSessao(sessao.id);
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

  const dt = new Date(sessao.data_criacao);
  const dataFmt = dt.toLocaleDateString("pt-BR");
  const horaFmt = dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const count = sessao.presencas.length;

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
              <img src={qrDataUrl} alt="QR Code da chamada" className="w-full max-w-md aspect-square rounded-lg" />
            ) : (
              <div className="w-full max-w-md aspect-square flex items-center justify-center bg-muted rounded-lg">
                <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
              </div>
            )}

            <div className="mt-6 flex items-center gap-2 text-sm">
              <Users className="w-4 h-4 text-muted-foreground" />
              <span className="font-medium">Presenças registradas: {count}</span>
            </div>

            {sessao.status === "aberta" && (
              <Button variant="destructive" className="mt-6" onClick={encerrar}>
                Encerrar sala
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Alterado o rodapé apenas para refletir a mudança no teste */}
        <p className="text-center text-xs text-muted-foreground mt-4 break-all">
          Modo de teste local ativo: O QR Code exibirá o texto de validação diretamente na câmera.
        </p>
      </main>
    </div>
  );
}