import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { History, LogOut, QrCode } from "lucide-react";
import { signOut } from "@/lib/demo-store"; // Mantido temporariamente para não quebrar o login falso
import { supabase } from "@/lib/supabase"; // Importação do banco de dados real

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Presença Universitária" }] }),
  component: Dashboard,
});

const schema = z.object({
  disciplina: z.string().trim().min(2, "Informe a disciplina").max(80),
  turma: z.string().trim().min(1, "Informe a turma").max(40),
});

function Dashboard() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  // A função agora é assíncrona (async) porque vai se comunicar com a internet/banco
  async function criar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    const fd = new FormData(e.currentTarget);
    const parsed = schema.safeParse({ disciplina: fd.get("disciplina"), turma: fd.get("turma") });
    
    if (!parsed.success) return toast.error(parsed.error.errors[0].message);
    
    // Gera um token aleatório de 8 caracteres para o link da sala
    const tokenGerado = Math.random().toString(36).substring(2, 10);

    // Salva a sessão no Supabase
    const { data, error } = await supabase
      .from('sessoes')
      .insert([
        { 
          disciplina: parsed.data.disciplina, 
          turma: parsed.data.turma,
          token: tokenGerado,
          status: 'aberta'
        }
      ])
      .select() // Retorna os dados recém-inseridos
      .single();

    if (error || !data) {
      console.error("Erro do Supabase:", error);
      return toast.error("Erro ao criar a sala no banco de dados.");
    }

    toast.success("Sala criada com sucesso!");
    setOpen(false);
    
    // Navega para a página da sala usando o ID real do banco
    navigate({ to: "/sala/$sessaoId", params: { sessaoId: data.id } });
  }

  function sair() {
    signOut();
    toast.success("Sessão encerrada");
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen">
      <AppHeader />
      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-semibold tracking-tight">Olá, professor</h1>
          <p className="text-muted-foreground mt-1">O que você quer fazer agora?</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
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
                <DialogDescription>A data e o horário são capturados automaticamente.</DialogDescription>
              </DialogHeader>
              <form onSubmit={criar} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="disciplina">Disciplina</Label>
                  <Input id="disciplina" name="disciplina" placeholder="Ex: Cálculo I" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="turma">Turma</Label>
                  <Input id="turma" name="turma" placeholder="Ex: AM" required />
                </div>
                <DialogFooter>
                  <Button type="submit">Gerar QR Code</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Card
            role="button"
            tabIndex={0}
            className="cursor-pointer hover:border-primary transition-colors shadow-[var(--shadow-card)]"
            onClick={() => navigate({ to: "/historico" })}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && navigate({ to: "/historico" })}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-xl bg-accent text-accent-foreground flex items-center justify-center mb-2">
                <History className="w-6 h-6" />
              </div>
              <CardTitle>Histórico</CardTitle>
              <CardDescription>Veja todas as chamadas realizadas e suas presenças.</CardDescription>
            </CardHeader>
          </Card>

          <Card
            role="button"
            tabIndex={0}
            className="cursor-pointer hover:border-destructive transition-colors shadow-[var(--shadow-card)]"
            onClick={sair}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && sair()}
          >
            <CardHeader>
              <div className="w-12 h-12 rounded-xl bg-destructive/10 text-destructive flex items-center justify-center mb-2">
                <LogOut className="w-6 h-6" />
              </div>
              <CardTitle>Sair</CardTitle>
              <CardDescription>Encerrar a sessão.</CardDescription>
            </CardHeader>
          </Card>
        </div>
      </main>
    </div>
  );
}