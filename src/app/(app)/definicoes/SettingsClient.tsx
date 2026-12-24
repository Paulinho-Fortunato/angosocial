"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/toast";
import { cn, userCode } from "@/lib/utils";
import { IconCheck, IconSun, IconMoon, IconLink, IconTrash, IconShield, IconZap } from "@/components/icons";

export function SettingsClient({
  userId,
  email,
  fullName,
  plan,
  status,
}: {
  userId: string;
  email: string;
  fullName: string;
  plan: string;
  status: string;
}) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [contas, setContas] = useState<{ platform: string; status: string; username: string | null; page_name: string | null; last_sync_at: string | null }[]>([]);

  useEffect(() => {
    let active = true;
    const frame = window.requestAnimationFrame(() => {
      if (active) setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    });
    supabase
      .from("social_accounts")
      .select("platform, status, username, page_name, last_sync_at")
      .then(({ data }) => { if (active) setContas(data ?? []); });
    return () => { active = false; window.cancelAnimationFrame(frame); };
  }, [supabase]);

  const toggleTheme = (next: "light" | "dark") => {
    document.documentElement.classList.toggle("dark", next === "dark");
    localStorage.setItem("angosocial-theme", next);
    setTheme(next);
  };

  const saveProfile = async (fd: FormData) => {
    setSaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      toast.push("Sessão expirada. Entra outra vez.", "error");
      return;
    }
    const { error } = await supabase.from("profiles").upsert({
      id: user.id,
      full_name: String(fd.get("full_name") || "").trim(),
    });
    setSaving(false);
    if (error) {
      toast.push("Não foi possível guardar o perfil. Tenta outra vez.", "error");
      return;
    }
    setSaved(true);
    toast.push("Perfil guardado");
    setTimeout(() => setSaved(false), 2200);
    router.refresh();
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="grid max-w-4xl gap-6 md:grid-cols-2">
      {/* conta */}
      <form onSubmit={(e) => { e.preventDefault(); saveProfile(new FormData(e.currentTarget)); }} className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-ink"><span className="h-4 w-1 rounded-full bg-primary" aria-hidden />Conta</h2>
        <label className="block space-y-1.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Nome</span>
          <input name="full_name" defaultValue={fullName} className="input w-full" placeholder="O teu nome" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Email</span>
          <input value={email} disabled className="input w-full opacity-60" />
        </label>
        {userId && (
          <p className="flex items-center gap-2 text-xs text-ink-2">
            O teu ID AngoSocial:
            <span className="tnum rounded-md bg-surface-2 px-1.5 py-0.5 text-[11px] font-extrabold text-ink">
              {userCode(userId)}
            </span>
            <span className="text-ink-2/70">(usa-o no suporte e com o administrador)</span>
          </p>
        )}
        <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">
          {saved ? <IconCheck size={16} /> : null}
          {saving ? "A guardar…" : saved ? "Guardado" : "Guardar alterações"}
        </button>
      </form>

      {/* plano */}
      <div className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-ink"><span className="h-4 w-1 rounded-full bg-primary" aria-hidden />Plano</h2>
        <div className="ruled rounded-xl border border-border p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="flex items-center gap-2 text-lg font-extrabold capitalize">
                <IconZap size={18} className="text-primary" /> {plan}
              </p>
              <p className="text-xs text-muted-foreground">Estado: {status}</p>
            </div>
            <span className="stamp text-ok">Ativo</span>
          </div>
        </div>
        <ul className="space-y-1.5 text-sm text-muted-foreground">
          <li className="flex gap-2"><IconCheck size={16} className="mt-0.5 shrink-0 text-ok" /> Templates ilimitados</li>
          <li className="flex gap-2"><IconCheck size={16} className="mt-0.5 shrink-0 text-ok" /> Exportação PNG/JPG até 1080 px</li>
          <li className="flex gap-2"><IconCheck size={16} className="mt-0.5 shrink-0 text-ok" /> Calendário e fila de aprovação</li>
        </ul>
        <Link href="/planos" className="inline-flex h-10 items-center rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground transition hover:text-foreground">
          Ver planos
        </Link>
      </div>

      {/* aparência */}
      <div className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-ink"><span className="h-4 w-1 rounded-full bg-primary" aria-hidden />Aparência</h2>
        <div className="flex gap-3">
          {([
            { key: "light", label: "Claro", icon: IconSun },
            { key: "dark", label: "Escuro", icon: IconMoon },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => toggleTheme(key)}
              className={cn(
                "flex h-20 flex-1 flex-col items-center justify-center gap-1.5 rounded-xl border-2 text-sm font-bold transition",
                theme === key ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon size={20} />
              {label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">A preferência fica guardada neste dispositivo.</p>
      </div>

      {/* ligações */}
      <div className="card space-y-4 p-5">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-ink"><span className="h-4 w-1 rounded-full bg-primary" aria-hidden />Ligações</h2>
        {([
          { key: "instagram", label: "Instagram", color: "#E1306C" },
          { key: "facebook", label: "Facebook", color: "#1877F2" },
        ] as const).map(({ key, label, color }) => {
          const conta = contas.find((c) => c.platform === key);
          return (
            <div key={key} className="flex items-center justify-between rounded-xl border border-border p-3">
              <span className="flex items-center gap-2.5 text-sm font-bold">
                <span className="grid h-8 w-8 place-items-center rounded-lg text-xs font-extrabold text-white" style={{ backgroundColor: color }}>
                  {label.charAt(0)}
                </span>
                <span>
                  {label}
                  <span className="block text-[11px] font-medium text-muted-foreground">
                    {conta ? `${conta.page_name ?? conta.username ?? "conta ligada"} · ${conta.status}` : "não ligado"}
                  </span>
                </span>
              </span>
              <Link
                href="/ligacoes"
                className="h-9 rounded-xl bg-primary px-3.5 text-xs font-extrabold leading-9 text-primary-foreground transition hover:opacity-90"
              >
                {conta ? "Gerir" : "Ligar"}
              </Link>
            </div>
          );
        })}
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <IconShield size={13} className="mt-0.5 shrink-0" />
          As contas são ligadas através da autorização oficial da Meta; os tokens ficam no servidor e separados por utilizador. A publicação automática não está disponível nesta versão.
        </p>
      </div>

      {/* sessão */}
      <div className="card space-y-4 p-5 md:col-span-2">
        <h2 className="flex items-center gap-2 text-[13px] font-extrabold uppercase tracking-widest text-bad"><span className="h-4 w-1 rounded-full bg-bad" aria-hidden />Zona sensível</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">Termina a sessão neste dispositivo.</p>
          <button onClick={signOut} className="inline-flex h-10 items-center gap-2 rounded-xl border border-bad px-4 text-sm font-bold text-bad transition hover:bg-bad hover:text-white">
            <IconTrash size={16} /> Terminar sessão
          </button>
        </div>
      </div>
    </div>
  );
}
