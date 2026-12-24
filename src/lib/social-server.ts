import type { SocialStatus } from "./social";

/**
 * Estado das ligações sociais (Edge Function `social-import`, acção
 * `status`) resolvido NO SERVIDOR, com o access token da sessão.
 *
 * Antes só o browser chamava a Edge Function ao montar a página — com
 * o arranque a frio da função, o ecrã mostrava durante segundos um
 * estado falso ("nenhuma conta ligada" / botão desactivado). Agora a
 * página de Ligações já traz o estado real no primeiro paint (e o
 * prefetch dos links aquece-o antes do clique). Best-effort: qualquer
 * falha (rede, timeout de 4s, função em baixo) devolve `null` e o
 * cliente volta a tentar por si — nunca bloqueia a página.
 * Nenhum token é devolvido por esta API (só metadados/números públicos).
 */
export async function getSocialStatusServer(
  accessToken: string
): Promise<SocialStatus | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/social-import`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "status" }),
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!res.ok) return null;
    return (await res.json()) as SocialStatus;
  } catch {
    return null;
  }
}
