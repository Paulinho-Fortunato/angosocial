import { NextResponse } from "next/server";
import { requireAdmin, isUuid } from "@/lib/admin-server";

const PLANS = new Set(["free", "pro", "team"]);

/**
 * Acções do super-admin sobre utilizadores (só papel `admin`, verificado
 * no servidor com service-role):
 * - set-plan: activa/remove plano pago (profiles.plan + subscriptions)
 * - set-role: concede/remove papel admin (nunca remove o próprio)
 * - delete-user: apaga perfil + conta Auth (nunca a própria conta)
 */
export async function POST(request: Request) {
  const ctx = await requireAdmin();
  if ("error" in ctx) return NextResponse.json({ error: ctx.error }, { status: ctx.status });
  const { user, admin } = ctx;

  const body = (await request.json().catch(() => null)) as {
    action?: unknown;
    userId?: unknown;
    plan?: unknown;
    role?: unknown;
  } | null;
  const userId = body?.userId;
  if (!isUuid(userId)) {
    return NextResponse.json({ error: "Utilizador inválido." }, { status: 400 });
  }

  if (body?.action === "set-plan") {
    const plan = typeof body.plan === "string" ? body.plan : "";
    if (!PLANS.has(plan)) {
      return NextResponse.json({ error: "Plano inválido." }, { status: 400 });
    }
    const { error: pErr } = await admin.from("profiles").update({ plan }).eq("id", userId);
    if (pErr) return NextResponse.json({ error: "Não foi possível actualizar o plano." }, { status: 500 });

    // manter a subscrição em sincronia (cria se ainda não existir)
    const { data: sub } = await admin
      .from("subscriptions")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle();
    const subRow = {
      user_id: userId,
      plan,
      status: plan === "free" ? "canceled" : "active",
      updated_at: new Date().toISOString(),
    };
    const { error: sErr } = sub
      ? await admin.from("subscriptions").update(subRow).eq("user_id", userId)
      : await admin.from("subscriptions").insert(subRow);
    if (sErr) {
      return NextResponse.json(
        { error: "Plano actualizado, mas a subscrição não foi sincronizada." },
        { status: 207 },
      );
    }
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "set-role") {
    const role = typeof body.role === "string" ? body.role : "";
    if (role !== "admin" && role !== "user") {
      return NextResponse.json({ error: "Papel inválido." }, { status: 400 });
    }
    if (userId === user.id && role !== "admin") {
      return NextResponse.json(
        { error: "Não podes remover o teu próprio papel de administrador." },
        { status: 400 },
      );
    }
    const { error } = await admin.from("profiles").update({ role }).eq("id", userId);
    if (error) return NextResponse.json({ error: "Não foi possível actualizar o papel." }, { status: 500 });
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "delete-user") {
    if (userId === user.id) {
      return NextResponse.json({ error: "Não podes eliminar a tua própria conta." }, { status: 400 });
    }
    await admin.from("profiles").delete().eq("id", userId);
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      return NextResponse.json({ error: "Não foi possível eliminar a conta." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Acção inválida." }, { status: 400 });
}
