import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { requireAdmin, isUuid } from "@/lib/admin-server";
import { TEMPLATES_TAG } from "@/lib/templates-catalog";

/**
 * Gestão de templates oficiais pelo super-admin (papel `admin` verificado
 * no servidor; escritas com service-role porque os templates do catálogo
 * têm owner_id nulo e o RLS normal não os deixa editar).
 * acções: create-from-post, update-meta, update-design, replace-from-post,
 * duplicate, set-active, set-premium, delete.
 */

function cleanTags(v: unknown): string[] {
  return Array.isArray(v)
    ? v
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.trim().slice(0, 40))
        .filter(Boolean)
        .slice(0, 12)
    : [];
}

/** Desenho (canvas/páginas/dimensões) extraído de uma publicação. */
function designFromPost(post: {
  format?: unknown;
  width?: unknown;
  height?: unknown;
  canvas?: unknown;
  pages?: unknown;
}) {
  const canvas = (post.canvas ?? {}) as Record<string, unknown>;
  const pages = Array.isArray(post.pages) && post.pages.length ? post.pages : undefined;
  return {
    data: { ...canvas, version: 1, ...(pages ? { pages } : {}) },
    format: typeof post.format === "string" && post.format ? post.format : "custom",
    width: typeof post.width === "number" && post.width > 0 ? post.width : 1080,
    height: typeof post.height === "number" && post.height > 0 ? post.height : 1080,
  };
}

function isCanvasDoc(v: unknown): v is Record<string, unknown> {
  return (
    typeof v === "object" &&
    v !== null &&
    Array.isArray((v as { elements?: unknown }).elements)
  );
}

async function handlePost(request: Request) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  const { admin } = ctx;

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    id?: unknown;
    postId?: unknown;
    name?: unknown;
    description?: unknown;
    category?: unknown;
    tags?: unknown;
    premium?: unknown;
    active?: unknown;
    data?: unknown;
    format?: unknown;
    width?: unknown;
    height?: unknown;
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

    const { data: post, error: postErr } = await admin
      .from("posts")
      .select("id, title, format, width, height, canvas, pages")
      .eq("id", body.postId)
      .single();
    if (postErr || !post) {
      return NextResponse.json({ error: "Publicação não encontrada." }, { status: 404 });
    }

    const { error: insErr } = await admin.from("templates").insert({
      owner_id: null,
      name,
      description: typeof body.description === "string" ? body.description.trim().slice(0, 500) : "",
      category,
      tags: cleanTags(body.tags),
      ...designFromPost(post),
      preview_url: null,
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
    if (typeof body.description === "string") patch.description = body.description.trim().slice(0, 500);
    if (Array.isArray(body.tags)) patch.tags = cleanTags(body.tags);
    if (!Object.keys(patch).length) {
      return NextResponse.json({ error: "Nada para actualizar." }, { status: 400 });
    }
    const { error } = await admin.from("templates").update(patch).eq("id", body.id);
    if (error) return NextResponse.json({ error: "Não foi possível actualizar." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  // edição directa do desenho (editor completo do template, no painel)
  if (action === "update-design") {
    if (!isUuid(body?.id)) return NextResponse.json({ error: "Template inválido." }, { status: 400 });
    const data = body?.data;
    if (!isCanvasDoc(data)) {
      return NextResponse.json({ error: "Desenho inválido." }, { status: 400 });
    }
    const pages = (data as { pages?: unknown }).pages;
    if (pages !== undefined && (!Array.isArray(pages) || !pages.every(isCanvasDoc))) {
      return NextResponse.json({ error: "Páginas inválidas." }, { status: 400 });
    }
    let size = 0;
    try {
      size = JSON.stringify(data).length;
    } catch {
      return NextResponse.json({ error: "Desenho inválido." }, { status: 400 });
    }
    if (size > 2_000_000) {
      return NextResponse.json({ error: "Desenho demasiado grande para guardar." }, { status: 400 });
    }
    const patch: Record<string, unknown> = { data };
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 120);
    if (typeof body.format === "string" && body.format.trim()) patch.format = body.format.trim().slice(0, 40);
    if (typeof body.width === "number" && body.width > 0 && body.width <= 10000) patch.width = Math.round(body.width);
    if (typeof body.height === "number" && body.height > 0 && body.height <= 10000) patch.height = Math.round(body.height);
    const { data: updated, error } = await admin
      .from("templates")
      .update(patch)
      .eq("id", body.id)
      .select("id")
      .maybeSingle();
    if (error) return NextResponse.json({ error: "Não foi possível guardar o desenho." }, { status: 500 });
    if (!updated) return NextResponse.json({ error: "Template não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  // substituir o desenho de um template existente pelo de uma publicação
  if (action === "replace-from-post") {
    if (!isUuid(body?.id) || !isUuid(body?.postId)) {
      return NextResponse.json({ error: "Template ou publicação inválidos." }, { status: 400 });
    }
    const { data: post, error: postErr } = await admin
      .from("posts")
      .select("id, title, format, width, height, canvas, pages")
      .eq("id", body.postId)
      .single();
    if (postErr || !post) {
      return NextResponse.json({ error: "Publicação não encontrada." }, { status: 404 });
    }
    const patch: Record<string, unknown> = { ...designFromPost(post) };
    if (typeof body.name === "string" && body.name.trim()) patch.name = body.name.trim().slice(0, 120);
    const { data: updated, error } = await admin
      .from("templates")
      .update(patch)
      .eq("id", body.id)
      .select("id")
      .maybeSingle();
    if (error) return NextResponse.json({ error: "Não foi possível substituir o desenho." }, { status: 500 });
    if (!updated) return NextResponse.json({ error: "Template não encontrado." }, { status: 404 });
    return NextResponse.json({ ok: true });
  }

  // cópia de segurança/nova versão: nasce inactiva e oficial (owner nulo)
  if (action === "duplicate") {
    if (!isUuid(body?.id)) return NextResponse.json({ error: "Template inválido." }, { status: 400 });
    const { data: src, error: srcErr } = await admin
      .from("templates")
      .select("*")
      .eq("id", body.id)
      .single();
    if (srcErr || !src) {
      return NextResponse.json({ error: "Template não encontrado." }, { status: 404 });
    }
    const rest = { ...(src as Record<string, unknown>) };
    delete rest.id;
    delete rest.created_at;
    const { error: insErr } = await admin.from("templates").insert({
      ...rest,
      owner_id: null,
      name: `${String(rest.name ?? "Template").slice(0, 104)} (cópia)`,
      active: false,
    });
    if (insErr) {
      return NextResponse.json({ error: "Não foi possível duplicar o template." }, { status: 500 });
    }
    return NextResponse.json({ ok: true }, { status: 201 });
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

export async function POST(request: Request) {
  const res = await handlePost(request);
  // mutação bem-sucedida → a galeria pública volta a buscar o catálogo
  // (cache de servidor em getCatalogTemplates, tag TEMPLATES_TAG)
  if (res.status < 300) revalidateTag(TEMPLATES_TAG, "max");
  return res;
}
