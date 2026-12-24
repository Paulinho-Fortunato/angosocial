import { NextResponse } from "next/server";
import { requireAdmin, isUuid } from "@/lib/admin-server";

const PLANS = new Set(["free", "pro", "team"]);

/**
 * Acções do super-admin sobre utilizadores (só papel `admin`, verificado
 * no servidor com service-role):
 * - set-plan: activa/remove plano pago (profiles.plan + subscriptions)
 * - set-role: concede/remove papel admin (nunca remove o próprio)
 * - update-profile: corrige nome/área do perfil
 * - confirm-email: marca o email como confirmado (apoio a contas bloqueadas)
 * - recovery-link: gera link de recuperação de palavra-passe para partilhar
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
    fullName?: unknown;
    sector?: unknown;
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

  if (body?.action === "update-profile") {
    const patch: Record<string, unknown> = {};
    if (typeof body.fullName === "string") {
      patch.full_name = body.fullName.trim().slice(0, 120) || null;
    }
    if (typeof body.sector === "string") {
      patch.business_sector = body.sector.trim().slice(0, 80) || null;
    }
    if (!Object.keys(patch).length) {
      return NextResponse.json({ error: "Nada para actualizar." }, { status: 400 });
    }
    const { error } = await admin.from("profiles").update(patch).eq("id", userId);
    if (!error) return NextResponse.json({ ok: true });
    // ambientes sem a coluna de área (migração por aplicar): guardar só o nome
    if ("business_sector" in patch) {
      const { full_name, ...rest } = patch;
      void rest;
      const retry = await admin.from("profiles").update({ full_name }).eq("id", userId);
      if (!retry.error) {
        return NextResponse.json({ ok: true, partial: true });
      }
    }
    return NextResponse.json({ error: "Não foi possível actualizar o perfil." }, { status: 500 });
  }

  if (body?.action === "confirm-email") {
    const { error } = await admin.auth.admin.updateUserById(userId, { email_confirm: true });
    if (error) {
      return NextResponse.json({ error: "Não foi possível confirmar o email." }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  if (body?.action === "recovery-link") {
    const { data: target, error: getErr } = await admin.auth.admin.getUserById(userId);
    const email = target?.user?.email;
    if (getErr || !email) {
      return NextResponse.json({ error: "Utilizador sem email associado." }, { status: 404 });
    }
    const { data: generated, error: genErr } = await admin.auth.admin.generateLink({
      type: "recovery",
      email,
    });
    const link = generated?.properties?.action_link;
    if (genErr || !link) {
      return NextResponse.json({ error: "Não foi possível gerar o link de recuperação." }, { status: 500 });
    }
    return NextResponse.json({ ok: true, link, email });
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
