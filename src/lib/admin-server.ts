import { createClient as createSupabaseClient, type SupabaseClient, type User } from "@supabase/supabase-js";
import { createClient as createSessionClient } from "@/lib/supabase/server";

/**
 * Contexto de administração do site (só servidor):
 * - exige sessão válida;
 * - exige `profiles.role = 'admin'` para o utilizador da sessão
 *   (verificação feita na BD, não confia em nada do cliente);
 * - só então devolve um cliente service-role para operar sobre
 *   utilizadores/templates de todos.
 * A chave secreta nunca sai do servidor.
 */
export type AdminCtx =
  | { user: User; admin: SupabaseClient }
  | { error: string; status: number };

export async function requireAdmin(): Promise<AdminCtx> {
  const session = await createSessionClient();
  const {
    data: { user },
  } = await session.auth.getUser();
  if (!user) return { error: "Inicia sessão como administrador.", status: 401 };

  const { data: profile } = await session
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.role !== "admin") {
    return { error: "Só administradores do site podem fazer isto.", status: 403 };
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    return { error: "Administração não está configurada no servidor.", status: 503 };
  }
  const admin = createSupabaseClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  return { user, admin };
}

export function isUuid(v: unknown): v is string {
  return typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
}
