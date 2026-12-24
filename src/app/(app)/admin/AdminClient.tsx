"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/toast";
import {
  IconCheck,
  IconFile,
  IconFolder,
  IconGrid,
  IconSearch,
  IconSend,
  IconShield,
  IconTag,
  IconTrash,
  IconUsers,
  IconZap,
} from "@/components/icons";
import { cn, formatDate, TEMPLATE_CATEGORIES, userCode } from "@/lib/utils";

export type AdminUserRow = {
  id: string;
  name: string | null;
  email: string | null;
  plan: string;
  role: string;
  sector: string | null;
  created_at: string;
};

export type AdminTemplateRow = {
  id: string;
  name: string;
  category: string;
  active: boolean;
  premium: boolean;
  created_at: string;
};

export type AdminStats = {
  usersTotal: number;
  usersWithProfile: number;
  proUsers: number;
  admins: number;
  posts: number;
  templatesActive: number;
  templatesTotal: number;
  brands: number;
  projects: number;
  pendingInvites: number;
};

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
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

const btnSm =
  "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-bold transition disabled:opacity-50";

export function AdminClient({
  meId,
  stats,
  users,
  templates,
  postsForCreate,
}: {
  meId: string;
  stats: AdminStats;
  users: AdminUserRow[];
  templates: AdminTemplateRow[];
  postsForCreate: { id: string; title: string }[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [userQuery, setUserQuery] = useState("");
  const [confirmUser, setConfirmUser] = useState<string | null>(null);
  const [confirmTemplate, setConfirmTemplate] = useState<string | null>(null);
  const [newPostId, setNewPostId] = useState(postsForCreate[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [newCategory, setNewCategory] = useState("Promoções");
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

  const visibleUsers = users.filter((u) => {
    if (!userQuery.trim()) return true;
    const q = userQuery.trim().toLowerCase();
    return (
      (u.name ?? "").toLowerCase().includes(q) ||
      (u.email ?? "").toLowerCase().includes(q) ||
      userCode(u.id).toLowerCase().includes(q)
    );
  });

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
        tags: newTags.split(",").map((t) => t.trim()).filter(Boolean),
        premium: newPremium,
      },
      "Template criado e publicado no catálogo",
      "create-template",
    );
    if (ok) {
      setNewName("");
      setNewTags("");
    }
  }

  const statCards = [
    { label: "Utilizadores", value: stats.usersTotal, icon: <IconUsers size={16} /> },
    { label: "Com perfil", value: stats.usersWithProfile, icon: <IconFile size={16} /> },
    { label: "Planos pagos", value: stats.proUsers, icon: <IconZap size={16} /> },
    { label: "Administradores", value: stats.admins, icon: <IconShield size={16} /> },
    { label: "Publicações", value: stats.posts, icon: <IconFile size={16} /> },
    { label: "Templates activos", value: `${stats.templatesActive}/${stats.templatesTotal}`, icon: <IconGrid size={16} /> },
    { label: "Marcas", value: stats.brands, icon: <IconTag size={16} /> },
    { label: "Projectos", value: stats.projects, icon: <IconFolder size={16} /> },
    { label: "Convites pendentes", value: stats.pendingInvites, icon: <IconSend size={16} /> },
  ];

  return (
    <div className="space-y-6">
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

      {/* utilizadores */}
      <div className="card overflow-hidden">
        <SectionHeader
          icon={<IconUsers size={15} />}
          title="Utilizadores"
          right={
            <div className="relative hidden sm:block">
              <IconSearch size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-2" />
              <input
                value={userQuery}
                onChange={(e) => setUserQuery(e.target.value)}
                placeholder="Nome, email ou AS-…"
                aria-label="Pesquisar utilizador"
                className="h-9 w-52 rounded-xl border border-border bg-bg pl-8 pr-3 text-sm outline-none focus:border-primary"
              />
            </div>
          }
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-[11px] font-extrabold uppercase tracking-wide text-ink-2">
                <th className="px-5 py-3">Utilizador</th>
                <th className="px-3 py-3">Área</th>
                <th className="px-3 py-3">Plano</th>
                <th className="px-3 py-3">Papel</th>
                <th className="px-3 py-3">Entrou</th>
                <th className="px-5 py-3 text-right">Acções</th>
              </tr>
            </thead>
            <tbody>
              {visibleUsers.map((u) => {
                const isMe = u.id === meId;
                const isPro = u.plan !== "free";
                const isAdmin = u.role === "admin";
                return (
                  <tr key={u.id} className="border-b border-border/60 last:border-0">
                    <td className="px-5 py-3">
                      <p className="flex flex-wrap items-center gap-1.5 font-bold">
                        {u.name || "Sem nome"}
                        <span className="tnum rounded-md bg-surface-2 px-1.5 py-0.5 text-[10px] font-extrabold text-ink-2">
                          {userCode(u.id)}
                        </span>
                        {isMe && <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-[10px] font-extrabold text-primary">Tu</span>}
                      </p>
                      <p className="truncate text-xs text-ink-2">{u.email ?? "—"}</p>
                    </td>
                    <td className="px-3 py-3 text-ink-2">{u.sector ?? "—"}</td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-extrabold capitalize",
                          isPro ? "bg-primary-soft text-primary" : "bg-surface-2 text-ink-2",
                        )}
                      >
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[11px] font-extrabold",
                          isAdmin ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink-2",
                        )}
                      >
                        {isAdmin ? "Admin" : "Utilizador"}
                      </span>
                    </td>
                    <td className="tnum px-3 py-3 text-ink-2">{formatDate(u.created_at)}</td>
                    <td className="px-5 py-3">
                      {confirmUser === u.id ? (
                        <span className="flex items-center justify-end gap-1.5">
                          <span className="text-[11px] font-bold text-bad">Eliminar conta?</span>
                          <button
                            disabled={busy === u.id}
                            onClick={() => void act("/api/admin/users", { action: "delete-user", userId: u.id }, "Utilizador eliminado", u.id)}
                            className={cn(btnSm, "bg-bad text-white")}
                          >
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
                            onClick={() =>
                              void act(
                                "/api/admin/users",
                                { action: "set-plan", userId: u.id, plan: isPro ? "free" : "pro" },
                                isPro ? "Plano removido (free)" : "Plano PRO activado",
                                u.id,
                              )
                            }
                            className={cn(btnSm, isPro ? "border border-border text-ink-2 hover:text-ink" : "bg-primary text-white hover:opacity-90")}
                          >
                            <IconZap size={12} /> {isPro ? "Remover PRO" : "Activar PRO"}
                          </button>
                          <button
                            disabled={busy === u.id || (isMe && isAdmin)}
                            title={isMe && isAdmin ? "Não podes remover o teu próprio papel" : undefined}
                            onClick={() =>
                              void act(
                                "/api/admin/users",
                                { action: "set-role", userId: u.id, role: isAdmin ? "user" : "admin" },
                                isAdmin ? "Papel de administrador removido" : "Novo administrador nomeado",
                                u.id,
                              )
                            }
                            className={cn(btnSm, "border border-border text-ink-2 hover:text-ink")}
                          >
                            <IconShield size={12} /> {isAdmin ? "Remover admin" : "Tornar admin"}
                          </button>
                          {!isMe && (
                            <button
                              onClick={() => setConfirmUser(u.id)}
                              aria-label={`Eliminar ${u.name || u.email || "utilizador"}`}
                              className={cn(btnSm, "text-bad hover:bg-bad/10")}
                            >
                              <IconTrash size={13} />
                            </button>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {visibleUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-ink-2">
                    Nenhum utilizador corresponde à pesquisa.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="border-t border-border px-5 py-3 text-[11px] text-ink-2">
          Activar PRO marca o plano e uma subscrição activa para esse utilizador. Eliminar apaga o perfil e a conta de acesso.
        </p>
      </div>

      {/* templates do catálogo */}
      <div className="card overflow-hidden">
        <SectionHeader icon={<IconGrid size={15} />} title="Templates do catálogo" />
        <div className="space-y-5 p-5">
          <form onSubmit={createTemplate} className="space-y-3 rounded-2xl border border-border bg-surface-2/50 p-4">
            <p className="text-sm font-extrabold">Novo template a partir de uma publicação</p>
            <p className="text-xs leading-relaxed text-ink-2">
              Escolhe uma publicação existente: o desenho (elementos e páginas) é copiado para o
              catálogo oficial. A categoria é livre — podes criar templates para qualquer mercado.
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
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  list="admin-template-cats"
                  className="input w-full"
                  placeholder="Promoções, Restaurantes, Beleza…"
                />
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
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold">
                <input type="checkbox" checked={newPremium} onChange={(e) => setNewPremium(e.target.checked)} className="h-4 w-4 accent-primary" />
                Template pago (PRO)
              </label>
              <button
                type="submit"
                disabled={busy === "create-template" || !newPostId}
                className="ml-auto inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                <IconCheck size={15} /> {busy === "create-template" ? "A criar…" : "Criar template"}
              </button>
            </div>
          </form>

          <ul className="divide-y divide-border">
            {templates.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2.5 py-3">
                <div className="min-w-0 flex-1 basis-56">
                  <input
                    key={`${t.id}-name-${t.name}`}
                    defaultValue={t.name}
                    aria-label="Nome do template"
                    onBlur={(e) => {
                      const v = e.target.value.trim();
                      if (v && v !== t.name) void act("/api/admin/templates", { action: "update-meta", id: t.id, name: v }, "Nome actualizado", t.id);
                    }}
                    className="w-full rounded-lg bg-transparent px-2 py-1 text-sm font-bold outline-none transition hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-primary/20"
                  />
                  <div className="flex items-center gap-2 px-2">
                    <input
                      key={`${t.id}-cat-${t.category}`}
                      defaultValue={t.category}
                      aria-label="Categoria do template"
                      list="admin-template-cats"
                      onBlur={(e) => {
                        const v = e.target.value.trim();
                        if (v && v !== t.category) void act("/api/admin/templates", { action: "update-meta", id: t.id, category: v }, "Categoria actualizada", t.id);
                      }}
                      className="w-36 rounded-md bg-transparent py-0.5 text-xs text-ink-2 outline-none transition hover:bg-surface-2 focus:bg-surface-2 focus:ring-2 focus:ring-primary/20"
                    />
                    <span className="tnum text-[11px] text-ink-2">{formatDate(t.created_at)}</span>
                  </div>
                </div>
                <button
                  disabled={busy === t.id}
                  onClick={() => void act("/api/admin/templates", { action: "set-active", id: t.id, active: !t.active }, t.active ? "Template desactivado" : "Template activado", t.id)}
                  className={cn(btnSm, t.active ? "bg-ok/15 text-ok" : "border border-border text-ink-2")}
                >
                  {t.active ? "Activo" : "Inactivo"}
                </button>
                <button
                  disabled={busy === t.id}
                  onClick={() => void act("/api/admin/templates", { action: "set-premium", id: t.id, premium: !t.premium }, t.premium ? "Template agora grátis" : "Template agora PRO", t.id)}
                  className={cn(btnSm, t.premium ? "bg-primary-soft text-primary" : "border border-border text-ink-2")}
                >
                  <IconZap size={12} /> {t.premium ? "PRO" : "Grátis"}
                </button>
                {confirmTemplate === t.id ? (
                  <span className="flex items-center gap-1.5">
                    <button
                      disabled={busy === t.id}
                      onClick={() => { setConfirmTemplate(null); void act("/api/admin/templates", { action: "delete", id: t.id }, "Template apagado", t.id); }}
                      className={cn(btnSm, "bg-bad text-white")}
                    >
                      Apagar mesmo
                    </button>
                    <button onClick={() => setConfirmTemplate(null)} className={cn(btnSm, "border border-border text-ink-2")}>
                      Não
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => setConfirmTemplate(t.id)}
                    aria-label={`Apagar template ${t.name}`}
                    className={cn(btnSm, "text-bad hover:bg-bad/10")}
                  >
                    <IconTrash size={13} />
                  </button>
                )}
              </li>
            ))}
            {templates.length === 0 && (
              <li className="py-8 text-center text-sm text-ink-2">Ainda não há templates no catálogo.</li>
            )}
          </ul>
          <p className="text-[11px] leading-relaxed text-ink-2">
            Nome e categoria são editáveis directamente na lista (guardam ao sair do campo).
            Para mudar o desenho de um template, edita a publicação base no editor e cria uma
            nova versão a partir dela.
          </p>
        </div>
      </div>
    </div>
  );
}
