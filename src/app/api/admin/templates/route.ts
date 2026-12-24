import { NextResponse } from "next/server";
import { requireAdmin, isUuid } from "@/lib/admin-server";

/**
 * Gestão de templates oficiais pelo super-admin (papel `admin` verificado
 * no servidor; escritas com service-role porque os templates do catálogo
 * têm owner_id nulo e o RLS normal não os deixa editar).
 * acções: create-from-post, update-meta, set-active, set-premium, delete.
 */
export async function POST(request: Request) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  const { admin } = ctx;

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    id?: unknown;
    postId?: unknown;
    name?: unknown;
    category?: unknown;
    tags?: unknown;
    premium?: unknown;
    active?: unknown;
  } | null;
  const action = body?.action;

  if (action === "create-from-post") {
    if (!isUuid(body?.postId)) {
      return NextResponse.json({ error: "Publicação inválida." }, { status: 400 });
    }
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
    const category = typeof body.category === "string" ? body.category.trim().slice(0, 60) : "";
    if (!name || !category) {
      return NextResponse.json({ error: "Nome e categoria são obrigatórios." }, { status: 400 });
    }
    const tags = Array.isArray(body.tags)
      ? body.tags.filter((t): t is string => typeof t === "string").map((t) => t.trim().slice(0, 40)).filter(Boolean).slice(0, 12)
      : [];

    const { data: post, error: postErr } = await admin
      .from("posts")
      .select("id, title, format, width, height, canvas, pages")
      .eq("id", body.postId)
      .single();
    if (postErr || !post) {
      return NextResponse.json({ error: "Publicação não encontrada." }, { status: 404 });
    }

    const canvas = (post.canvas ?? {}) as Record<string, unknown>;
    const pages = Array.isArray(post.pages) && post.pages.length ? post.pages : undefined;
    const data = { ...canvas, version: 1, ...(pages ? { pages } : {}) };

    const { error: insErr } = await admin.from("templates").insert({
      owner_id: null,
      name,
      description: "",
      category,
      tags,
      format: post.format ?? "custom",
      width: post.width ?? 1080,
      height: post.height ?? 1080,
      preview_url: null,
      data,
      premium: body.premium === true,
      active: true,
    });
    if (insErr) {
      return NextResponse.json({ error: "Não foi possível criar o template." }, { status: 500 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
  }

  if (action === "update-meta") {
    if (!isUuid(body?.id)) return NextResponse.json({ error: "Template inválido." }, { status: 400 });
    const patch: Record<string, unknown> = {};
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 120);
    if (typeof body.category === "string" && body.category.trim()) patch.category = body.category.trim().slice(0, 60);
    if (!Object.keys(patch).length) {
      return NextResponse.json({ error: "Nada para actualizar." }, { status: 400 });
    }
    const { error } = await admin.from("templates").update(patch).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível actualizar." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "set-active" || action === "set-premium") {
    if (!isUuid(body?.id)) return NextResponse.json({ error: "Template inválido." }, { status: 400 });
    if (action === "set-active" && typeof body.active !== "boolean") {
      return NextResponse.json({ error: "Valor inválido." }, { status: 400 });
    }
    if (action === "set-premium" && typeof body.premium !== "boolean") {
      return NextResponse.json({ error: "Valor inválido." }, { status: 400 });
    }
    const patch =
      action === "set-active"
        ? { active: body.active === true }
        : { premium: body.premium === true };
    const { error } = await admin.from("templates").update(patch).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível actualizar." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (action === "delete") {
    if (!isUuid(body?.id)) return NextResponse.json({ error: "Template inválido." }, { status: 400 });
    const { error } = await admin.from("templates").delete().eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível apagar." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Acção inválida." }, { status: 400 });
}
