import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, GraduationCap, XCircle } from "lucide-react";

export const Route = createFileRoute("/presenca/$token")({
  head: () => ({
    meta: [
      { title: "Registrar presença" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: PresencaPage,
});

const schema = z.object({
  matricula: z.string().trim().min(1, "Informe sua matrícula").max(40),
  nome: z.string().trim().min(2, "Informe seu nome completo").max(120),
});

type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "ok"; disciplina: string; turma: string; aluno: string }
  | { kind: "error"; message: string };

function PresencaPage() {
  const { token } = Route.useParams();
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ matricula: fd.get("matricula"), nome: fd.get("nome") });
    if (!parsed.success) {
      setStatus({ kind: "error", message: parsed.error.errors[0].message });
      return;
    }
    setStatus({ kind: "loading" });
    try {
      const res = await fetch("/api/public/presenca", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, ...parsed.data }),
      });
      const json = await res.json();
      if (!res.ok) {
        setStatus({ kind: "error", message: json.error ?? "Falha ao registrar" });
        return;
      }
      setStatus({
        kind: "ok",
        disciplina: json.disciplina,
        turma: json.turma,
        aluno: json.aluno,
      });
    } catch {
      setStatus({ kind: "error", message: "Erro de rede" });
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--gradient-hero)]">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-6 text-primary-foreground">
          <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-2">
            <GraduationCap className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold">Registrar presença</h1>
        </div>

        <Card className="shadow-[var(--shadow-card)]">
          {status.kind === "ok" ? (
            <CardContent className="py-10 text-center">
              <CheckCircle2 className="w-12 h-12 text-success mx-auto mb-3" />
              <h2 className="text-lg font-semibold">Presença registrada!</h2>
              <p className="text-sm text-muted-foreground mt-2">
                {status.aluno} · {status.disciplina} · Turma {status.turma}
              </p>
            </CardContent>
          ) : (
            <>
              <CardHeader>
                <CardTitle>Identifique-se</CardTitle>
                <CardDescription>Informe matrícula e nome para confirmar sua presença.</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={submit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="matricula">Matrícula</Label>
                    <Input id="matricula" name="matricula" required maxLength={40} autoComplete="off" inputMode="numeric" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nome">Nome completo</Label>
                    <Input id="nome" name="nome" required maxLength={120} autoComplete="name" />
                  </div>
                  {status.kind === "error" && (
                    <div className="flex items-start gap-2 text-sm text-destructive">
                      <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                      <span>{status.message}</span>
                    </div>
                  )}
                  <Button type="submit" className="w-full" disabled={status.kind === "loading"}>
                    {status.kind === "loading" ? "Registrando..." : "Confirmar presença"}
                  </Button>
                </form>
              </CardContent>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
