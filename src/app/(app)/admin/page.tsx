import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { AdminClient, type AdminStats, type AdminTemplateRow, type AdminUserRow } from "./AdminClient";

export const instant = false;

export default async function AdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user?.id ?? "")
    .maybeSingle();

  if (profile?.role !== "admin") {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Painel do site</h1>
          <p className="text-sm text-muted-foreground">Controlo total: utilizadores, planos, templates e números do AngoSocial.</p>
        </div>
        <Card className="p-5">
          <p className="text-sm font-bold">Área reservada a administradores.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            Só contas com o papel <code>admin</code> em <code>profiles</code> entram aqui — a
            verificação é feita no servidor e também nas rotas de acção. Se devias ter acesso
            e não tens, pede a outro administrador para te promover na tabela de utilizadores.
          </p>
        </Card>
      </div>
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Painel do site</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Painel não configurado neste ambiente.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            Falta a variável <code>SUPABASE_SECRET_KEY</code> no servidor. Nos outros
            ambientes (staging) continua a funcionar pelo mesmo código.
          </p>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const [profilesRes, postsCountRes, templatesRes, brandsCountRes, projectsCountRes, invitesRes, postsRes, authRes] =
    await Promise.all([
      admin
        .from("profiles")
        .select("id, full_name, plan, role, business_sector, created_at")
        .order("created_at", { ascending: false })
        .limit(500),
      admin.from("posts").select("id", { count: "exact", head: true }),
      admin
        .from("templates")
        .select("id, name, category, active, premium, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
      admin.from("brands").select("id", { count: "exact", head: true }),
      admin.from("projects").select("id", { count: "exact", head: true }),
      admin.from("team_invitations").select("id", { count: "exact", head: true }).eq("status", "pending"),
      admin.from("posts").select("id, title").order("updated_at", { ascending: false }).limit(80),
      admin.auth.admin.listUsers({ page: 1, perPage: 200 }),
    ]);

  const emails = new Map<string, string | null>();
  for (const u of authRes.data?.users ?? []) emails.set(u.id, u.email ?? null);

  const users: AdminUserRow[] = (profilesRes.data ?? []).map((p) => ({
    id: p.id as string,
    name: (p.full_name as string | null) ?? null,
    email: emails.get(p.id as string) ?? null,
    plan: (p.plan as string) ?? "free",
    role: (p.role as string) ?? "user",
    sector: (p.business_sector as string | null) ?? null,
    created_at: (p.created_at as string) ?? "",
  }));

  const templates: AdminTemplateRow[] = (templatesRes.data ?? []).map((t) => ({
    id: t.id as string,
    name: (t.name as string) ?? "",
    category: (t.category as string) ?? "",
    active: t.active !== false,
    premium: t.premium === true,
    created_at: (t.created_at as string) ?? "",
  }));

  const stats: AdminStats = {
    usersTotal: (authRes.data as { total?: number } | null)?.total ?? users.length,
    usersWithProfile: users.length,
    proUsers: users.filter((u) => u.plan !== "free").length,
    admins: users.filter((u) => u.role === "admin").length,
    posts: postsCountRes.count ?? 0,
    templatesActive: templates.filter((t) => t.active).length,
    templatesTotal: templates.length,
    brands: brandsCountRes.count ?? 0,
    projects: projectsCountRes.count ?? 0,
    pendingInvites: invitesRes.count ?? 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Painel do site</h1>
        <p className="text-sm text-muted-foreground">
          Controlo total: utilizadores, planos, templates e números do AngoSocial.
        </p>
      </div>
      <AdminClient
        meId={user?.id ?? ""}
        stats={stats}
        users={users}
        templates={templates}
        postsForCreate={(postsRes.data ?? []).map((p) => ({
          id: p.id as string,
          title: (p.title as string | null) ?? "Sem título",
        }))}
      />
    </div>
  );
}
