import { createClient } from "@/lib/supabase/server";
import { CompetitorsClient, type Competitor } from "./CompetitorsClient";
import { SocialImport, type Snapshot } from "./SocialImport";

export const instant = false;

export default async function ConcorrentesPage() {
  const supabase = await createClient();
  const [{ data: competitors }, { data: posts }, { data: brands }, { data: snapshots }] = await Promise.all([
    supabase.from("competitors").select("*").order("created_at", { ascending: false }),
    supabase.from("posts").select("format, status, hashtags, scheduled_at"),
    supabase.from("brands").select("name").order("name"),
    supabase
      .from("competitor_snapshots")
      .select("id, competitor_id, platform, url, handle, display_name, bio, followers, posts_count, metodo, bloqueado, posts, fetched_at")
      .order("fetched_at", { ascending: false })
      .limit(40),
  ]);

  const rows = posts ?? [];
  const por_formato = rows.reduce<Record<string, number>>((acc, p) => {
    acc[p.format] = (acc[p.format] ?? 0) + 1;
    return acc;
  }, {});
  const hashtags = Array.from(
    new Set(
      rows
        .flatMap((p) => (p.hashtags ?? "").split(/[\s,]+/))
        .map((t) => t.trim())
        .filter((t) => t.startsWith("#"))
    )
  ).slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Análise de concorrência</h1>
        <p className="mt-1 max-w-3xl text-sm text-ink-2">
          Importa o que é público das contas dos concorrentes (Instagram/Facebook), regista o que observas e compara
          estratégias: formatos, forças, fraquezas e o que falta no teu conteúdo.
        </p>
      </div>
      <SocialImport
        competitors={(competitors ?? []).map((c) => ({ id: c.id, name: c.name, handle: c.handle, reference_url: c.reference_url }))}
        snapshots={(snapshots ?? []) as Snapshot[]}
      />
      <CompetitorsClient
        competitors={(competitors ?? []) as Competitor[]}
        own={{
          total: rows.length,
          por_formato,
          publicadas: rows.filter((p) => p.status === "publicada").length,
          agendadas: rows.filter((p) => Boolean(p.scheduled_at)).length,
          hashtags,
        }}
        brandNames={(brands ?? []).map((b) => b.name)}
        snapshots={((snapshots ?? []) as Snapshot[]).map((s) => ({
          competitor_id: s.competitor_id,
          handle: s.handle,
          followers: s.followers,
          posts: (s.posts ?? []).map((p) => ({ texto: p.texto ?? "", gostos: p.gostos ?? 0 })),
          metodo: s.metodo,
          fetched_at: s.fetched_at,
        }))}
      />
    </div>
  );
}
