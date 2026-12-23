import { createClient } from "@/lib/supabase/server";
import { Button, Card } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const instant = false;

type Stats = {
  total: number;
  hoje: number;
  mes: number;
  erros: number;
  por_fornecedor: Record<string, number>;
  por_funcionalidade: Record<string, number>;
  por_estado: Record<string, number>;
  por_modelo: Record<string, number>;
  por_utilizador: { user_id: string; nome: string; total: number; ok: number; ultimo: string }[];
  modelos_ativos: Record<string, string[]>;
  limites: { diario: number; mensal: number; ativo: boolean };
};

function Bars({ data }: { data: Record<string, number> }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(([, n]) => n));
  if (!entries.length) return <p className="text-[13px] text-ink-2">Sem dados.</p>;
  return (
    <ul className="space-y-2">
      {entries.map(([key, n]) => (
        <li key={key} className="text-[12px]">
          <div className="mb-0.5 flex justify-between">
            <span className="font-semibold">{key}</span>
            <span className="tnum font-bold">{n}</span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-primary" style={{ width: `${(n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function AiAdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user?.id ?? "").maybeSingle();

  if (profile?.role !== "admin") {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Administração de IA</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Área reservada a administradores.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            A verificação é feita no servidor e na base de dados: a função <code>ai_admin_stats</code> recusa qualquer conta
            sem o papel <code>admin</code> na tabela <code>profiles</code>, e as tabelas de utilização só expõem as linhas do
            próprio utilizador. Não há como contornar pelo browser.
          </p>
        </Card>
      </div>
    );
  }

  const { data, error } = await supabase.rpc("ai_admin_stats");
  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Administração de IA</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Não foi possível ler as estatísticas.</p>
          <p className="mt-1 text-[12px] text-ink-2">{error.message}</p>
        </Card>
      </div>
    );
  }

  const stats = data as Stats;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Administração de IA</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            Utilização real do gateway: pedidos, fornecedores, modelos, erros e utilizadores. Leitura protegida no servidor e
            na base de dados.
          </p>
        </div>
        <Button href="/ai/admin/fornecedores" size="md">
          Gestor de Fornecedores IA
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total de pedidos", value: stats.total },
          { label: "Hoje", value: stats.hoje },
          { label: "Este mês", value: stats.mes },
          { label: "Com erro", value: stats.erros },
        ].map((k) => (
          <Card key={k.label} className="px-4 py-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wide text-ink-2">{k.label}</p>
            <p className="tnum mt-1 text-2xl font-extrabold">{k.value}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por fornecedor</h2>
          <Bars data={stats.por_fornecedor} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por estado</h2>
          <Bars data={stats.por_estado} />
        </Card>
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por funcionalidade</h2>
          <Bars data={stats.por_funcionalidade} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Modelos activos (allowlist)</h2>
          <ul className="space-y-2 text-[12px]">
            {Object.entries(stats.modelos_ativos ?? {}).map(([provider, models]) => (
              <li key={provider}>
                <p className="font-bold capitalize">{provider}</p>
                <ul className="mt-1 space-y-0.5">
                  {models.map((m) => (
                    <li key={m} className="tnum text-ink-2">
                      · {m}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-border pt-2 text-[11px] leading-relaxed text-ink-2">
            Limites globais: {stats.limites?.diario ?? "—"} pedidos/dia · {stats.limites?.mensal ?? "—"} por mês ·{" "}
            {stats.limites?.ativo ? "IA activa" : "IA desactivada"}. Só o service role altera estes valores: não há política de
            escrita para utilizadores comuns.
          </p>
        </Card>

        <Card className="p-5">
          <h2 className="mb-3 text-[15px] font-extrabold">Por modelo</h2>
          <Bars data={stats.por_modelo} />
        </Card>
      </div>

      <Card className="p-5">
        <h2 className="mb-3 text-[15px] font-extrabold">Utilização por utilizador</h2>
        {stats.por_utilizador?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-[12px]">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-ink-2">
                  <th className="pb-2">Utilizador</th>
                  <th className="pb-2">Pedidos</th>
                  <th className="pb-2">Com sucesso</th>
                  <th className="pb-2">Último pedido</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {stats.por_utilizador.map((u) => (
                  <tr key={u.user_id}>
                    <td className="py-2 font-semibold">{u.nome}</td>
                    <td className="tnum py-2">{u.total}</td>
                    <td className="tnum py-2">{u.ok}</td>
                    <td className="tnum py-2 text-ink-2">{formatDateTime(u.ultimo)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[13px] text-ink-2">Ainda não há pedidos registados.</p>
        )}
      </Card>

      <Card className="p-5">
        <h2 className="text-[15px] font-extrabold">Como ligar os fornecedores</h2>
        <ol className="mt-2 space-y-1 text-[13px] leading-relaxed text-ink-2">
          <li>
            1. Criar chave gratuita em OpenRouter, Google AI Studio (Gemini) ou Groq.
          </li>
          <li>
            2. Guardar como secret no projeto Supabase: <code>OPENROUTER_API_KEY</code>, <code>GEMINI_API_KEY</code> ou{" "}
            <code>GROQ_API_KEY</code>.
          </li>
          <li>3. O gateway valida a sessão, aplica a allowlist de modelos gratuitos, tenta em fallback e registra tudo aqui.</li>
          <li>4. As chaves nunca chegam ao browser: a função corre no servidor com o service role.</li>
        </ol>
      </Card>
    </div>
  );
}
