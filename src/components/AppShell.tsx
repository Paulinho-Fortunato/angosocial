"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "./ui";
import { useToast } from "./toast";
import {
  IconBell,
  IconCalendar,
  IconChart,
  IconChevronDown,
  IconDashboard,
  IconFolder,
  IconGlobe,
  IconLink,
  IconGrid,
  IconHelp,
  IconImages,
  IconLayers,
  IconLogout,
  IconMenu,
  IconMoon,
  IconPlus,
  IconSearch,
  IconSettings,
  IconShield,
  IconImage,
  IconSparkle,
  IconSun,
  IconTag,
  IconUsers,
  IconWand,
  IconX,
  IconZap,
} from "./icons";
import { cn, initials, relativeTime } from "@/lib/utils";
import type { Brand, Notification, Profile } from "@/lib/types";

type NavItem = { href: string; label: string; icon: (p: { width?: number; height?: number; className?: string }) => React.ReactElement; soon?: boolean };

const NAV_GROUPS: { title: string; items: NavItem[] }[] = [
  {
    title: "Geral",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: IconDashboard },
      { href: "/calendario", label: "Calendário", icon: IconCalendar },
      { href: "/conteudos", label: "Meus conteúdos", icon: IconLayers },
    ],
  },
  {
    title: "Criar",
    items: [
      { href: "/criar", label: "Criar publicação", icon: IconPlus },
      { href: "/templates", label: "Templates", icon: IconGrid },
      { href: "/ferramentas", label: "Ferramentas", icon: IconSparkle },
      { href: "/ai", label: "AngoSocial AI", icon: IconWand },
      { href: "/ideias", label: "Ideias", icon: IconZap },
      { href: "/imagem", label: "Imagem", icon: IconImage },
    ],
  },
  {
    title: "Análise",
    items: [
      { href: "/concorrentes", label: "Concorrentes", icon: IconGlobe },
      { href: "/ligacoes", label: "Ligações", icon: IconLink },
      { href: "/analytics", label: "Analytics", icon: IconChart },
    ],
  },
  {
    title: "Espaço de trabalho",
    items: [
      { href: "/ficheiros", label: "Biblioteca", icon: IconImages },
      { href: "/projetos", label: "Projetos", icon: IconFolder },
      { href: "/marcas", label: "Marcas", icon: IconTag },
    ],
  },
  {
    title: "Conta",
    items: [
      { href: "/equipa", label: "Equipa", icon: IconUsers },
      { href: "/definicoes", label: "Definições", icon: IconSettings },
    ],
  },
];

const ADMIN_GROUP: { title: string; items: NavItem[] } = {
  title: "Administração",
  items: [
    { href: "/admin", label: "Painel do site", icon: IconShield },
    { href: "/ai/admin", label: "Administração de IA", icon: IconWand },
  ],
};

function NavGroups({
  pathname,
  onNavigate,
  itemClass,
  isAdmin,
}: {
  pathname: string;
  onNavigate: () => void;
  itemClass: string;
  isAdmin?: boolean;
}) {
  const groups = isAdmin ? [...NAV_GROUPS, ADMIN_GROUP] : NAV_GROUPS;
  return (
    <>
      {groups.map((group, gi) => {
        const groupActive = group.items.some((i) => pathname.startsWith(i.href));
        return (
          <div key={group.title} className={gi === 0 ? "" : "mt-5"}>
            <p
              className={cn(
                "px-3 pb-1.5 text-[10px] font-extrabold uppercase tracking-[0.14em]",
                groupActive ? "text-primary" : "text-ink-2/60"
              )}
            >
              {group.title}
            </p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.soon ? "#" : item.href}
                    onClick={onNavigate}
                    className={cn(
                      "flex items-center gap-2.5 rounded-[10px] text-sm font-semibold transition-colors",
                      itemClass,
                      active
                        ? "bg-primary-soft text-primary"
                        : "text-ink-2 hover:text-ink hover:bg-surface-2",
                      item.soon && "opacity-60"
                    )}
                    aria-current={active ? "page" : undefined}
                  >
                    <item.icon width={18} height={18} />
                    <span className="flex-1">{item.label}</span>
                    {item.soon && (
                      <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border border-border text-ink-2">
                        Breve
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

const MOBILE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Início", icon: IconDashboard },
  { href: "/criar", label: "Criar", icon: IconPlus },
  { href: "/templates", label: "Templates", icon: IconImages },
  { href: "/calendario", label: "Calendário", icon: IconCalendar },
  { href: "/conteudos", label: "Conteúdos", icon: IconLayers },
];

export function AppShell({
  profile,
  brands,
  notifications,
  children,
}: {
  profile: Profile;
  brands: Brand[];
  notifications: Notification[];
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const toast = useToast();
  const [drawer, setDrawer] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [acctOpen, setAcctOpen] = useState(false);
  const [brand, setBrand] = useState(brands[0]?.name ?? "Sem marca");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const notifRef = useRef<HTMLDivElement>(null);
  const acctRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      setTheme(document.documentElement.classList.contains("dark") ? "dark" : "light");
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (acctRef.current && !acctRef.current.contains(e.target as Node)) setAcctOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Ctrl/Cmd+K foca a pesquisa do topo (atalho anunciado no campo).
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
    try {
      localStorage.setItem("as-theme", next);
    } catch {}
  }

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const unread = notifications.filter((n) => !n.read).length;

  async function markAllRead() {
    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", profile.id)
      .eq("read", false);
    if (error) {
      toast.push("Não foi possível actualizar as notificações.", "error");
      return;
    }
    router.refresh();
  }

  // Editor em viewport completo: sem barra lateral, topo global nem
  // navegação inferior (o editor tem a própria barra superior com voltar).
  // Mantém-se o mesmo padding do <main> normal porque o editor compensa-o
  // com margens negativas (-mx/-my) até às bordas da janela.
  if (pathname.startsWith("/editor/")) {
    return (
      <div className="min-h-dvh bg-bg">
        <main className="px-4 lg:px-8 py-6 lg:py-8">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-dvh bg-bg">
      {/* ——— barra lateral (desktop) ——— */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-60 flex-col border-r border-border bg-surface z-40">
        <Link href="/" className="flex items-center gap-2.5 px-5 h-16 border-b border-border font-extrabold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="w-8 h-8" />
          AngoSocial
        </Link>
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          <NavGroups
            pathname={pathname}
            onNavigate={() => { setNotifOpen(false); setAcctOpen(false); }}
            itemClass="px-3 py-2"
            isAdmin={profile.role === "admin"}
          />
        </nav>
        <div className="p-4 border-t border-border">
          <Link
            href="/ajuda"
            className="flex items-center gap-2.5 text-sm font-semibold text-ink-2 hover:text-ink"
          >
            <IconHelp width={17} height={17} /> Ajuda
          </Link>
        </div>
      </aside>

      {/* ——— coluna principal ——— */}
      <div className="lg:pl-60">
        {/* topo */}
        <header className="sticky top-0 z-30 h-16 bg-bg/85 border-b border-border/80 flex items-center gap-3 px-4 lg:px-6 backdrop-blur-md">
          <button
            className="lg:hidden w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 text-ink-2"
            onClick={() => setDrawer(true)}
            aria-label="Abrir menu"
          >
            <IconMenu />
          </button>
          <Link href="/dashboard" className="lg:hidden flex items-center gap-2 font-extrabold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className="w-7 h-7" />
          </Link>

          <form
            className="hidden md:flex items-center gap-2 h-9 px-3 rounded-[10px] border border-border bg-bg flex-1 max-w-md focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q") as string;
              router.push(`/conteudos${q ? `?q=${encodeURIComponent(q)}` : ""}`);
            }}
          >
            <IconSearch width={15} height={15} className="text-ink-2 shrink-0" />
            <input
              ref={searchRef}
              name="q"
              placeholder="Pesquisar nos teus conteúdos…"
              className="bg-transparent text-sm w-full outline-none placeholder:text-ink-2/70"
              aria-label="Pesquisar nos teus conteúdos"
            />
            <kbd className="hidden lg:block text-[10px] font-bold text-ink-2 border border-border rounded px-1.5 py-0.5 bg-surface tnum">
              Ctrl+K
            </kbd>
          </form>

          <div className="flex-1 md:hidden" />

          <Button href="/criar" size="sm" className="shrink-0">
            <IconPlus width={15} height={15} /> Criar novo
          </Button>

          {/* seletor de marca */}
          {brands.length > 0 && (
            <label className="hidden lg:flex items-center gap-2 h-9 px-3 rounded-[10px] border border-border bg-bg text-sm font-semibold cursor-pointer">
              <span className="w-4 h-4 rounded" style={{ background: (brands.find((b) => b.name === brand) ?? brands[0]).primary_color }} />
              <span className="sr-only">Marca ativa</span>
              <select
                className="bg-transparent outline-none cursor-pointer"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              >
                {brands.map((b) => (
                  <option key={b.id}>{b.name}</option>
                ))}
              </select>
            </label>
          )}

          {/* notificações */}
          <div className="relative" ref={notifRef}>
            <button
              className="relative w-9 h-9 grid place-items-center rounded-lg hover:bg-surface-2 text-ink-2"
              onClick={() => setNotifOpen((v) => !v)}
              title="Notificações"
              aria-label={`Notificações${unread ? `, ${unread} por ler` : ""}`}
            >
              <IconBell />
              {unread > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-accent" />
              )}
            </button>
            {notifOpen && (
              // No telemóvel o painel é fixo à largura do ecrã (inset-x-4):
              // ancorado ao sino (que NÃO está na extremidade direita — tem
              // o avatar à direita) ficava cortado à esquerda fora do ecrã.
              // Em ≥sm volta a ser dropdown absoluto ancorado ao sino.
              <div className="fixed inset-x-4 top-[4.5rem] z-50 flex max-h-[calc(100dvh-6rem)] flex-col card p-1.5 shadow-[var(--shadow-card)] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:max-h-[70dvh] sm:w-[min(340px,calc(100vw-2rem))]">
                <p className="shrink-0 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-ink-2">
                  Notificações
                </p>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                  {notifications.length === 0 && (
                    <p className="px-3 py-4 text-sm text-ink-2">Sem notificações.</p>
                  )}
                  {notifications.map((n) => (
                    <div
                      key={n.id}
                      className={cn(
                        "px-3 py-2.5 rounded-lg hover:bg-surface-2 text-sm",
                        !n.read && "bg-primary-soft/60"
                      )}
                    >
                      <p className="leading-snug">
                        {!n.read && (
                          <span aria-hidden className="inline-block w-1.5 h-1.5 rounded-full bg-accent mr-1.5 align-middle" />
                        )}
                        {n.body}
                      </p>
                      <p className="text-xs text-ink-2 mt-1">{relativeTime(n.created_at)}</p>
                    </div>
                  ))}
                </div>
                {unread > 0 && (
                  <button
                    onClick={markAllRead}
                    className="w-full shrink-0 px-3 py-2 mt-1 border-t border-border text-xs font-bold text-primary hover:bg-surface-2 rounded-b-lg transition-colors"
                  >
                    Marcar todas como lidas
                  </button>
                )}
              </div>
            )}
          </div>

          <Link
            href="/ajuda"
            className="hidden sm:grid w-9 h-9 place-items-center rounded-lg hover:bg-surface-2 text-ink-2"
            title="Ajuda"
            aria-label="Ajuda"
          >
            <IconHelp />
          </Link>

          {/* conta */}
          <div className="relative" ref={acctRef}>
            <button
              className="flex items-center gap-2 pl-1 pr-2 h-9 rounded-full hover:bg-surface-2"
              onClick={() => setAcctOpen((v) => !v)}
              aria-label="Menu da conta"
            >
              <span className="w-8 h-8 rounded-full bg-primary text-white grid place-items-center text-xs font-extrabold">
                {initials(profile.full_name)}
              </span>
              <span className="hidden xl:block max-w-[120px] truncate text-sm font-semibold">
                {(profile.full_name ?? "").split(" ")[0]}
              </span>
              <IconChevronDown width={14} height={14} className="text-ink-2" />
            </button>
            {acctOpen && (
              <div className="absolute right-0 mt-2 w-[min(15rem,calc(100vw-2rem))] max-h-[calc(100dvh-6rem)] overflow-y-auto card p-1.5 shadow-[var(--shadow-card)] z-50">
                <div className="px-3 py-2.5 border-b border-border mb-1">
                  <p className="text-sm font-bold truncate">{profile.full_name}</p>
                  <p className="text-xs text-ink-2 capitalize">Plano {profile.plan}</p>
                </div>
                <Link href="/definicoes" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2">
                  <IconSettings width={16} height={16} /> Definições
                </Link>
                <Link href="/ajuda" className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2">
                  <IconHelp width={16} height={16} /> Ajuda
                </Link>
                <button
                  onClick={toggleTheme}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2"
                >
                  {theme === "dark" ? <IconSun width={16} height={16} /> : <IconMoon width={16} height={16} />}
                  {theme === "dark" ? "Modo claro" : "Modo escuro"}
                </button>
                <button
                  onClick={signOut}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-semibold text-bad hover:bg-bad/10 mt-1 border-t border-border pt-2.5"
                >
                  <IconLogout width={16} height={16} /> Terminar sessão
                </button>
              </div>
            )}
          </div>
        </header>

        {/* conteúdo */}
        <main className="px-4 lg:px-8 py-6 lg:py-8 max-w-[1400px] mx-auto pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* ——— gaveta mobile ——— */}
      {drawer && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/40" onClick={() => setDrawer(false)} />
          <div className="absolute inset-y-0 left-0 w-72 bg-surface border-r border-border flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b border-border">
              <span className="flex items-center gap-2.5 font-extrabold">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/logo.svg" alt="" className="w-8 h-8" /> AngoSocial
              </span>
              <button onClick={() => setDrawer(false)} aria-label="Fechar menu" className="text-ink-2">
                <IconX />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-4 px-3">
              <NavGroups
                pathname={pathname}
                onNavigate={() => { setDrawer(false); setNotifOpen(false); setAcctOpen(false); }}
                itemClass="px-3 py-2.5"
                isAdmin={profile.role === "admin"}
              />
            </nav>
            <div className="p-4 border-t border-border">
              <Link href="/ajuda" onClick={() => setDrawer(false)} className="flex items-center gap-2.5 text-sm font-semibold text-ink-2 hover:text-ink">
                <IconHelp width={17} height={17} /> Ajuda
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* ——— navegação inferior (mobile) ——— */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border grid grid-cols-5">
        {MOBILE_NAV.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-bold",
                active ? "text-primary" : "text-ink-2"
              )}
            >
              <item.icon width={20} height={20} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
