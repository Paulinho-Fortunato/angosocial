import { NextResponse } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: "Convite inválido." }, { status: 400 });
  }
  const session = await createSessionClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sessão." }, { status: 401 });
  const input = await request.json().catch(() => null) as { action?: unknown } | null;
  if (input?.action !== "cancel") return NextResponse.json({ error: "Ação inválida." }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return NextResponse.json({ error: "Gestão de convites não está configurada." }, { status: 503 });
  const admin = createSupabaseClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: invitation } = await admin.from("team_invitations").select("id, project_id, status").eq("id", id).maybeSingle();
  if (!invitation) return NextResponse.json({ error: "Convite não encontrado." }, { status: 404 });
  const { data: allowed, error } = await session.rpc("is_project_admin", {
    p_project_id: invitation.project_id, p_user_id: user.id,
  });
  if (error || !allowed) return NextResponse.json({ error: "Sem permissão para gerir este convite." }, { status: 403 });
  if (invitation.status !== "pending") return NextResponse.json({ error: "Só é possível cancelar convites pendentes." }, { status: 409 });

  const { error: updateError } = await admin.from("team_invitations").update({ status: "revoked" })
    .eq("id", id).eq("status", "pending");
  if (updateError) return NextResponse.json({ error: "Não foi possível cancelar o convite." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
