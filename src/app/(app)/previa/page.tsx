import { createClient } from "@/lib/supabase/server";
import { PreviaClient } from "./PreviaClient";

export default async function PreviaPage() {
  const supabase = await createClient();
  const [{ data: brands }, { data: posts }] = await Promise.all([
    supabase.from("brands").select("id, name, tagline, primary_color, social").order("name"),
    supabase
      .from("posts")
      .select("id, title, status, canvas, pages, format, caption, hashtags, alt_text, scheduled_at, brand_id, brands(name, primary_color, social)")
      .in("status", ["publicada", "aprovada", "agendada"])
      .order("updated_at", { ascending: false })
      .limit(24),
  ]);

  const postRows = (posts ?? []).map((p) => {
    const br = Array.isArray(p.brands) ? (p.brands[0] ?? null) : p.brands;
    return { ...p, brands: br, canvas: p.canvas as never };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Prévia</h1>
        <p className="text-sm text-muted-foreground">Vê o feed como os teus seguidores o vão ver — antes de publicar.</p>
      </div>

      <PreviaClient
        brands={(brands ?? []) as never}
        posts={postRows as never}
      />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
