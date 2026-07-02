import { createFileRoute, useParams } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/lib/supabase"; // Assumindo que você tem o cliente supabase configurado
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";

export const Route = createFileRoute("/presenca/$token")({
  component: RegistrarPresenca,
});

function RegistrarPresenca() {
  const { token } = Route.useParams();
  const [nome, setNome] = useState("");
  const [matricula, setMatricula] = useState("");
  const [sucesso, setSucesso] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    
    // Aqui nós chamamos a função do backend (Supabase) que já está definida nos seus types
    const { data, error } = await supabase.rpc("registrar_presenca", {
      p_nome: nome,
      p_matricula: matricula,
      p_token: token,
    });

    if (error) {
      toast.error("Erro ao registrar presença. A chamada pode estar encerrada.");
      console.error(error);
    } else {
      setSucesso(true);
      toast.success("Presença confirmada com sucesso!");
    }
  }

  if (sucesso) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50">
        <h1 className="text-2xl font-bold text-green-700">✓ Presença Confirmada!</h1>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 flex flex-col items-center justify-center">
      <h1 className="text-2xl font-bold mb-4">Registrar Presença</h1>
      <form onSubmit={handleSubmit} className="w-full max-w-sm space-y-4">
        <div>
          <label>Nome Completo</label>
          <Input value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div>
          <label>Matrícula</label>
          <Input value={matricula} onChange={(e) => setMatricula(e.target.value)} required />
        </div>
        <Button type="submit" className="w-full">Confirmar Presença</Button>
      </form>
    </div>
  );
}