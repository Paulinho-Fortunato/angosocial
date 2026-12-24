/**
 * Ecrã de carregamento da área autenticada: aparece enquanto o servidor
 * resolve a sessão/dados ou a página carrega — em vez de um ecrã em branco,
 * sobretudo em ligações lentas ou logo após o regresso do login Google.
 */
export default function AppLoading() {
  return (
    <div className="flex min-h-[50dvh] flex-col items-center justify-center gap-3 px-5 py-16 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="AngoSocial" className="h-10 w-10 animate-pulse" />
      <p className="text-sm font-semibold text-ink-2">A carregar a tua conta…</p>
    </div>
  );
}
