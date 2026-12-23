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
  return NextResponse.redirect(new URL(safeTarget, request.url));
}
