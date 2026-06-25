import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, GraduationCap, XCircle } from "lucide-react";
import { registrarPresenca } from "@/lib/demo-store";

export const Route = createFileRoute("/presenca/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Registrar presença" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PresencaPage,
});

type Status = { kind: "loading" } | { kind: "ok"; encerrada: boolean } | { kind: "error" };

function PresencaPage() {
  const { token } = Route.useParams();
  const [status, setStatus] = useState<Status>({ kind: "loading" });

  useEffect(() => {
    const res = registrarPresenca(token);
    if (!res.ok) {
      setStatus({ kind: "error" });
      return;
    }
    setStatus({ kind: "ok", encerrada: res.sessao?.status === "encerrada" });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--gradient-hero)]">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-primary-foreground">
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-2">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold">Presença</h1>
        </div>

        <Card className="shadow-[var(--shadow-card)]">
          <CardContent className="py-12 text-center">
            {status.kind === "loading" && (
              <p className="text-muted-foreground">Registrando...</p>
            )}
            {status.kind === "ok" && !status.encerrada && (
              <>
                <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto mb-3" />
                <h2 className="text-xl font-semibold">Presença Registrada com Sucesso</h2>
                <p className="text-sm text-muted-foreground mt-2">Você pode fechar esta página.</p>
              </>
            )}
            {status.kind === "ok" && status.encerrada && (
              <>
                <XCircle className="w-14 h-14 text-amber-500 mx-auto mb-3" />
                <h2 className="text-lg font-semibold">Chamada encerrada</h2>
                <p className="text-sm text-muted-foreground mt-2">Esta chamada não aceita mais registros.</p>
              </>
            )}
            {status.kind === "error" && (
              <>
                <XCircle className="w-14 h-14 text-destructive mx-auto mb-3" />
                <h2 className="text-lg font-semibold">QR Code inválido</h2>
                <p className="text-sm text-muted-foreground mt-2">Peça ao professor um novo QR Code.</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
