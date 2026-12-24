/**
 * Esqueleto de Ligações enquanto o servidor resolve o estado das contas
 * (Edge Function da Meta com timeout): feedback imediato ao clicar, em
 * vez de ecrã em branco ou de estados falsos transitórios.
 */
export default function LigacoesLoading() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <div className="h-9 w-40 rounded-lg bg-surface-2 animate-pulse" />
        <div className="h-4 w-full max-w-xl rounded bg-surface-2 animate-pulse" />
      </div>
      <div className="card p-4">
        <div className="h-10 rounded bg-surface-2 animate-pulse" />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {[0, 1].map((i) => (
          <div key={i} className="card space-y-3 p-5">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-lg bg-surface-2 animate-pulse" />
              <div className="space-y-1.5">
                <div className="h-4 w-28 rounded bg-surface-2 animate-pulse" />
                <div className="h-3 w-36 rounded bg-surface-2 animate-pulse" />
              </div>
            </div>
            <div className="space-y-2 rounded-xl border border-dashed border-border p-3">
              <div className="h-3 w-32 rounded bg-surface-2 animate-pulse" />
              <div className="h-8 w-48 rounded-lg bg-surface-2 animate-pulse" />
            </div>
          </div>
        ))}
      </div>
      <div className="card p-5">
        <div className="h-24 rounded bg-surface-2 animate-pulse" />
      </div>
    </div>
  );
}
