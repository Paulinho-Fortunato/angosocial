import { NextResponse } from "next/server";
import { requireAdmin, isUuid } from "@/lib/admin-server";

/**
 * Capa de um template do catálogo para o painel admin: devolve só a
 * primeira página do desenho (a lista não carrega os documentos
 * completos de todos os templates). Só papel `admin`, via service-role.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  const { admin } = ctx;

  const { id } = await params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Template inválido." }, { status: 400 });
  }

  const { data, error } = await admin
    .from("templates")
    .select("id, name, width, height, preview_url, data")
    .eq("id", id)
    .maybeSingle();
  if (error || !data) {
    return NextResponse.json({ error: "Template não encontrado." }, { status: 404 });
  }

  const full = (data.data ?? {}) as { bg?: string; elements?: unknown[]; pages?: { bg?: string; elements?: unknown[] }[] };
  const first = full.pages?.length ? full.pages[0] : full;
  const doc = {
    bg: first?.bg ?? "#ffffff",
    elements: Array.isArray(first?.elements) ? first.elements : [],
  };

  return NextResponse.json({
    id: data.id,
    name: data.name,
    width: data.width ?? 1080,
    height: data.height ?? 1080,
    preview_url: data.preview_url ?? null,
    doc,
  });
}
