import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { getCatalogTemplates } from "@/lib/templates-catalog";
import type { Template } from "@/lib/types";
import { TemplatesGrid } from "./TemplatesGrid";

/**
 * Galeria de templates — dados resolvidos no SERVIDOR (não no browser):
 * o catálogo vem da cache do servidor (`getCatalogTemplates`, tag
 * "templates") e favoritos/área do utilizador em paralelo, por isso o
 * clique em "Templates" encontra a página praticamente pronta
 * (incluindo o prefetch dos links de navegação). Antes eram 3 pedidos
 * a partir do browser + construção de ~35 canvases, o que em ligações
 * lentas demorava segundos com o esqueleto no ecrã.
 *
 * A sessão é lida do cookie (`getSession`, sem chamada de rede):
 * serve apenas para personalização (favoritos/ordenação) — as queries
 * seguintes vão com o JWT e é o PostgREST/RLS que valida de facto.
 */
export default async function TemplatesPage() {
  const supabase = await createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const userId = session?.user?.id ?? null;

  const [catalog, favsRes, profRes] = await Promise.all([
    getCatalogTemplates().catch(() => null),
    userId
      ? supabase.from("favorites").select("template_id").eq("user_id", userId)
      : Promise.resolve(null),
    userId
      ? supabase.from("profiles").select("business_sector").eq("id", userId).maybeSingle()
      : Promise.resolve(null),
  ]);

  let sector =
    ((profRes?.data as { business_sector?: string | null } | null)?.business_sector ??
      null) as string | null;
  if (userId && !sector) {
    const { data: brand } = await supabase
      .from("brands")
      .select("sector")
      .not("sector", "is", null)
      .limit(1)
      .maybeSingle();
    sector = (brand?.sector as string | null | undefined) ?? null;
  }

  const templates = (catalog ?? []) as Template[];
  const favIds = (
    (favsRes?.data ?? []) as { template_id: string }[]
  ).map((f) => f.template_id);

  return (
    <Suspense>
      <TemplatesGrid
        templates={templates}
        favIds={favIds}
        userId={userId}
        sector={sector}
        loadError={catalog === null}
      />
    </Suspense>
  );
}
