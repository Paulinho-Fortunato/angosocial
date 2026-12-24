import { notFound } from "next/navigation";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui";
import { Editor } from "@/components/editor/Editor";
import type { CanvasDoc, Post, Template } from "@/lib/types";

export const instant = false;

/**
 * Editor directo de um template do catálogo (o que é apresentado aos
 * utilizadores em /templates). Só papel `admin`: a leitura usa
 * service-role (templates inactivos também têm de ser editáveis) e o
 * guardar passa por /api/admin/templates (update-design), que volta a
 * verificar o papel no servidor.
 */
export default async function AdminTemplateEditorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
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
        <h1 className="text-3xl font-extrabold tracking-tight">Editar template</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Área reservada a administradores.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            Só contas com o papel <code>admin</code> podem editar os templates apresentados
            aos utilizadores.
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
        <h1 className="text-3xl font-extrabold tracking-tight">Editar template</h1>
        <Card className="p-5">
          <p className="text-sm font-bold">Painel não configurado neste ambiente.</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
            Falta a variável <code>SUPABASE_SECRET_KEY</code> no servidor.
          </p>
        </Card>
      </div>
    );
  }

  const admin = createAdminClient(url, secret, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data } = await admin.from("templates").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();

  const t = data as Template;
  const pages: CanvasDoc[] = t.data?.pages?.length
    ? t.data.pages
    : t.data && Array.isArray(t.data.elements)
      ? [t.data]
      : [{ bg: "#FFFFFF", elements: [] }];
  const first = pages[0] ?? { bg: "#FFFFFF", elements: [] };

  const post: Post = {
    id: t.id,
    owner_id: t.owner_id ?? user?.id ?? "",
    project_id: null,
    brand_id: null,
    title: t.name,
    format: t.format ?? "custom",
    width: t.width ?? 1080,
    height: t.height ?? 1080,
    canvas: first,
    pages,
    caption: null,
    hashtags: null,
    alt_text: null,
    first_comment: null,
    link: null,
    status: "rascunho",
    scheduled_at: null,
    thumb_url: null,
    created_at: t.created_at ?? "",
    updated_at: t.created_at ?? "",
  };

  return <Editor post={post} templateId={t.id} />;
}
