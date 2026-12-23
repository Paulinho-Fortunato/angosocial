import { createClient } from "@/lib/supabase/server";
import { formatBytes } from "@/lib/utils";
import { FilesClient } from "./FilesClient";

export default async function FicheirosPage() {
  const supabase = await createClient();
  const [{ data: files }, { data: projects }] = await Promise.all([
    supabase
      .from("files")
      .select("id, name, mime, size, kind, folder, project_id, storage_path, created_at, projects(name)")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase.from("projects").select("id, name").order("name"),
  ]);

  const items = (files ?? []).map((f) => {
    const pr = Array.isArray(f.projects) ? (f.projects[0] ?? null) : f.projects;
    return { ...f, project_name: pr?.name ?? null };
  });

  const totalSize = items.reduce((n, f) => n + (f.size ?? 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Ficheiros</h1>
          <p className="text-sm text-muted-foreground">
            {items.length} ficheiros · {formatBytes(totalSize)} usados — imagens, logos, vídeos e exportações.
          </p>
        </div>
      </div>

      <FilesClient files={items} projects={(projects ?? []) as { id: string; name: string }[]} />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
