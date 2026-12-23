import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { AppShell } from "@/components/AppShell";
import { ToastProvider } from "@/components/toast";
import type { Brand, Notification, Profile } from "@/lib/types";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // galeria pública de templates: visitantes sem sessão veem a página com chrome próprio
  if (!user) {
    if (pathname.startsWith("/templates")) {
      return <ToastProvider>{children}</ToastProvider>;
    }
    redirect("/login");
  }

  const [profileRes, brandsRes, notifRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("brands").select("*").order("created_at"),
    supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const profile: Profile = {
    id: user.id,
    full_name:
      profileRes.data?.full_name ??
      (user.user_metadata?.full_name as string | undefined) ??
      user.email ??
      "Utilizador",
    avatar_url: profileRes.data?.avatar_url ?? null,
    plan: profileRes.data?.plan ?? "free",
    onboarding_done: profileRes.data?.onboarding_done ?? false,
    created_at: profileRes.data?.created_at ?? "",
  };

  // Permite abrir o próprio assistente de onboarding; sem esta excepção,
  // utilizadores novos entrariam num redirect para a mesma rota.
  if (!profile.onboarding_done && pathname !== "/onboarding") redirect("/onboarding");

  const brands = (brandsRes.data ?? []) as Brand[];
  const notifications = (notifRes.data ?? []) as Notification[];

  return (
    <ToastProvider>
      <AppShell profile={profile} brands={brands} notifications={notifications}>
        {children}
      </AppShell>
    </ToastProvider>
  );
}

// layout lê sessão/cookies — rotas da app são dinâmicas por natureza
export const instant = false;
