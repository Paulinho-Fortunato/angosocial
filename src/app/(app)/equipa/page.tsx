import { createClient } from "@/lib/supabase/server";
import type { CanvasDoc } from "@/lib/types";
import { TeamClient } from "./TeamClient";

export default async function EquipaPage() {
  const supabase = await createClient();
  const [{ data: members }, { data: invitations }, { data: reviews }, { data: decided }, { data: projects }] = await Promise.all([
    supabase
      .from("team_members")
      .select("id, project_id, user_id, role, created_at, projects(name)")
      .order("created_at"),
    supabase.from("team_invitations").select("id, email, project_id, role, created_at, expires_at, projects(name)")
      .eq("status", "pending").order("created_at", { ascending: false }),
    supabase
      .from("posts")
      .select("id, title, status, updated_at, canvas, projects(name), brands(name)")
      .eq("status", "em_revisao")
      .order("updated_at", { ascending: false }),
    supabase
      .from("posts")
      .select("id, title, status, updated_at, review_comment")
      .in("status", ["aprovada", "rejeitada"])
      .order("updated_at", { ascending: false })
      .limit(5),
    supabase.from("projects").select("id, name").order("name"),
  ]);

  const items = (members ?? []).map((m) => {
    const pr = Array.isArray(m.projects) ? (m.projects[0] ?? null) : m.projects;
    return { ...m, project_name: pr?.name ?? null };
  });
  const pendingInvitations = (invitations ?? []).map((invite) => {
    const pr = Array.isArray(invite.projects) ? (invite.projects[0] ?? null) : invite.projects;
    return { ...invite, project_name: pr?.name ?? null };
  });

  const reviewItems = (reviews ?? []).map((r) => {
    const pr = Array.isArray(r.projects) ? (r.projects[0] ?? null) : r.projects;
    const br = Array.isArray(r.brands) ? (r.brands[0] ?? null) : r.brands;
    return {
      id: r.id,
      title: r.title,
      status: r.status,
      updated_at: r.updated_at,
      canvas: r.canvas as CanvasDoc,
      projects: pr,
      brands: br,
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Equipa</h1>
          <p className="text-sm text-muted-foreground">Colaboradores por projeto e fila de aprovação.</p>
        </div>
      </div>

      <TeamClient
        members={items}
        invitations={pendingInvitations}
        projects={(projects ?? []) as { id: string; name: string }[]}
        reviews={reviewItems}
        decided={(decided ?? []) as never}
      />
    </div>
  );
}

// rota dinâmica (cookies/sessão) — bloqueia o prerender de propósito
export const instant = false;
