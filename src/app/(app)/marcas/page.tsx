import { createClient } from "@/lib/supabase/server";
import { BrandClient } from "./BrandClient";

export default async function MarcasPage() {
  const supabase = await createClient();
  const { data: brands } = await supabase.from("brands").select("*").order("name");
  const { data: postStats } = await supabase.from("posts").select("brand_id, status");

  const stats = new Map<string, { total: number; publicadas: number; rascunhos: number }>();
  for (const p of postStats ?? []) {
    if (!p.brand_id) continue;
    const s = stats.get(p.brand_id) ?? { total: 0, publicadas: 0, rascunhos: 0 };
    s.total++;
    if (p.status === "publicada") s.publicadas++;
    if (p.status === "rascunho") s.rascunhos++;
    stats.set(p.brand_id, s);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Marcas</h1>
          <p className="text-sm text-muted-foreground">Identidades guardadas — cores, contactos e kits usados nos templates.</p>
        </div>
      </div>

      <BrandClient
        brands={(brands ?? []) as never}
        stats={Object.fromEntries(stats)}
      />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
