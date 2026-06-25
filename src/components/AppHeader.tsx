import { Link, useNavigate } from "@tanstack/react-router";
import { GraduationCap, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { signOut } from "@/lib/demo-store";

export function AppHeader() {
  const navigate = useNavigate();
  function handleSignOut() {
    signOut();
    toast.success("Sessão encerrada");
    navigate({ to: "/auth", replace: true });
  }
  return (
    <header className="border-b bg-card">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/dashboard" className="flex items-center gap-2 font-semibold">
          <span className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
            <GraduationCap className="w-4 h-4" />
          </span>
          Presença Universitária
        </Link>
        <Button variant="ghost" size="sm" onClick={handleSignOut}>
          <LogOut className="w-4 h-4 mr-2" /> Sair
        </Button>
      </div>
    </header>
  );
}
