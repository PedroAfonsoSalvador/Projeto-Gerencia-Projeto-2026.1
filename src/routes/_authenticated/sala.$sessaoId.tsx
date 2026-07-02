import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { AppHeader } from "@/components/AppHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { Loader2, Users } from "lucide-react";
import { supabase } from "@/lib/supabase"; // Import real do banco de dados

export const Route = createFileRoute("/_authenticated/sala/$sessaoId")({
  head: () => ({ meta: [{ title: "Sala — Presença Universitária" }] }),
  component: SalaPage,
});

// Tipagem baseada na estrutura do Supabase
interface Sessao {
  id: string;
  disciplina: string;
  turma: string;
  token: string;
  status: string;
  data_criacao: string;
}

function SalaPage() {
  const { sessaoId } = Route.useParams();
  const navigate = useNavigate();
  
  const [sessao, setSessao] = useState<Sessao | null>(null);
  const [qtdPresencas, setQtdPresencas] = useState(0);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // 1. Busca os dados iniciais da sessão no Supabase
  useEffect(() => {
    async function carregarSala() {
      const { data, error } = await supabase
        .from('sessoes')
        .select('*')
        .eq('id', sessaoId)
        .single();

      if (error || !data) {
        toast.error("Sessão não encontrada");
        navigate({ to: "/dashboard" });
        return;
      }
      
      setSessao(data);

      // Busca a quantidade inicial de alunos já registrados
      const { count } = await supabase
        .from('presencas')
        .select('*', { count: 'exact', head: true })
        .eq('sessao_id', sessaoId);
        
      setQtdPresencas(count || 0);
    }
    
    carregarSala();
  }, [sessaoId, navigate]);

  // 2. Escuta o banco em Tempo Real via WebSockets
  useEffect(() => {
    if (!sessaoId || !sessao) return;

    const canal = supabase
      .channel('atualizacoes-presenca')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'presencas', filter: `sessao_id=eq.${sessaoId}` },
        async (payload) => {
          // 1. Atualiza o contador de presenças na tela
          setQtdPresencas((prev) => prev + 1);
          toast.success("Nova presença registrada!");

          // 2. GERA UM NOVO TOKEN ÚNICO
          const novoToken = Math.random().toString(36).substring(2, 10);

          // 3. ATUALIZA O SUPABASE COM O NOVO TOKEN
          const { data, error } = await supabase
            .from('sessoes')
            .update({ token: novoToken })
            .eq('id', sessaoId)
            .select()
            .single();

          if (!error && data) {
            // 4. Atualiza o estado da sessão local para o React gerar o novo QR Code
            setSessao(data);
          }
        }
      )
      .subscribe();

    return () => { 
      supabase.removeChannel(canal);
    };
  }, [sessaoId, sessao]); // Adicione 'sessao' aqui nas dependências

  // 3. Gera o QR Code dinâmico apontando para a página de registro do aluno
  useEffect(() => {
    if (!sessao) return;
    
    const baseUrl = typeof window !== "undefined" ? window.location.origin : "";
    const url = `${baseUrl}/presenca/${sessao.token}`;
    
    QRCode.toDataURL(url, { width: 720, margin: 1, errorCorrectionLevel: "M" }).then(setQrDataUrl);
  }, [sessao]);

// 4. Encerra a chamada atualizando o banco de dados real com o horário de fechamento
  async function encerrar() {
    if (!sessao) return;
    
    // Vamos tentar dar um update mais simples primeiro
    const { error } = await supabase
      .from('sessoes')
      .update({ 
        status: 'encerrada',
        data_encerramento: new Date().toISOString() 
      })
      .eq('id', sessao.id);

    if (error) {
      console.error("Erro detalhado:", error);
      toast.error(`Erro ao encerrar: ${error.message}`);
    } else {
      toast.success("Chamada encerrada!");
      navigate({ to: "/historico/$sessaoId", params: { sessaoId: sessao.id } });
    }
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
              <span className="font-medium">Presenças registradas: {qtdPresencas}</span>
            </div>

            {sessao.status === "aberta" && (
              <Button variant="destructive" className="mt-6" onClick={encerrar}>
                Encerrar sala
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Rodapé atualizado para refletir o link dinâmico */}
        <p className="text-center text-xs text-muted-foreground mt-4 break-all">
          Link: {typeof window !== "undefined" ? window.location.origin : ""}/presenca/{sessao.token}
        </p>
      </main>
    </div>
  );
}