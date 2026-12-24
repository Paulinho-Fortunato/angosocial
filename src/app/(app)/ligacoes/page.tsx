import { createClient } from "@/lib/supabase/server";
import { getSocialStatusServer } from "@/lib/social-server";
import { ConnectionsClient } from "./ConnectionsClient";

export const instant = false;

/**
 * O estado das contas ligadas é resolvido no servidor (Edge Function
 * `social-import` com o token da sessão, timeout de 4s) e entregue
 * pronto ao cliente — sem o flash de "nenhuma conta ligada" nem a
 * espera pelo arranque a frio da função a partir do telemóvel.
 * Se a chamada falhar, `initialStatus` vem `null` e o cliente
 * (ConnectionsClient) carrega/revalida por si, com cache SWR em
 * sessionStorage para revisitas instantâneas.
 */
export default async function LigacoesPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id ?? null;
  const initialStatus = session
    ? await getSocialStatusServer(session.access_token)
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Ligações</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Autoriza as tuas contas profissionais através da Meta para consultar os dados que permitires. A leitura de perfis públicos para análise de concorrência pode ser limitada pelas redes.
        </p>
      </div>
      <ConnectionsClient initialStatus={initialStatus} userId={userId} />
    </div>
  );
}
