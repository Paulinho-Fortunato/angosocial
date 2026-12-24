import { createClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { Template } from "./types";

/** Tag de cache do catálogo público de templates (galeria /templates).
 *  Invalidação: `revalidateTag(TEMPLATES_TAG, "max")` nas mutações do
 *  painel admin (src/app/api/admin/templates/route.ts). */
export const TEMPLATES_TAG = "templates";

const COLUMNS =
  "id,owner_id,name,description,category,tags,format,width,height,preview_url,data,premium,active,created_at";

/**
 * Catálogo público (templates activos) com cache de servidor.
 *
 * Antes a galeria buscava tudo no browser a cada visita (templates +
 * getUser + favoritos) — em telemóveis/ligações lentas demorava
 * segundos. Agora os dados vêm no RSC (com prefetch dos links de
 * navegação) e ficam em cache 5 min no servidor: o clique em
 * "Templates" encontra a resposta praticamente pronta. Cliente com
 * chave pública (sem cookies) — o RLS público só expõe activos.
 * Erro de leitura lança excepção (não é cacheado) para a página
 * mostrar o estado de erro em vez de uma lista vazia cacheada.
 */
export async function getCatalogTemplates(): Promise<Template[]> {
  "use cache";
  cacheTag(TEMPLATES_TAG);
  cacheLife({ stale: 120, revalidate: 300, expire: 1800 });

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
  const { data, error } = await supabase
    .from("templates")
    .select(COLUMNS)
    .eq("active", true)
    .order("created_at");
  if (error) throw new Error(`templates: ${error.message}`);
  return (data ?? []) as Template[];
}
