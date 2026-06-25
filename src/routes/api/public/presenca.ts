import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

const bodySchema = z.object({
  token: z.string().min(8).max(128),
  matricula: z.string().trim().min(1).max(40),
  nome: z.string().trim().min(2).max(120),
});

export const Route = createFileRoute("/api/public/presenca")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let parsed;
        try {
          parsed = bodySchema.parse(await request.json());
        } catch {
          return Response.json({ error: "Dados inválidos" }, { status: 400 });
        }
        const xff = request.headers.get("x-forwarded-for") ?? "";
        const ip = xff.split(",")[0]?.trim() || request.headers.get("cf-connecting-ip") || null;
        const ua = request.headers.get("user-agent") ?? null;

        const supabase = createClient(
          process.env.SUPABASE_URL!,
          process.env.SUPABASE_PUBLISHABLE_KEY!,
          { auth: { storage: undefined, persistSession: false, autoRefreshToken: false } },
        );
        const { data, error } = await supabase.rpc("registrar_presenca", {
          p_token: parsed.token,
          p_matricula: parsed.matricula,
          p_nome: parsed.nome,
          p_ip: ip,
          p_user_agent: ua,
        });
        if (error) {
          return Response.json({ error: error.message }, { status: 400 });
        }
        return Response.json(data);
      },
    },
  },
});
