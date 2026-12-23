import { createClient } from "@/lib/supabase/server";
import { Button, Card } from "@/components/ui";
import { ProvidersClient, type ProviderRow } from "./ProvidersClient";

export const instant = false;

export default async function ProvidersAdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();

  if (profile?.role !== "admin") {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Gestor de Fornecedores IA</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Área reservada a administradores.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            As funções <code>ai_admin_save_providers</code>, <code>ai_admin_set_limits</code> e{" "}
            <code>ai_admin_providers</code> recusam no servidor qualquer conta sem o papel <code>admin</code>. Testado: um
            utilizador comum recebe <code>42501 sem permissao</code>.
          </p>
        </Card>
      </div>
    );
  }

  const [{ data: providers, error }, { data: settings }] = await Promise.all([
    supabase.rpc("ai_admin_providers"),
    supabase.from("ai_settings").select("daily_limit, monthly_limit, enabled").eq("id", "global").maybeSingle(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Gestor de Fornecedores IA</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Adiciona ou remove fornecedores, liga e desliga cada API, define o principal e a ordem de fallback, vê o estado da
          conexão, o consumo e os limites. Tudo é guardado no servidor — as chaves continuam a viver nos secrets do Supabase.
        </p>
        </div>
        <Button href="/ai/admin" variant="secondary" size="sm">
          Ver utilização
        </Button>
      </div>

      {error ? (
        <Card className="p-5">
          <p className="text-sm font-bold">Não foi possível ler os fornecedores.</p>
          <p className="mt-1 text-[12px] text-ink-2">{error.message}</p>
        </Card>
      ) : (
        <ProvidersClient
          providers={(providers ?? []) as ProviderRow[]}
          limits={{
            daily: settings?.daily_limit ?? 40,
            monthly: settings?.monthly_limit ?? 600,
            enabled: settings?.enabled ?? true,
          }}
        />
      )}
    </div>
  );
}
