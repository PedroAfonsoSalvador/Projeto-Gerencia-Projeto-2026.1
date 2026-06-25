import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { ClipboardList, History, QrCode } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Presença Escolar" }] }),
  component: Dashboard,
});

const novaSalaSchema = z.object({
  disciplina: z.string().trim().min(2, "Informe a disciplina").max(80),
  turma: z.string().trim().min(1, "Informe a turma").max(80),
  data_aula: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida"),
});

function genToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function Dashboard() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function criarSala(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const parsed = novaSalaSchema.safeParse({
      disciplina: fd.get("disciplina"),
      turma: fd.get("turma"),
      data_aula: fd.get("data_aula"),
    });
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);

    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setLoading(false);
      return toast.error("Sessão expirou");
    }
    const token = genToken();
    const { data, error } = await supabase
      .from("sessoes_presenca")
      .insert({
        professor_id: userData.user.id,
        disciplina: parsed.data.disciplina,
        turma: parsed.data.turma,
        data_aula: parsed.data.data_aula,
        token_qrcode: token,
      })
      .select("id")
      .single();
    setLoading(false);
    if (error || !data) return toast.error(error?.message ?? "Erro ao criar sala");
    setOpen(false);
    navigate({ to: "/sala/$sessaoId", params: { sessaoId: data.id } });
  }

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Olá, professor</h1>
          <p className="text-muted-foreground mt-1">O que você quer fazer agora?</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Card className="cursor-pointer hover:border-primary transition-colors shadow-[var(--shadow-card)]">
                <CardHeader>
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-2">
                    <QrCode className="w-6 h-6" />
                  </div>
                  <CardTitle>Iniciar Sala</CardTitle>
                  <CardDescription>Crie uma nova chamada e gere um QR Code único.</CardDescription>
                </CardHeader>
              </Card>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Nova chamada</DialogTitle>
                <DialogDescription>Informe os dados da aula. Um QR Code único será gerado.</DialogDescription>
              </DialogHeader>
              <form onSubmit={criarSala} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="disciplina">Disciplina</Label>
                  <Input id="disciplina" name="disciplina" placeholder="Ex: Matemática" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="turma">Turma</Label>
                  <Input id="turma" name="turma" placeholder="Ex: 2º Ano A" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="data_aula">Data da aula</Label>
                  <Input id="data_aula" name="data_aula" type="date" defaultValue={today} required />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={loading}>
                    {loading ? "Criando..." : "Confirmar"}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Card
            className="cursor-pointer hover:border-primary transition-colors shadow-[var(--shadow-card)]"
            onClick={() => navigate({ to: "/historico" })}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-xl bg-accent text-accent-foreground flex items-center justify-center mb-2">
                <History className="w-6 h-6" />
              </div>
              <CardTitle>Histórico</CardTitle>
              <CardDescription>Veja todas as chamadas realizadas e suas presenças.</CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <Button variant="ghost" size="sm" className="px-0">
                <ClipboardList className="w-4 h-4 mr-2" /> Abrir histórico
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
