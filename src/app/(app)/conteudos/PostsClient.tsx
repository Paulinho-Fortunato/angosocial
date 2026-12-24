"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Stamp, EmptyState } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/toast";
import { STATUS_META, cn } from "@/lib/utils";
import type { CanvasDoc } from "@/lib/types";
import { IconClock, IconGrid, IconLayers, IconList, IconSearch, IconSend, IconTrash } from "@/components/icons";
import { publishPostNow } from "@/lib/publish";

type PostRow = {
  id: string;
  title: string | null;
  format: string;
  status: string;
  canvas: CanvasDoc | never;
  pages?: CanvasDoc[] | null;
  scheduled_at: string | null;
  updated_at: string | null;
  brand_id: string | null;
  project_id: string | null;
  caption: string | null;
  hashtags: string | null;
  alt_text: string | null;
  width: number;
  height: number;
  publish_error: string | null;
  published_at: string | null;
  brands: { name: string } | null;
  projects: { name: string } | null;
};

const STATUS_FILTERS = ["todos", "rascunho", "em_revisao", "aprovada", "agendada", "publicada", "rejeitada"] as const;

export function PostsClient({
  posts,
  brands,
  projects,
}: {
  posts: PostRow[];
  brands: { id: string; name: string; primary_color: string }[];
  projects: { id: string; name: string }[];
  userId: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const params = useSearchParams();
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [deletedIds, setDeletedIds] = useState<ReadonlySet<string>>(new Set());
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [q, setQ] = useState(() => params.get("q") ?? "");

  // a lista visível deriva das props menos as apagadas nesta sessão
  const items = posts.filter((p) => !deletedIds.has(p.id));

  async function deletePost(id: string) {
    setDeletingId(id);
    const { error } = await supabase.from("posts").delete().eq("id", id);
    setDeletingId(null);
    setConfirmId(null);
    if (error) {
      toast.push("Não foi possível apagar esta publicação.", "error");
      return;
    }
    setDeletedIds((v) => new Set(v).add(id));
    toast.push("Publicação apagada");
  }

  /** Publica já no Instagram: renderiza as páginas guardadas, guarda as
   *  imagens públicas e pede a publicação (token só no servidor). */
  async function publishPost(p: PostRow) {
    if (publishingId) return;
    setPublishingId(p.id);
    try {
      toast.push("A preparar e publicar no Instagram…");
      await publishPostNow(p);
      toast.push("Publicado no Instagram ✓");
      router.refresh();
    } catch (err) {
      toast.push((err as Error).message, "error");
      router.refresh();
    } finally {
      setPublishingId(null);
    }
  }
  const [status, setStatus] = useState<(typeof STATUS_FILTERS)[number]>("todos");

  // a pesquisa do topbar chega por ?q= — mantém o campo em sincronia com a URL
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setQ(params.get("q") ?? ""));
    return () => window.cancelAnimationFrame(frame);
  }, [params]);
  const [brandId, setBrandId] = useState("");
  const [projectId, setProjectId] = useState("");
  const [view, setView] = useState<"grade" | "lista">("grade");
  const [onlyMine, setOnlyMine] = useState(false);

  const filtered = useMemo(() => {
    return items.filter((p) => {
      if (status !== "todos" && p.status !== status) return false;
      if (brandId && p.brand_id !== brandId) return false;
      if (projectId && p.project_id !== projectId) return false;
      if (q && !`${p.title} ${p.caption ?? ""} ${p.hashtags ?? ""}`.toLowerCase().includes(q.toLowerCase())) return false;
      return true;
    });
  }, [items, status, brandId, projectId, q]);

  return (
    <>
      {/* filtros */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar título, legenda, hashtag…"
            className="h-10 w-64 rounded-xl border border-border bg-card pl-9 pr-3 text-sm outline-none focus:border-primary"
          />
        </div>
        <select
          value={brandId}
          onChange={(e) => setBrandId(e.target.value)}
          className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:border-primary"
        >
          <option value="">Todas as marcas</option>
          {brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-10 rounded-xl border border-border bg-card px-3 text-sm outline-none focus:border-primary"
        >
          <option value="">Todos os projetos</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <button
          onClick={() => setOnlyMine((v) => !v)}
          className={cn(
            "h-10 rounded-xl border px-3 text-sm font-semibold transition",
            onlyMine ? "border-primary bg-primary/10 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          Só meus
        </button>

        <div className="ml-auto flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          <button
            onClick={() => setView("grade")}
            aria-label="Vista em grade"
            className={cn("grid h-8 w-8 place-items-center rounded-lg", view === "grade" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <IconGrid size={16} />
          </button>
          <button
            onClick={() => setView("lista")}
            aria-label="Vista em lista"
            className={cn("grid h-8 w-8 place-items-center rounded-lg", view === "lista" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            <IconList size={16} />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-bold transition",
              status === s ? "bg-primary text-primary-foreground" : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            {s === "todos" ? "Todos" : STATUS_META[s as keyof typeof STATUS_META].label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Sem publicações aqui"
          text="Nada corresponde a estes filtros. Ajusta a pesquisa ou cria uma publicação nova."
          action={
            <Link href="/criar" className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:opacity-90">
              Criar publicação
            </Link>
          }
        />
      ) : view === "grade" ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => (
            <Link key={p.id} href={`/editor/${p.id}`} className="card group overflow-hidden p-0 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]">
              <div className="canvas-cq relative aspect-square overflow-hidden bg-[var(--surface-2)]">
                <CanvasRenderer doc={p.canvas as CanvasDoc} className="h-full w-full" />
                <div className="absolute left-2 top-2">
                  <Stamp kind={p.status} small />
                </div>
                {!!p.pages?.length && p.pages.length > 1 && (
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-ink/70 px-1.5 py-0.5 text-[9px] font-bold text-bg tnum">
                    <IconLayers size={9} /> {p.pages.length}
                  </span>
                )}
                {/* apagar (dentro do Link do card: parar a navegação) */}
                <div className="absolute bottom-2 right-2 flex items-center gap-1">
                  {confirmId === p.id ? (
                    <>
                      <button
                        type="button"
                        disabled={deletingId === p.id}
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); void deletePost(p.id); }}
                        className="rounded-lg bg-bad px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow disabled:opacity-60"
                      >
                        {deletingId === p.id ? "A apagar…" : "Apagar mesmo"}
                      </button>
                      <button
                        type="button"
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmId(null); }}
                        className="rounded-lg bg-surface px-2.5 py-1.5 text-[11px] font-extrabold text-ink shadow ring-1 ring-border"
                      >
                        Não
                      </button>
                    </>
                  ) : (
                    <>
                    <button
                      type="button"
                      disabled={publishingId === p.id}
                      aria-label={`Publicar ${p.title || "publicação"} no Instagram`}
                      title="Publicar no Instagram"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); void publishPost(p); }}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-surface/90 text-ink-2 shadow ring-1 ring-border transition hover:text-primary disabled:opacity-60"
                    >
                      <IconSend size={14} className={publishingId === p.id ? "animate-pulse" : undefined} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Apagar ${p.title || "publicação"}`}
                      title="Apagar publicação"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); setConfirmId(p.id); }}
                      className="grid h-8 w-8 place-items-center rounded-lg bg-surface/90 text-ink-2 shadow ring-1 ring-border transition hover:text-bad"
                    >
                      <IconTrash size={14} />
                    </button>
                    </>
                  )}
                </div>
              </div>
              <div className="space-y-1 p-3">
                <p className="truncate text-sm font-bold">{p.title || "Sem título"}</p>
                <p className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{p.brands?.name ?? "—"}</span>
                  <span className="flex items-center gap-1">
                    <IconClock size={12} />
                    {p.scheduled_at
                      ? new Date(p.scheduled_at).toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })
                      : p.updated_at
                        ? new Date(p.updated_at).toLocaleDateString("pt-PT", { day: "2-digit", month: "short" })
                        : ""}
                  </span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-card)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs font-bold uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">Título</th>
                <th className="px-4 py-3">Marca</th>
                <th className="px-4 py-3">Projeto</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Agendada</th>
                <th className="px-4 py-3 text-right">Acções</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((p) => (
                <tr
                  key={p.id}
                  onClick={() => router.push(`/editor/${p.id}`)}
                  className="cursor-pointer border-b border-border/60 transition last:border-0 hover:bg-[var(--surface-2)]"
                >
                  <td className="px-4 py-3 font-semibold">
                    {p.title || "Sem título"}
                    {p.publish_error && (
                      <span className="block max-w-[260px] truncate text-[11px] font-semibold text-bad" title={p.publish_error}>
                        Publicação falhou: {p.publish_error}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{p.brands?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{p.projects?.name ?? "—"}</td>
                  <td className="px-4 py-3"><Stamp kind={p.status} small /></td>
                  <td className="tnum px-4 py-3 text-right text-muted-foreground">
                    {p.scheduled_at
                      ? new Date(p.scheduled_at).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    {confirmId === p.id ? (
                      <span className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingId === p.id}
                          onClick={() => void deletePost(p.id)}
                          className="rounded-lg bg-bad px-2.5 py-1.5 text-[11px] font-extrabold text-white disabled:opacity-60"
                        >
                          {deletingId === p.id ? "A apagar…" : "Apagar mesmo"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="rounded-lg border border-border px-2.5 py-1.5 text-[11px] font-extrabold text-ink-2 hover:text-ink"
                        >
                          Não
                        </button>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={publishingId === p.id}
                          aria-label={`Publicar ${p.title || "publicação"} no Instagram`}
                          title="Publicar no Instagram"
                          onClick={() => void publishPost(p)}
                          className="inline-grid h-8 w-8 place-items-center rounded-lg text-ink-2 transition hover:bg-primary/10 hover:text-primary disabled:opacity-60"
                        >
                          <IconSend size={15} className={publishingId === p.id ? "animate-pulse" : undefined} />
                        </button>
                        <button
                          type="button"
                          aria-label={`Apagar ${p.title || "publicação"}`}
                          title="Apagar publicação"
                          onClick={() => setConfirmId(p.id)}
                          className="inline-grid h-8 w-8 place-items-center rounded-lg text-ink-2 transition hover:bg-bad/10 hover:text-bad"
                        >
                          <IconTrash size={15} />
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
