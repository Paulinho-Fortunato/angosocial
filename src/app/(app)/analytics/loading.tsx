/**
 * Esqueleto de Analytics enquanto o servidor agrega os posts: aparece
 * de imediato ao clicar (e vem com o prefetch do link), em vez de a
 * navegação ficar à espera da resposta sem feedback.
 */
export default function AnalyticsLoading() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="space-y-2">
        <div className="h-9 w-44 rounded-lg bg-surface-2 animate-pulse" />
        <div className="h-4 w-full max-w-xl rounded bg-surface-2 animate-pulse" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card px-4 py-3.5">
            <div className="h-3 w-2/3 rounded bg-surface-2 animate-pulse" />
            <div className="mt-2 h-7 w-12 rounded bg-surface-2 animate-pulse" />
            <div className="mt-1.5 h-3 w-1/2 rounded bg-surface-2 animate-pulse" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="card p-5">
          <div className="h-40 rounded bg-surface-2 animate-pulse" />
        </div>
        <div className="card p-5">
          <div className="h-40 rounded bg-surface-2 animate-pulse" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="card p-5">
            <div className="h-28 rounded bg-surface-2 animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
