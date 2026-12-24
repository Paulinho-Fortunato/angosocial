import { createClient } from "@/lib/supabase/server";
import { SettingsClient } from "./SettingsClient";

export default async function DefinicoesPage() {
  const supabase = await createClient();
  const [{ data: { user } }, { data: profile }, { data: sub }] = await Promise.all([
    supabase.auth.getUser(),
    supabase.from("profiles").select("*").maybeSingle(),
    supabase.from("subscriptions").select("*").maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Definições</h1>
        <p className="text-sm text-muted-foreground">Conta, plano, aparência e ligações.</p>
      </div>

      <SettingsClient
        userId={user?.id ?? ""}
        email={user?.email ?? ""}
        fullName={(profile as { full_name?: string } | null)?.full_name ?? ""}
        plan={(sub as { plan?: string } | null)?.plan ?? "free"}
        status={(sub as { status?: string } | null)?.status ?? "ativa"}
      />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
