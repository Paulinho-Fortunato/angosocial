/**
 * Esqueleto da galeria enquanto o RSC resolve no servidor: aparece de
 * imediato ao clicar em "Templates" (e é a parte que o prefetch dos
 * links de navegação já traz consigo), em vez de ecrãs em branco.
 */
export default function TemplatesLoading() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="h-8 w-40 rounded-lg bg-surface-2 animate-pulse" />
          <div className="h-4 w-52 rounded bg-surface-2 animate-pulse" />
        </div>
        <div className="h-10 w-full sm:w-72 rounded-[10px] bg-surface-2 animate-pulse" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-8 w-24 shrink-0 rounded-full bg-surface-2 animate-pulse" />
        ))}
      </div>
      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="card overflow-hidden animate-pulse">
            <div className="aspect-square bg-surface-2" />
            <div className="p-4 space-y-2">
              <div className="h-4 bg-surface-2 rounded w-2/3" />
              <div className="h-3 bg-surface-2 rounded w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
