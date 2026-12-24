import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const target = request.nextUrl.searchParams.get("next") || "/conteudos";
  const safeTarget = target.startsWith("/") && !target.startsWith("//") ? target : "/conteudos";
  const supabase = await createClient();
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = request.nextUrl.searchParams.get("type");

  let error: unknown = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && (type === "invite" || type === "signup" || type === "magiclink" || type === "email")) {
    ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));
  } else {
    error = new Error("Link de autenticação inválido.");
  }

  if (error) return NextResponse.redirect(new URL("/login?erro=convite", request.url));

  // Utilizadores OAuth (Google) e de links (convite/registo/magic link) nunca
  // passam pelo upsert do /registo — sem esta garantia ficavam sem linha em
  // `profiles`, o gate do onboarding tratava-os sempre como novos e o
  // "concluir onboarding" (um UPDATE) não tinha linha para actualizar.
  // ignoreDuplicates: utilizadores existentes não são tocados.
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    const meta = user.user_metadata ?? {};
    const text = (v: unknown) => (typeof v === "string" && v ? v : null);
    await supabase.from("profiles").upsert(
      {
        id: user.id,
        full_name: text(meta.full_name) ?? text(meta.name),
        avatar_url: text(meta.avatar_url) ?? text(meta.picture),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
  }

  return NextResponse.redirect(new URL(safeTarget, request.url));
}
