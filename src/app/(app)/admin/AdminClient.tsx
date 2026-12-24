"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import type { CanvasDoc } from "@/lib/types";
import {
  IconCheck,
  IconChevronDown,
  IconClock,
  IconCopy,
  IconDownload,
  IconFile,
  IconFolder,
  IconGrid,
  IconImage,
  IconPencil,
  IconSearch,
  IconSend,
  IconShield,
  IconTag,
  IconTrash,
  IconUsers,
  IconZap,
} from "@/components/icons";
import { cn, formatDate, formatDateTime, relativeTime, TEMPLATE_CATEGORIES, userCode } from "@/lib/utils";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string | null;
  emailConfirmed: boolean;
  lastSignInAt: string | null;
  plan: string;
  role: string;
  sector: string | null;
  objective: string | null;
  socialNetworks: string[];
  onboardingDone: boolean;
  postsCount: number;
  brandsCount: number;
  projectsCount: number;
  created_at: string;
};

export type AdminTemplateRow = {
  id: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  format: string;
  width: number;
  height: number;
  owner_id: string | null;
  active: boolean;
  premium: boolean;
  created_at: string;
};

export type AdminRecentPost = {
  id: string;
  title: string;
  updated_at: string;
  ownerLabel: string;
};

export type AdminStats = {
  usersTotal: number;
  usersWithProfile: number;
  proUsers: number;
  admins: number;
  newUsers7d: number;
  newUsers30d: number;
  onboardingPending: number;
  posts: number;
  templatesActive: number;
  templatesInactive: number;
  templatesPremium: number;
  templatesTotal: number;
  brands: number;
  projects: number;
  pendingInvites: number;
};

function normSearch(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function SectionHeader({
  icon,
  title,
  right,
}: {
  icon: React.ReactNode;
  title: string;
  right?: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2.5 border-b border-border px-5 py-3.5">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">{icon}</span>
      <h3 className="text-[13px] font-extrabold uppercase tracking-widest text-ink">{title}</h3>
      {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
    </div>
  );
}

const btnSm =
  "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition disabled:opacity-50";
const filterSel =
  "h-9 rounded-xl border border-border bg-bg px-2 text-xs font-bold text-ink outline-none focus:border-primary";

type ActFn = (path: string, payload: Record<string, unknown>, okMsg: string, key: string) => Promise<boolean>;

/* ————— detalhe de utilizador (expandível) ————— */

function UserDetail({
  u,
  sectors,
  busy,
  act,
  recovery,
  onRecovery,
  onCopy,
}: {
  u: AdminUserRow;
  sectors: string[];
  busy: string | null;
  act: ActFn;
  recovery: { userId: string; email: string; link: string } | null;
  onRecovery: (u: AdminUserRow) => void;
  onCopy: (text: string, label: string) => void;
}) {
  const [name, setName] = useState(u.name ?? "");
  const [sector, setSector] = useState(u.sector ?? "");
  const showRecovery = recovery?.userId === u.id;

  const rows: [string, React.ReactNode][] = [
    ["Código", <button key="c" onClick={() => onCopy(userCode(u.id), "Código copiado")} className="tnum font-extrabold text-primary hover:underline" title="Copiar código">{userCode(u.id)}</button>],
    ["UUID completo", <button key="u" onClick={() => onCopy(u.id, "UUID copiado")} className="tnum break-all hover:underline" title="Copiar UUID">{u.id}</button>],
    ["Email confirmado", u.email ? (u.emailConfirmed ? "Sim" : "Não — por confirmar") : "—"],
    ["Último acesso", u.lastSignInAt ? `${relativeTime(u.lastSignInAt)} (${formatDateTime(u.lastSignInAt)})` : "Sem registo"],
    ["Entrou em", formatDateTime(u.created_at)],
    ["Onboarding", u.onboardingDone ? "Concluído" : "Pendente"],
    ["Objectivo", u.objective ?? "—"],
    ["Redes", u.socialNetworks.length ? u.socialNetworks.join(", ") : "—"],
  ];

  return (
    <div className="grid gap-5 bg-surface-2/40 p-5 lg:grid-cols-3">
      <dl className="space-y-1.5 text-[13px]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex gap-2">
            <dt className="w-28 shrink-0 font-bold text-ink-2">{k}</dt>
            <dd className="min-w-0 text-ink">{v}</dd>
          </div>
        ))}
        <div className="flex gap-1.5 pt-2">
          {[
            ["Publicações", u.postsCount],
            ["Marcas", u.brandsCount],
            ["Projectos", u.projectsCount],
          ].map(([label, n]) => (
            <span key={label as string} className="tnum rounded-lg bg-surface px-2 py-1 text-[11px] font-extrabold text-ink-2">
              {label}: {n}
            </span>
          ))}
        </div>
      </dl>

      <form
        className="space-y-2.5"
        onSubmit={(e) => {
          e.preventDefault();
          void act("/api/admin/users", { action: "update-profile", userId: u.id, fullName: name, sector }, "Perfil actualizado", `profile-${u.id}`);
        }}
      >
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Editar perfil</p>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome completo" aria-label="Nome do utilizador" className="input w-full" />
        <input value={sector} onChange={(e) => setSector(e.target.value)} placeholder="Área de actuação" aria-label="Área do utilizador" list="admin-sectors" className="input w-full" />
        <datalist id="admin-sectors">
          {sectors.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <div className="flex flex-wrap items-center gap-2">
          <button type="submit" disabled={busy === `profile-${u.id}`} className={cn(btnSm, "h-9 bg-primary text-white hover:opacity-90")}>
            <IconCheck size={13} /> Guardar perfil
          </button>
          <label className="flex items-center gap-1.5 text-xs font-bold text-ink-2">
            Plano
            <select
              value={u.plan}
              aria-label="Plano do utilizador"
              onChange={(e) => void act("/api/admin/users", { action: "set-plan", userId: u.id, plan: e.target.value }, "Plano actualizado", `plan-${u.id}`)}
              className={filterSel}
            >
              <option value="free">Free</option>
              <option value="pro">Pro</option>
              <option value="team">Team</option>
            </select>
          </label>
        </div>
      </form>

      <div className="space-y-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Apoio à conta</p>
        <div className="flex flex-wrap gap-1.5">
          {u.email && !u.emailConfirmed && (
            <button
              disabled={busy === `confirm-${u.id}`}
              onClick={() => void act("/api/admin/users", { action: "confirm-email", userId: u.id }, "Email marcado como confirmado", `confirm-${u.id}`)}
              className={cn(btnSm, "border border-border text-ink hover:bg-surface-2")}
            >
              <IconCheck size={12} /> Confirmar email
            </button>
          )}
          {u.email && (
            <button
              disabled={busy === `recover-${u.id}`}
              onClick={() => onRecovery(u)}
              className={cn(btnSm, "border border-border text-ink hover:bg-surface-2")}
            >
              <IconSend size={12} /> {busy === `recover-${u.id}` ? "A gerar…" : "Link de recuperação"}
            </button>
          )}
          {u.email && (
            <button onClick={() => onCopy(u.email ?? "", "Email copiado")} className={cn(btnSm, "border border-border text-ink-2 hover:text-ink")}>
              <IconCopy size={12} /> Copiar email
            </button>
          )}
        </div>
        {showRecovery && (
          <div className="space-y-1.5">
            <p className="text-[11px] leading-snug text-ink-2">
              Link de recuperação para <b>{recovery.email}</b> (válido por tempo limitado — não o publiques):
            </p>
            <div className="flex gap-1.5">
              <input readOnly value={recovery.link} aria-label="Link de recuperação" className="input min-w-0 flex-1 text-xs" onFocus={(e) => e.target.select()} />
              <button onClick={() => onCopy(recovery.link, "Link copiado")} className={cn(btnSm, "h-10 shrink-0 bg-primary text-white hover:opacity-90")}>
                <IconCopy size={12} /> Copiar
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] leading-snug text-ink-2">
          Activar PRO marca o plano e uma subscrição activa. Eliminar apaga o perfil e a conta de acesso.
        </p>
      </div>
    </div>
  );
}

/* ————— edição de metadados/substituição de desenho de template ————— */

function TemplateEditPanel({
  t,
  postsForCreate,
  busy,
  act,
}: {
  t: AdminTemplateRow;
  postsForCreate: { id: string; title: string }[];
  busy: string | null;
  act: ActFn;
}) {
  const [name, setName] = useState(t.name);
  const [category, setCategory] = useState(t.category);
  const [description, setDescription] = useState(t.description);
  const [tagsText, setTagsText] = useState(t.tags.join(", "));
  const [postId, setPostId] = useState(postsForCreate[0]?.id ?? "");
  const [confirmReplace, setConfirmReplace] = useState(false);
  const key = `tpl-${t.id}`;

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-surface-2/40 p-4">
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(e) => {
          e.preventDefault();
          void act(
            "/api/admin/templates",
            {
              action: "update-meta",
              id: t.id,
              name: name.trim(),
              category: category.trim(),
              description: description.trim(),
              tags: tagsText.split(",").map((x) => x.trim()).filter(Boolean),
            },
            "Template actualizado",
            key,
          );
        }}
      >
        <label className="block space-y-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Nome apresentado</span>
          <input value={name} onChange={(e) => setName(e.target.value)} className="input w-full" aria-label="Nome do template" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Categoria / mercado</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} list="admin-template-cats" className="input w-full" aria-label="Categoria do template" />
        </label>
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Descrição</span>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={2} className="input w-full resize-y" placeholder="Texto curto que aparece com o template…" aria-label="Descrição do template" />
        </label>
        <label className="block space-y-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Tags (vírgulas)</span>
          <input value={tagsText} onChange={(e) => setTagsText(e.target.value)} className="input w-full" placeholder="promoção, roupa, sale" aria-label="Tags do template" />
        </label>
        <div className="flex items-end">
          <button type="submit" disabled={busy === key} className={cn(btnSm, "h-10 bg-primary px-4 text-white hover:opacity-90")}>
            <IconCheck size={14} /> {busy === key ? "A guardar…" : "Guardar alterações"}
          </button>
        </div>
      </form>

      <div className="border-t border-border pt-3.5">
        <p className="text-sm font-extrabold">Substituir o desenho a partir de uma publicação</p>
        <p className="mb-2.5 mt-0.5 text-xs leading-relaxed text-ink-2">
          O desenho actual (elementos e páginas) é substituído pelo da publicação escolhida.
          Para desenhar à mão, usa <b>Editar desenho</b> — abre o editor completo neste template.
        </p>
        {confirmReplace ? (
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-bold text-bad">Substituir o desenho deste template?</span>
            <button
              disabled={busy === key}
              onClick={() => {
                setConfirmReplace(false);
                void act("/api/admin/templates", { action: "replace-from-post", id: t.id, postId }, "Desenho substituído", key);
              }}
              className={cn(btnSm, "bg-bad text-white")}
            >
              Substituir mesmo
            </button>
            <button onClick={() => setConfirmReplace(false)} className={cn(btnSm, "border border-border text-ink-2")}>
              Não
            </button>
          </span>
        ) : (
          <span className="flex flex-wrap items-center gap-2">
            <select value={postId} onChange={(e) => setPostId(e.target.value)} className={cn(filterSel, "h-10 max-w-full flex-1 sm:flex-none sm:w-72")} aria-label="Publicação para substituir o desenho">
              {postsForCreate.map((p) => (
                <option key={p.id} value={p.id}>{p.title}</option>
              ))}
            </select>
            <button disabled={busy === key || !postId} onClick={() => setConfirmReplace(true)} className={cn(btnSm, "h-10 border border-border text-ink hover:bg-surface-2")}>
              <IconPencil size={13} /> Substituir desenho
            </button>
          </span>
        )}
      </div>
    </div>
  );
}

/** Capa do template: carrega a 1ª página só quando a linha se aproxima
 * do ecrã (a lista não arrasta todos os desenhos de uma vez). Tocar na
 * capa abre o editor completo do template. */
function TemplateThumb({
  id,
  name,
  width,
  height,
}: {
  id: string;
  name: string;
  width: number;
  height: number;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [doc, setDoc] = useState<CanvasDoc | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") return;
    const ob = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setShouldLoad(true);
          ob.disconnect();
        }
      },
      { rootMargin: "240px" },
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  useEffect(() => {
    if (!shouldLoad) return;
    let alive = true;
    fetch(`/api/admin/templates/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        if (!d) {
          setFailed(true);
          return;
        }
        setDoc((d.doc as CanvasDoc | null) ?? null);
        setPreviewUrl((d.preview_url as string | null) ?? null);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [shouldLoad, id]);

  const w = width > 0 ? width : 1080;
  const h = height > 0 ? height : 1080;
  const portrait = h > w;
  const frameStyle: React.CSSProperties = portrait
    ? { height: "100%", aspectRatio: `${w} / ${h}` }
    : { width: "100%", aspectRatio: `${w} / ${h}` };

  return (
    <Link
      ref={ref}
      href={`/admin/templates/${id}`}
      title={`Editar desenho — ${name}`}
      aria-label={`Capa de ${name} — abrir no editor`}
      className="relative grid h-24 w-[4.5rem] shrink-0 place-items-center overflow-hidden rounded-xl border border-border bg-surface-2 transition hover:border-primary sm:w-20"
    >
      {doc ? (
        <div style={frameStyle} className="shrink-0">
          <CanvasRenderer doc={doc} width={w} height={h} />
        </div>
      ) : previewUrl && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={previewUrl} alt="" className="h-full w-full object-cover" />
      ) : failed ? (
        <span className="grid place-items-center text-ink-2" aria-hidden="true">
          <IconImage size={20} />
        </span>
      ) : (
        <span className="animate-pulse text-ink-2" aria-hidden="true">
          <IconGrid size={20} />
        </span>
      )}
    </Link>
  );
}

export function AdminClient({
  meId,
  stats,
  users,
  templates,
  recentPosts,
  postsForCreate,
}: {
  meId: string;
  stats: AdminStats;
  users: AdminUserRow[];
  templates: AdminTemplateRow[];
  recentPosts: AdminRecentPost[];
  postsForCreate: { id: string; title: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);

  // utilizadores: pesquisa + filtros + ordenação
  const [userQuery, setUserQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [onboardFilter, setOnboardFilter] = useState("all");
  const [userSort, setUserSort] = useState("recent");
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [confirmUser, setConfirmUser] = useState<string | null>(null);
  const [recovery, setRecovery] = useState<{ userId: string; email: string; link: string } | null>(null);

  // templates: pesquisa + filtros + ordenação
  const [templateQuery, setTemplateQuery] = useState("");
  const [tplStateFilter, setTplStateFilter] = useState("all");
  const [tplPremiumFilter, setTplPremiumFilter] = useState("all");
  const [tplSort, setTplSort] = useState("recent");
  const [expandedTemplate, setExpandedTemplate] = useState<string | null>(null);
  const [confirmTemplate, setConfirmTemplate] = useState<string | null>(null);

  const [newPostId, setNewPostId] = useState(postsForCreate[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Promoções");
  const [newDescription, setNewDescription] = useState("");
  const [newTags, setNewTags] = useState("");
  const [newPremium, setNewPremium] = useState(false);

  async function act(path: string, payload: Record<string, unknown>, okMsg: string, key: string) {
    setBusy(key);
    const res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    setBusy(null);
    if (!res.ok) {
      toast.push(data.error ?? "A acção falhou. Tenta outra vez.", "error");
      return false;
    }
    toast.push(okMsg);
    router.refresh();
    return true;
  }

  async function copyText(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.push(label);
    } catch {
      toast.push("Não foi possível copiar. Selecciona e copia manualmente.", "error");
    }
  }

  async function makeRecovery(u: AdminUserRow) {
    setBusy(`recover-${u.id}`);
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "recovery-link", userId: u.id }),
    });
    const data = (await res.json().catch(() => ({}))) as { error?: string; link?: string; email?: string };
    setBusy(null);
    if (!res.ok || !data.link) {
      toast.push(data.error ?? "Não foi possível gerar o link.", "error");
      return;
    }
    setRecovery({ userId: u.id, email: data.email ?? u.email ?? "", link: data.link });
    toast.push("Link de recuperação gerado");
  }

  const sectors = useMemo(
    () => [...new Set(users.map((u) => u.sector).filter((s): s is string => Boolean(s)))].sort((a, b) => a.localeCompare(b, "pt")),
    [users],
  );

  const visibleUsers = useMemo(() => {
    const q = normSearch(userQuery.trim());
    const qCompact = userQuery.toLowerCase().replace(/[^a-z0-9]/g, "");
    const filtered = users.filter((u) => {
      if (planFilter === "paid" && u.plan === "free") return false;
      if (planFilter !== "all" && planFilter !== "paid" && u.plan !== planFilter) return false;
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (sectorFilter !== "all" && u.sector !== sectorFilter) return false;
      if (onboardFilter === "done" && !u.onboardingDone) return false;
      if (onboardFilter === "pending" && u.onboardingDone) return false;
      if (!q) return true;
      const hay = normSearch(
        `${u.name ?? ""} ${u.email ?? ""} ${u.sector ?? ""} ${u.objective ?? ""} ${u.plan} ${u.role} ${userCode(u.id)}`,
      );
      const compactHay = `${userCode(u.id).toLowerCase().replace(/[^a-z0-9]/g, "")}${u.id.replace(/-/g, "")}`;
      return hay.includes(q) || (qCompact.length >= 3 && compactHay.includes(qCompact));
    });
    const sorted = [...filtered];
    switch (userSort) {
      case "oldest":
        sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
        break;
      case "name":
        sorted.sort((a, b) => (a.name || a.email || "").localeCompare(b.name || b.email || "", "pt"));
        break;
      case "email":
        sorted.sort((a, b) => (a.email || "").localeCompare(b.email || ""));
        break;
      case "posts":
        sorted.sort((a, b) => b.postsCount - a.postsCount);
        break;
      default:
        sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    }
    return sorted;
  }, [users, userQuery, planFilter, roleFilter, sectorFilter, onboardFilter, userSort]);

  const visibleTemplates = useMemo(() => {
    const q = normSearch(templateQuery.trim());
    const filtered = templates.filter((t) => {
      if (tplStateFilter === "active" && !t.active) return false;
      if (tplStateFilter === "inactive" && t.active) return false;
      if (tplPremiumFilter === "pro" && !t.premium) return false;
      if (tplPremiumFilter === "free" && t.premium) return false;
      if (!q) return true;
      return normSearch(`${t.name} ${t.category} ${t.description} ${t.tags.join(" ")} ${t.format}`).includes(q);
    });
    const sorted = [...filtered];
    if (tplSort === "name") sorted.sort((a, b) => a.name.localeCompare(b.name, "pt"));
    else if (tplSort === "oldest") sorted.sort((a, b) => a.created_at.localeCompare(b.created_at));
    else sorted.sort((a, b) => b.created_at.localeCompare(a.created_at));
    return sorted;
  }, [templates, templateQuery, tplStateFilter, tplPremiumFilter, tplSort]);

  const recentTemplates = useMemo(
    () => [...templates].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 5),
    [templates],
  );

  function exportUsersCsv() {
    const esc = (v: string | number | boolean) => `"${String(v).replace(/"/g, '""')}"`;
    const header = ["Código", "Nome", "Email", "Email confirmado", "Plano", "Papel", "Área", "Objectivo", "Redes", "Onboarding", "Publicações", "Marcas", "Projectos", "Último acesso", "Entrou em", "UUID"];
    const lines = [
      header.map(esc).join(","),
      ...visibleUsers.map((u) =>
        [
          userCode(u.id),
          u.name ?? "",
          u.email ?? "",
          u.emailConfirmed ? "sim" : "não",
          u.plan,
          u.role,
          u.sector ?? "",
          u.objective ?? "",
          u.socialNetworks.join("; "),
          u.onboardingDone ? "concluído" : "pendente",
          u.postsCount,
          u.brandsCount,
          u.projectsCount,
          u.lastSignInAt ?? "",
          u.created_at,
          u.id,
        ]
          .map(esc)
          .join(","),
      ),
    ];
    const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "angosocial-utilizadores.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.push(`${visibleUsers.length} utilizadores exportados`);
  }

  async function createTemplate(e: React.FormEvent) {
    e.preventDefault();
    const post = postsForCreate.find((p) => p.id === newPostId);
    const ok = await act(
      "/api/admin/templates",
      {
        action: "create-from-post",
        postId: newPostId,
        name: newName.trim() || post?.title || "Template",
        category: newCategory.trim(),
        description: newDescription.trim(),
        tags: newTags.split(",").map((t) => t.trim()).filter(Boolean),
        premium: newPremium,
      },
      "Template criado e publicado no catálogo",
      "create-template",
    );
    if (ok) {
      setNewName("");
      setNewDescription("");
      setNewTags("");
    }
  }

  const statCards = [
    { label: "Utilizadores", value: stats.usersTotal, icon: <IconUsers size={16} /> },
    { label: "Novos (7 dias)", value: stats.newUsers7d, icon: <IconClock size={16} /> },
    { label: "Novos (30 dias)", value: stats.newUsers30d, icon: <IconClock size={16} /> },
    { label: "Planos pagos", value: stats.proUsers, icon: <IconZap size={16} /> },
    { label: "Administradores", value: stats.admins, icon: <IconShield size={16} /> },
    { label: "Onboarding pendente", value: stats.onboardingPending, icon: <IconFile size={16} /> },
    { label: "Publicações", value: stats.posts, icon: <IconFile size={16} /> },
    { label: "Templates activos", value: `${stats.templatesActive}/${stats.templatesTotal}`, icon: <IconGrid size={16} /> },
    { label: "Templates PRO", value: stats.templatesPremium, icon: <IconZap size={16} /> },
    { label: "Templates inactivos", value: stats.templatesInactive, icon: <IconGrid size={16} /> },
    { label: "Marcas", value: stats.brands, icon: <IconTag size={16} /> },
    { label: "Projectos", value: stats.projects, icon: <IconFolder size={16} /> },
    { label: "Convites pendentes", value: stats.pendingInvites, icon: <IconSend size={16} /> },
  ];

  const userFiltersActive =
    Boolean(userQuery.trim()) || planFilter !== "all" || roleFilter !== "all" || sectorFilter !== "all" || onboardFilter !== "all";
  const tplFiltersActive = Boolean(templateQuery.trim()) || tplStateFilter !== "all" || tplPremiumFilter !== "all";

  return (
    <div className="space-y-6">
      {/* navegação interna */}
      <nav aria-label="Secções do painel" className="flex flex-wrap gap-2">
        {[
          ["Utilizadores", "#admin-utilizadores"],
          ["Templates do catálogo", "#admin-templates"],
          ["Actividade recente", "#admin-actividade"],
        ].map(([label, href]) => (
          <a key={href} href={href} className="rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-bold text-ink-2 transition hover:border-primary hover:text-primary">
            {label}
          </a>
        ))}
      </nav>

      {/* números do site */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {statCards.map((s) => (
          <div key={s.label} className="card flex items-center gap-3 p-4">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">{s.icon}</span>
            <div className="min-w-0">
              <p className="tnum truncate text-xl font-extrabold leading-none">{s.value}</p>
              <p className="mt-1 truncate text-[11px] font-bold uppercase tracking-wide text-ink-2">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ——— utilizadores ——— */}
      <div id="admin-utilizadores" className="card scroll-mt-24 overflow-hidden">
        <SectionHeader
          icon={<IconUsers size={15} />}
          title="Utilizadores"
          right={
            <>
              <div className="relative">
                <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-2" />
                <input
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Nome, email, AS-…, UUID, área…"
                  aria-label="Pesquisar utilizador por nome, email, código ou área"
                  className="h-9 w-44 rounded-xl border border-border bg-bg pl-8 pr-3 text-sm outline-none focus:border-primary sm:w-60"
                />
              </div>
              <button onClick={exportUsersCsv} className={cn(btnSm, "h-9 border border-border text-ink-2 hover:text-ink")} title="Exportar a lista visível em CSV">
                <IconDownload size={13} /> <span className="hidden lg:inline">CSV</span>
              </button>
            </>
          }
        />
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface-2/40 px-5 py-3">
          <select value={planFilter} onChange={(e) => setPlanFilter(e.target.value)} className={filterSel} aria-label="Filtrar por plano">
            <option value="all">Todos os planos</option>
            <option value="free">Free</option>
            <option value="pro">Pro</option>
            <option value="team">Team</option>
            <option value="paid">Pagos</option>
          </select>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className={filterSel} aria-label="Filtrar por papel">
            <option value="all">Todos os papéis</option>
            <option value="user">Utilizadores</option>
            <option value="admin">Administradores</option>
          </select>
          <select value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)} className={filterSel} aria-label="Filtrar por área">
            <option value="all">Todas as áreas</option>
            {sectors.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select value={onboardFilter} onChange={(e) => setOnboardFilter(e.target.value)} className={filterSel} aria-label="Filtrar por onboarding">
            <option value="all">Onboarding: todos</option>
            <option value="done">Concluído</option>
            <option value="pending">Pendente</option>
          </select>
          <select value={userSort} onChange={(e) => setUserSort(e.target.value)} className={filterSel} aria-label="Ordenar utilizadores">
            <option value="recent">Mais recentes</option>
            <option value="oldest">Mais antigos</option>
            <option value="name">Nome (A–Z)</option>
            <option value="email">Email (A–Z)</option>
            <option value="posts">Mais publicações</option>
          </select>
          <span className="tnum ml-auto text-xs font-bold text-ink-2">
            {visibleUsers.length} de {users.length} utilizadores
          </span>
          {userFiltersActive && (
            <button
              onClick={() => {
                setUserQuery("");
                setPlanFilter("all");
                setRoleFilter("all");
                setSectorFilter("all");
                setOnboardFilter("all");
              }}
              className="text-xs font-extrabold text-primary hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-extrabold uppercase tracking-wide text-ink-2">
                <th className="px-5 py-3">Utilizador</th>
                <th className="px-3 py-3">Área</th>
                <th className="px-3 py-3">Plano</th>
                <th className="px-3 py-3">Papel</th>
                <th className="px-3 py-3">Último acesso</th>
                <th className="px-3 py-3">Entrou</th>
                <th className="px-5 py-3 text-right">Acções</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((u) => {
                const isMe = u.id === meId;
                const isPro = u.plan !== "free";
                const isAdmin = u.role === "admin";
                const expanded = expandedUser === u.id;
                return [
                  <tr key={u.id} className="border-b border-border/60">
                    <td className="px-5 py-3">
                      <p className="flex flex-wrap items-center gap-1.5 font-bold">
                        {u.name || "Sem nome"}
                        <button onClick={() => void copyText(userCode(u.id), "Código copiado")} title="Copiar código" className="tnum rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-2 transition hover:text-primary">
                          {userCode(u.id)}
                        </button>
                        {isMe && <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-extrabold text-primary">Tu</span>}
                        {u.email && !u.emailConfirmed && (
                          <span className="rounded-md bg-bad/10 px-1.5 py-0.5 text-[10px] font-extrabold text-bad">Email por confirmar</span>
                        )}
                      </p>
                      <p className="truncate text-xs text-ink-2">
                        {u.email ?? "—"}
                        <span className="tnum"> · {u.postsCount} publ. · {u.brandsCount} marcas · {u.projectsCount} proj.</span>
                      </p>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{u.sector ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold capitalize", isPro ? "bg-primary-soft text-primary" : "bg-surface-2 text-ink-2")}>
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-extrabold", isAdmin ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink-2")}>
                        {isAdmin ? "Admin" : "Utilizador"}
                      </span>
                    </td>
                    <td className="tnum px-3 py-3 text-ink-2">{u.lastSignInAt ? relativeTime(u.lastSignInAt) : "—"}</td>
                    <td className="tnum px-3 py-3 text-ink-2">{formatDate(u.created_at)}</td>
                    <td className="px-5 py-3">
                      {confirmUser === u.id ? (
                        <span className="flex items-center justify-end gap-1.5">
                          <span className="text-[11px] font-bold text-bad">Eliminar conta?</span>
                          <button disabled={busy === u.id} onClick={() => void act("/api/admin/users", { action: "delete-user", userId: u.id }, "Utilizador eliminado", u.id)} className={cn(btnSm, "bg-bad text-white")}>
                            {busy === u.id ? "…" : "Eliminar mesmo"}
                          </button>
                          <button onClick={() => setConfirmUser(null)} className={cn(btnSm, "border border-border text-ink-2")}>
                            Não
                          </button>
                        </span>
                      ) : (
                        <span className="flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            disabled={busy === u.id}
                            onClick={() => void act("/api/admin/users", { action: "set-plan", userId: u.id, plan: isPro ? "free" : "pro" }, isPro ? "Plano removido (free)" : "Plano PRO activado", u.id)}
                            className={cn(btnSm, isPro ? "border border-border text-ink-2 hover:text-ink" : "bg-primary text-white hover:opacity-90")}
                          >
                            <IconZap size={12} /> {isPro ? "Remover PRO" : "Activar PRO"}
                          </button>
                          <button
                            disabled={busy === u.id || (isMe && isAdmin)}
                            title={isMe && isAdmin ? "Não podes remover o teu próprio papel" : undefined}
                            onClick={() => void act("/api/admin/users", { action: "set-role", userId: u.id, role: isAdmin ? "user" : "admin" }, isAdmin ? "Papel de administrador removido" : "Novo administrador nomeado", u.id)}
                            className={cn(btnSm, "border border-border text-ink-2 hover:text-ink")}
                          >
                            <IconShield size={12} /> {isAdmin ? "Remover admin" : "Tornar admin"}
                          </button>
                          {!isMe && (
                            <button onClick={() => setConfirmUser(u.id)} aria-label={`Eliminar ${u.name || u.email || "utilizador"}`} className={cn(btnSm, "text-bad hover:bg-bad/10")}>
                              <IconTrash size={13} />
                            </button>
                          )}
                          <button
                            onClick={() => setExpandedUser(expanded ? null : u.id)}
                            aria-expanded={expanded}
                            aria-label={expanded ? "Fechar detalhes" : "Ver detalhes do utilizador"}
                            className={cn(btnSm, "border border-border text-ink-2 hover:text-ink")}
                          >
                            <IconChevronDown size={13} className={cn("transition-transform", expanded && "rotate-180")} />
                            Detalhes
                          </button>
                        </span>
                      )}
                    </td>
                  </tr>,
                  ...(expanded
                    ? [
                        <tr key={`${u.id}-detail`} className="border-b border-border/60">
                          <td colSpan={7} className="p-0">
                            <UserDetail u={u} sectors={sectors} busy={busy} act={act} recovery={recovery} onRecovery={makeRecovery} onCopy={copyText} />
                          </td>
                        </tr>,
                      ]
                    : []),
                ];
              })}
              {visibleUsers.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-ink-2">
                    Nenhum utilizador corresponde à pesquisa/filtros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border px-5 py-3 text-[11px] text-ink-2">
          Pesquisa por nome, email, código AS-…, UUID ou área. Em <b>Detalhes</b>: perfil completo, contagens, edição de nome/área/plano e apoio (confirmar email e link de recuperação).
        </p>
      </div>

      {/* ——— templates do catálogo ——— */}
      <div id="admin-templates" className="card scroll-mt-24 overflow-hidden">
        <SectionHeader
          icon={<IconGrid size={15} />}
          title="Templates do catálogo"
          right={
            <div className="relative">
              <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-2" />
              <input
                value={templateQuery}
                onChange={(e) => setTemplateQuery(e.target.value)}
                placeholder="Nome, categoria, tag…"
                aria-label="Pesquisar template"
                className="h-9 w-40 rounded-xl border border-border bg-bg pl-8 pr-3 text-sm outline-none focus:border-primary sm:w-52"
              />
            </div>
          }
        />
        <div className="space-y-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <select value={tplStateFilter} onChange={(e) => setTplStateFilter(e.target.value)} className={filterSel} aria-label="Filtrar templates por estado">
              <option value="all">Visíveis + ocultos</option>
              <option value="active">Visíveis aos utilizadores</option>
              <option value="inactive">Ocultos</option>
            </select>
            <select value={tplPremiumFilter} onChange={(e) => setTplPremiumFilter(e.target.value)} className={filterSel} aria-label="Filtrar templates por preço">
              <option value="all">Grátis + PRO</option>
              <option value="free">Grátis</option>
              <option value="pro">PRO</option>
            </select>
            <select value={tplSort} onChange={(e) => setTplSort(e.target.value)} className={filterSel} aria-label="Ordenar templates">
              <option value="recent">Mais recentes</option>
              <option value="oldest">Mais antigos</option>
              <option value="name">Nome (A–Z)</option>
            </select>
            <span className="tnum ml-auto text-xs font-bold text-ink-2">{visibleTemplates.length} de {templates.length} templates</span>
            {tplFiltersActive && (
              <button
                onClick={() => {
                  setTemplateQuery("");
                  setTplStateFilter("all");
                  setTplPremiumFilter("all");
                }}
                className="text-xs font-extrabold text-primary hover:underline"
              >
                Limpar filtros
              </button>
            )}
          </div>

          <form onSubmit={createTemplate} className="space-y-3 rounded-2xl border border-border bg-surface-2/50 p-4">
            <p className="text-sm font-extrabold">Novo template a partir de uma publicação</p>
            <p className="text-xs leading-relaxed text-ink-2">
              O desenho (elementos e páginas) é copiado para o catálogo oficial. A categoria é livre — podes criar templates para qualquer mercado.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Publicação base</span>
                <select value={newPostId} onChange={(e) => setNewPostId(e.target.value)} className="input w-full">
                  {postsForCreate.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Nome no catálogo</span>
                <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex.: Promoção de fds" className="input w-full" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Categoria / mercado</span>
                <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)} list="admin-template-cats" className="input w-full" placeholder="Promoções, Restaurantes, Beleza…" />
                <datalist id="admin-template-cats">
                  {TEMPLATE_CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </label>
              <label className="block space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Tags (separadas por vírgula)</span>
                <input value={newTags} onChange={(e) => setNewTags(e.target.value)} placeholder="roupa, sale, promoção" className="input w-full" />
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Descrição (opcional)</span>
                <input value={newDescription} onChange={(e) => setNewDescription(e.target.value)} placeholder="Texto curto que aparece com o template…" className="input w-full" />
              </label>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={newPremium} onChange={(e) => setNewPremium(e.target.checked)} className="h-4 w-4 accent-primary" />
                Template pago (PRO)
              </label>
              <button type="submit" disabled={busy === "create-template" || !newPostId} className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50">
                <IconCheck size={15} /> {busy === "create-template" ? "A criar…" : "Criar template"}
              </button>
            </div>
          </form>

          <ul className="divide-y divide-border">
            {visibleTemplates.map((t) => {
              const expanded = expandedTemplate === t.id;
              return (
                <li key={t.id} className="py-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <TemplateThumb id={t.id} name={t.name} width={t.width} height={t.height} />
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="flex flex-wrap items-center gap-1.5 px-2 text-sm font-bold">
                        {t.name}
                        {t.owner_id === null ? (
                          <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-extrabold text-primary">Oficial</span>
                        ) : (
                          <span className="tnum rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-2">{userCode(t.owner_id)}</span>
                        )}
                        {!t.active && <span className="rounded-md bg-bad/10 px-1.5 py-0.5 text-[10px] font-extrabold text-bad">Oculto</span>}
                      </p>
                      <p className="tnum truncate px-2 text-xs text-ink-2">
                        {t.category} · {t.width}×{t.height}
                        {t.format ? ` · ${t.format}` : ""} · {formatDate(t.created_at)}
                        {t.tags.length ? ` · ${t.tags.join(", ")}` : ""}
                      </p>
                    </div>
                    <Link href={`/admin/templates/${t.id}`} className={cn(btnSm, "h-9 bg-primary px-3 text-white hover:opacity-90")} title="Abrir o editor completo deste template">
                      <IconPencil size={13} /> Editar desenho
                    </Link>
                    <button disabled={busy === t.id} onClick={() => void act("/api/admin/templates", { action: "set-active", id: t.id, active: !t.active }, t.active ? "Template ocultado aos utilizadores" : "Template visível aos utilizadores", t.id)} className={cn(btnSm, "h-9", t.active ? "bg-ok/15 text-ok" : "border border-border text-ink-2")}>
                      {t.active ? "Activo" : "Inactivo"}
                    </button>
                    <button disabled={busy === t.id} onClick={() => void act("/api/admin/templates", { action: "set-premium", id: t.id, premium: !t.premium }, t.premium ? "Template agora grátis" : "Template agora PRO", t.id)} className={cn(btnSm, "h-9", t.premium ? "bg-primary-soft text-primary" : "border border-border text-ink-2")}>
                      <IconZap size={12} /> {t.premium ? "PRO" : "Grátis"}
                    </button>
                    <button disabled={busy === t.id} onClick={() => void act("/api/admin/templates", { action: "duplicate", id: t.id }, "Cópia criada (inactiva) — activa-a quando estiver pronta", t.id)} aria-label={`Duplicar template ${t.name}`} title="Duplicar como nova versão inactiva" className={cn(btnSm, "h-9 border border-border text-ink-2 hover:text-ink")}>
                      <IconCopy size={13} />
                    </button>
                    {confirmTemplate === t.id ? (
                      <span className="flex items-center gap-1.5">
                        <button disabled={busy === t.id} onClick={() => { setConfirmTemplate(null); void act("/api/admin/templates", { action: "delete", id: t.id }, "Template apagado", t.id); }} className={cn(btnSm, "h-9 bg-bad text-white")}>
                          Apagar mesmo
                        </button>
                        <button onClick={() => setConfirmTemplate(null)} className={cn(btnSm, "h-9 border border-border text-ink-2")}>
                          Não
                        </button>
                      </span>
                    ) : (
                      <button onClick={() => setConfirmTemplate(t.id)} aria-label={`Apagar template ${t.name}`} className={cn(btnSm, "h-9 text-bad hover:bg-bad/10")}>
                        <IconTrash size={13} />
                      </button>
                    )}
                    <button onClick={() => setExpandedTemplate(expanded ? null : t.id)} aria-expanded={expanded} className={cn(btnSm, "h-9 border border-border text-ink-2 hover:text-ink")}>
                      <IconChevronDown size={13} className={cn("transition-transform", expanded && "rotate-180")} /> Editar
                    </button>
                  </div>
                  {expanded && (
                    <div className="mt-3">
                      <TemplateEditPanel t={t} postsForCreate={postsForCreate} busy={busy} act={act} />
                    </div>
                  )}
                </li>
              );
            })}
            {visibleTemplates.length === 0 && (
              <li className="py-8 text-center text-sm text-ink-2">Nenhum template corresponde à pesquisa/filtros.</li>
            )}
          </ul>
          <p className="text-[11px] leading-relaxed text-ink-2">
            <b>Editar desenho</b> abre o editor completo directamente neste template (guardado automático incluído). Em <b>Editar</b> mudas nome, categoria, descrição e tags, ou substituis o desenho a partir de uma publicação. Duplicar cria uma cópia inactiva para nova versão.
          </p>
        </div>
      </div>

      {/* ——— actividade recente ——— */}
      <div id="admin-actividade" className="card scroll-mt-24 overflow-hidden">
        <SectionHeader icon={<IconClock size={15} />} title="Actividade recente" />
        <div className="grid gap-0 md:grid-cols-3 md:divide-x md:divide-border">
          <div className="p-5">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Últimos registos</p>
            <ul className="space-y-2 text-[13px]">
              {users.slice(0, 5).map((u) => (
                <li key={u.id} className="min-w-0">
                  <button
                    onClick={() => {
                      setUserQuery(userCode(u.id));
                      document.getElementById("admin-utilizadores")?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className="block w-full truncate text-left font-bold hover:text-primary"
                    title="Pesquisar este utilizador"
                  >
                    {u.name || u.email || userCode(u.id)}
                  </button>
                  <p className="tnum truncate text-xs text-ink-2">{userCode(u.id)} · {formatDate(u.created_at)} · {u.plan}</p>
                </li>
              ))}
              {users.length === 0 && <li className="text-ink-2">Sem registos.</li>}
            </ul>
          </div>
          <div className="border-t border-border p-5 md:border-t-0">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Publicações editadas</p>
            <ul className="space-y-2 text-[13px]">
              {recentPosts.slice(0, 5).map((p) => (
                <li key={p.id} className="min-w-0">
                  <p className="truncate font-bold">{p.title}</p>
                  <p className="tnum truncate text-xs text-ink-2">{p.ownerLabel} · {relativeTime(p.updated_at)}</p>
                </li>
              ))}
              {recentPosts.length === 0 && <li className="text-ink-2">Sem publicações.</li>}
            </ul>
          </div>
          <div className="border-t border-border p-5 md:border-t-0">
            <p className="mb-2.5 text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Templates recentes</p>
            <ul className="space-y-2 text-[13px]">
              {recentTemplates.map((t) => (
                <li key={t.id} className="min-w-0">
                  <Link href={`/admin/templates/${t.id}`} className="block truncate font-bold hover:text-primary">
                    {t.name}
                  </Link>
                  <p className="tnum truncate text-xs text-ink-2">{t.category} · {formatDate(t.created_at)}{t.active ? "" : " · oculto"}</p>
                </li>
              ))}
              {recentTemplates.length === 0 && <li className="text-ink-2">Sem templates.</li>}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
