import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { GraduationCap } from "lucide-react";
import { signIn } from "@/lib/demo-store";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar — Presença Universitária" },
      { name: "description", content: "Acesso de demonstração ao sistema de presença por QR Code." },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function onLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email.includes("@")) return toast.error("Email deve conter @");
    if (!password.trim()) return toast.error("Informe uma senha");
    signIn();
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[var(--gradient-hero)]">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center mb-8 text-primary-foreground">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center mb-3">
            <GraduationCap className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-semibold">Presença Universitária</h1>
          <p className="text-sm opacity-90 mt-1">Chamada por QR Code</p>
        </div>
        <Card className="shadow-[var(--shadow-card)]">
          <CardHeader>
            <CardTitle>Entrar</CardTitle>
            <CardDescription>Versão de demonstração — qualquer email com "@" e qualquer senha.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={onLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="professor@teste.com"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Senha</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="qualquercoisa"
                  required
                />
              </div>
              <Button type="submit" className="w-full">Entrar</Button>
            </form>
          </CardContent>
        </Card>
        <p className="text-center text-xs text-primary-foreground/80 mt-6">
          <Link to="/" className="underline">Voltar</Link>
        </p>
      </div>
    </div>
  );
}
