import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import type { CanvasDoc } from "@/lib/types";
import { PostsClient } from "./PostsClient";

export default async function ContenudosPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const [{ data: posts }, { data: brands }, { data: projects }] = await Promise.all([
    supabase
      .from("posts")
      .select("id, title, format, width, height, status, canvas, pages, scheduled_at, created_at, updated_at, brand_id, project_id, caption, hashtags, alt_text, publish_error, published_at, brands(name), projects(name)")
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase.from("brands").select("id, name, primary_color").order("name"),
    supabase.from("projects").select("id, name").order("name"),
  ]);

  const items = (posts ?? []).map((p) => ({
    ...p,
    canvas: p.canvas as CanvasDoc,
    brands: Array.isArray(p.brands) ? (p.brands[0] ?? null) : p.brands,
    projects: Array.isArray(p.projects) ? (p.projects[0] ?? null) : p.projects,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Conteúdos</h1>
          <p className="text-sm text-muted-foreground">{items.length} publicações — rascunhos, revisões e agendadas.</p>
        </div>
        <Link
          href="/criar"
          className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground shadow-sm transition hover:opacity-90"
        >
          Criar publicação
        </Link>
      </div>

      <Suspense fallback={<div className="card h-40 animate-pulse" />}>
        <PostsClient
          posts={items}
          brands={(brands ?? []) as { id: string; name: string; primary_color: string }[]}
          projects={(projects ?? []) as { id: string; name: string }[]}
          userId={user?.id ?? ""}
        />
      </Suspense>
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
