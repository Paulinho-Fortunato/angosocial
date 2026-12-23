import { NextResponse } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

const ROLES = new Set(["editor", "reviewer", "admin", "viewer"]);

export async function POST(request: Request) {
  const session = await createSessionClient();
  const { data: { user } } = await session.auth.getUser();
  if (!user) return NextResponse.json({ error: "Inicia sessão para convidar." }, { status: 401 });

  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Pedido inválido." }, { status: 400 }); }
  const input = body as { email?: unknown; role?: unknown; project_id?: unknown };
  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  const role = typeof input.role === "string" ? input.role : "editor";
  const projectId = typeof input.project_id === "string" && input.project_id ? input.project_id : null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !ROLES.has(role) || !projectId) {
    return NextResponse.json({ error: "Email, papel e projeto válido são obrigatórios." }, { status: 400 });
  }
  if (email === user.email?.toLowerCase()) return NextResponse.json({ error: "Não podes convidar a tua própria conta." }, { status: 400 });

  const { data: canInvite, error: permissionError } = await session.rpc("is_project_admin", {
    p_project_id: projectId, p_user_id: user.id,
  });
  if (permissionError || !canInvite) {
    return NextResponse.json({ error: "Só o proprietário ou administrador do projeto pode convidar." }, { status: 403 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secret) return NextResponse.json({ error: "Convites não estão configurados no servidor." }, { status: 503 });
  const admin = createSupabaseClient(url, secret, { auth: { autoRefreshToken: false, persistSession: false } });
  const now = new Date().toISOString();
  await admin.from("team_invitations").update({ status: "revoked" })
    .eq("email", email).eq("project_id", projectId).eq("status", "pending").lte("expires_at", now);
  const { data: existing } = await admin.from("team_invitations").select("id")
    .eq("email", email).eq("project_id", projectId).eq("status", "pending").gt("expires_at", now).maybeSingle();
  if (existing) return NextResponse.json({ error: "Já existe um convite pendente para esse email neste projeto." }, { status: 409 });

  const { data: invite, error: insertError } = await admin.from("team_invitations").insert({
    email, project_id: projectId, role, invited_by: user.id,
  }).select("id").single();
  if (insertError || !invite) {
    console.error("team invite record failed", insertError?.code);
    return NextResponse.json({ error: "Não foi possível registar o convite." }, { status: 500 });
  }

  const origin = new URL(request.url).origin;
  const { data: generated, error: linkError } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: {
      redirectTo: `${origin}/auth/callback?next=%2Fconteudos`,
      data: { team_invitation_id: invite.id },
    },
  });
  if (linkError || !generated?.properties?.action_link) {
    await admin.from("team_invitations").delete().eq("id", invite.id);
    const alreadyRegistered = linkError?.code === "email_exists" || linkError?.status === 422;
    return NextResponse.json({
      error: alreadyRegistered
        ? "Este email já tem uma conta. Para já, o link de activação só cria contas novas."
        : "Não foi possível gerar o link. Confirma o email e tenta novamente.",
    }, { status: alreadyRegistered ? 409 : 502 });
  }
  // Action link is a bearer secret: return it only to the authorized inviter, never log it.
  return NextResponse.json({ ok: true, action_link: generated.properties.action_link }, { status: 201 });
}
