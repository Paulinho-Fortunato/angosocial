import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { userCode } from "@/lib/utils";
import {
  AdminClient,
  type AdminRecentPost,
  type AdminStats,
  type AdminTemplateRow,
  type AdminUserRow,
} from "./AdminClient";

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

  // contagem de linhas por dono, paginada (para o detalhe de cada utilizador)
  async function countByOwner(table: "posts" | "brands" | "projects"): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    const PAGE = 1000;
    for (let from = 0; from < PAGE * 10; from += PAGE) {
      const { data, error } = await admin
        .from(table)
        .select("owner_id")
        .order("owner_id", { ascending: true })
        .order("id", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error || !data?.length) break;
      for (const row of data as { owner_id: string | null }[]) {
        if (row.owner_id) counts.set(row.owner_id, (counts.get(row.owner_id) ?? 0) + 1);
      }
      if (data.length < PAGE) break;
    }
    return counts;
  }

  // utilizadores Auth: paginar até 1000 contas (1 página de 200 cortava emails)
  const authUsers: {
    id: string;
    email: string | null;
    last_sign_in_at: string | null;
    email_confirmed_at: string | null;
  }[] = [];
  let authTotal: number | null = null;
  for (let page = 1; page <= 5; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data?.users?.length) break;
    if (authTotal === null) {
      authTotal = (data as { total?: number }).total ?? null;
    }
    for (const u of data.users) {
      authUsers.push({
        id: u.id,
        email: u.email ?? null,
        last_sign_in_at: u.last_sign_in_at ?? null,
        email_confirmed_at: u.email_confirmed_at ?? null,
      });
    }
    if (data.users.length < 200) break;
  }

  const [profilesRes, postsCountRes, templatesRes, brandsCountRes, projectsCountRes, invitesRes, postsRes, postCounts, brandCounts, projectCounts] =
    await Promise.all([
      // "*" tolera ambientes sem as colunas de sector/objectivo
      admin.from("profiles").select("*").order("created_at", { ascending: false }).limit(500),
      admin.from("posts").select("id", { count: "exact", head: true }),
      admin
        .from("templates")
        .select("id, name, description, category, tags, format, width, height, owner_id, active, premium, created_at")
        .order("created_at", { ascending: false })
        .limit(300),
      admin.from("brands").select("id", { count: "exact", head: true }),
      admin.from("projects").select("id", { count: "exact", head: true }),
      admin.from("team_invitations").select("id", { count: "exact", head: true }).eq("status", "pending"),
      admin
        .from("posts")
        .select("id, title, owner_id, updated_at")
        .order("updated_at", { ascending: false })
        .limit(30),
      countByOwner("posts"),
      countByOwner("brands"),
      countByOwner("projects"),
    ]);

  const authById = new Map(authUsers.map((u) => [u.id, u]));

  const users: AdminUserRow[] = (profilesRes.data ?? []).map((p) => {
    const row = p as Record<string, unknown>;
    const id = String(row.id);
    const auth = authById.get(id);
    return {
      id,
      name: (row.full_name as string | null) ?? null,
      email: auth?.email ?? null,
      emailConfirmed: Boolean(auth?.email_confirmed_at),
      lastSignInAt: auth?.last_sign_in_at ?? null,
      plan: (row.plan as string) ?? "free",
      role: (row.role as string) ?? "user",
      sector: (row.business_sector as string | null) ?? null,
      objective: (row.objective as string | null) ?? null,
      socialNetworks: Array.isArray(row.social_networks)
        ? (row.social_networks as string[])
        : [],
      onboardingDone: row.onboarding_done === true,
      postsCount: postCounts.get(id) ?? 0,
      brandsCount: brandCounts.get(id) ?? 0,
      projectsCount: projectCounts.get(id) ?? 0,
      created_at: (row.created_at as string) ?? "",
    };
  });

  const templates: AdminTemplateRow[] = (templatesRes.data ?? []).map((t) => ({
    id: t.id as string,
    name: (t.name as string) ?? "",
    description: (t.description as string | null) ?? "",
    category: (t.category as string) ?? "",
    tags: Array.isArray(t.tags) ? (t.tags as string[]) : [],
    format: (t.format as string) ?? "",
    width: (t.width as number) ?? 0,
    height: (t.height as number) ?? 0,
    owner_id: (t.owner_id as string | null) ?? null,
    active: t.active !== false,
    premium: t.premium === true,
    created_at: (t.created_at as string) ?? "",
  }));

  const recentPosts: AdminRecentPost[] = (postsRes.data ?? []).map((p) => {
    const ownerId = (p.owner_id as string | null) ?? null;
    return {
      id: p.id as string,
      title: (p.title as string | null) ?? "Sem título",
      updated_at: (p.updated_at as string) ?? "",
      ownerLabel: ownerId
        ? (authById.get(ownerId)?.email ?? userCode(ownerId))
        : "—",
    };
  });

  // eslint-disable-next-line react-hooks/purity -- página de servidor: hora do pedido
  const now = Date.now();
  const DAY = 86_400_000;
  const stats: AdminStats = {
    usersTotal: authTotal ?? Math.max(authUsers.length, users.length),
    usersWithProfile: users.length,
    proUsers: users.filter((u) => u.plan !== "free").length,
    admins: users.filter((u) => u.role === "admin").length,
    newUsers7d: users.filter((u) => u.created_at && now - new Date(u.created_at).getTime() < 7 * DAY).length,
    newUsers30d: users.filter((u) => u.created_at && now - new Date(u.created_at).getTime() < 30 * DAY).length,
    onboardingPending: users.filter((u) => !u.onboardingDone).length,
    posts: postsCountRes.count ?? 0,
    templatesActive: templates.filter((t) => t.active).length,
    templatesInactive: templates.filter((t) => !t.active).length,
    templatesPremium: templates.filter((t) => t.premium).length,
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
        recentPosts={recentPosts}
        postsForCreate={(postsRes.data ?? []).map((p) => ({
          id: p.id as string,
          title: (p.title as string | null) ?? "Sem título",
        }))}
      />
    </div>
  );
}
