import { createClient } from "@/lib/supabase/server";
import { ProjectClient } from "./ProjectClient";

export default async function ProjetosPage() {
  const supabase = await createClient();
  const [{ data: projects }, { data: posts }] = await Promise.all([
    supabase.from("projects").select("*, brands(name, primary_color)").order("name"),
    supabase.from("posts").select("id, project_id, status, scheduled_at"),
  ]);

  const projectRows = (projects ?? []).map((p) => ({
    ...p,
    brands: Array.isArray(p.brands) ? (p.brands[0] ?? null) : p.brands,
  }));

  const byProject = new Map<string, NonNullable<typeof posts>>();
  for (const p of posts ?? []) {
    if (!p.project_id) continue;
    if (!byProject.has(p.project_id)) byProject.set(p.project_id, []);
    byProject.get(p.project_id)!.push(p);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Projetos</h1>
          <p className="text-sm text-muted-foreground">Campanhas e coleções — agrupa publicações por objetivo.</p>
        </div>
      </div>

      <ProjectClient
        projects={projectRows as never}
        postCounts={Object.fromEntries(
          [...byProject.entries()].map(([id, list]) => [
            id,
            {
              total: list.length,
              byStatus: list.reduce<Record<string, number>>((acc, p) => {
                acc[p.status] = (acc[p.status] ?? 0) + 1;
                return acc;
              }, {}),
              next: list
                .filter((p) => p.scheduled_at)
                .sort((a, b) => new Date(a.scheduled_at!).getTime() - new Date(b.scheduled_at!).getTime())[0]?.scheduled_at ?? null,
            },
          ]),
        )}
      />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
