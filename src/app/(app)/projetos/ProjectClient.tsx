"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { STATUS_META, formatDate, cn } from "@/lib/utils";
import { useToast } from "@/components/toast";
import { IconPlus, IconFolder, IconChevronRight, IconCalendar, IconClock } from "@/components/icons";

type Project = {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  brands: { name: string; primary_color: string } | null;
};

type Counts = Record<string, { total: number; byStatus: Record<string, number>; next: string | null }>;

export function ProjectClient({ projects, postCounts }: { projects: Project[]; postCounts: Counts }) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);

  const create = async (fd: FormData) => {
    setSaving(true);
    const name = String(fd.get("name") || "").trim();
    if (!name) {
      setSaving(false);
      return;
    }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      setSaving(false);
      toast.push("Sessão expirada. Entra outra vez.", "error");
      return;
    }
    const { error } = await supabase.from("projects").insert({
      owner_id: user.id,
      name,
      description: String(fd.get("description") || "").trim() || null,
    });
    setSaving(false);
    if (error) {
      toast.push("Não foi possível criar o projeto. Tenta outra vez.", "error");
      return;
    }
    toast.push("Projeto criado");
    setCreating(false);
    router.refresh();
  };

  const total = projects.reduce((n, p) => n + (postCounts[p.id]?.total ?? 0), 0);

  return (
    <>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {projects.map((p) => {
          const c = postCounts[p.id] ?? { total: 0, byStatus: {}, next: null };
          const done = (c.byStatus.publicada ?? 0) + (c.byStatus.aprovada ?? 0);
          const pct = c.total ? Math.round(((c.byStatus.publicada ?? 0) / c.total) * 100) : 0;
          return (
            <Link
              key={p.id}
              href={`/conteudos?q=${encodeURIComponent(p.name)}`}
              className="card group space-y-4 p-5 transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-lift)]"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-11 w-11 place-items-center rounded-xl text-white shadow-sm"
                    style={{ backgroundColor: p.brands?.primary_color ?? "#4F46E5" }}
                  >
                    <IconFolder size={18} />
                  </span>
                  <div>
                    <p className="font-extrabold leading-tight">{p.name}</p>
                    <p className="text-xs text-muted-foreground">{p.brands?.name ?? "Sem marca"}</p>
                  </div>
                </div>
                <IconChevronRight size={18} className="text-muted-foreground opacity-0 transition group-hover:opacity-100" />
              </div>

              {p.description && <p className="line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}

              {/* ledger progress row */}
              <div className="ruled space-y-2 rounded-xl border border-border bg-[var(--surface-2)]/60 p-3">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="tnum text-muted-foreground">{c.total} publicações · {done} prontas</span>
                  <span className="tnum text-primary">{pct}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-border">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(c.byStatus).map(([s, n]) => (
                    <span key={s} className="tnum rounded-full bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground">
                      {STATUS_META[s as keyof typeof STATUS_META]?.label ?? s} {n}
                    </span>
                  ))}
                </div>
              </div>

              {c.next && (
                <p className="tnum flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <IconClock size={13} />
                  Próxima: {formatDate(c.next)}
                </p>
              )}
            </Link>
          );
        })}

        <button
          onClick={() => setCreating(true)}
          className="grid min-h-56 place-items-center rounded-[var(--radius-card)] border-2 border-dashed border-border p-6 text-center transition hover:border-primary hover:bg-primary/5"
        >
          <div className="space-y-2 text-muted-foreground">
            <span className="mx-auto grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
              <IconPlus size={20} />
            </span>
            <p className="text-sm font-extrabold text-foreground">Novo projeto</p>
            <p className="text-xs">Agrupa publicações por campanha.</p>
          </div>
        </button>
      </div>

      {creating && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" onClick={() => setCreating(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); create(new FormData(e.currentTarget)); }}
            className="card w-full max-w-md space-y-4"
          >
            <h2 className="text-lg font-extrabold">Novo projeto</h2>
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Nome</span>
              <input name="name" required className="input w-full" placeholder="Ex.: Campanha de Carnaval" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Descrição</span>
              <textarea name="description" rows={3} className="input h-auto w-full py-2.5" placeholder="Objetivo da campanha…" />
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setCreating(false)} className="h-10 rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground">
                Cancelar
              </button>
              <button type="submit" disabled={saving} className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-60">
                {saving ? "A criar…" : "Criar projeto"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
