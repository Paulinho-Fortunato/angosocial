"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Stamp } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn, formatDate } from "@/lib/utils";
import type { CanvasDoc } from "@/lib/types";
import { IconPlus, IconCheck, IconX, IconUsers, IconAlert, IconSend, IconShield } from "@/components/icons";

type Member = {
  id: string;
  project_id: string | null;
  user_id: string;
  role: string;
  created_at: string;
  project_name: string | null;
};
type PendingInvitation = {
  id: string;
  email: string;
  role: string;
  created_at: string;
  expires_at: string;
  project_name: string | null;
};

type Review = {
  id: string;
  title: string | null;
  status: string;
  updated_at: string;
  canvas: CanvasDoc;
  projects: { name: string } | null;
  brands: { name: string } | null;
};

type Decided = {
  id: string;
  title: string | null;
  status: string;
  updated_at: string;
  review_comment: string | null;
};

const ROLE_META: Record<string, { label: string; cls: string }> = {
  owner: { label: "Dono", cls: "bg-primary/10 text-primary" },
  admin: { label: "Administrador", cls: "bg-accent-soft text-accent" },
  editor: { label: "Editor", cls: "bg-ok/10 text-ok" },
  reviewer: { label: "Revisor", cls: "bg-warn/10 text-warn" },
  viewer: { label: "Espectador", cls: "bg-surface-2 text-muted-foreground" },
};

const AVATAR_COLORS = ["#4F46E5", "#FF6B4A", "#10B981", "#D97706", "#8B5CF6", "#1D3557"];

/** Cabeçalho de secção uniforme em todos os cartões desta página:
 * chip com ícone + título em caixa alta legível + acção à direita. */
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
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
        {icon}
      </span>
      <h3 className="text-[13px] font-extrabold uppercase tracking-widest text-ink">{title}</h3>
      {right && <div className="ml-auto">{right}</div>}
    </div>
  );
}

export function TeamClient({
  members,
  invitations,
  projects,
  reviews,
  decided,
}: {
  members: Member[];
  invitations: PendingInvitation[];
  projects: { id: string; name: string }[];
  reviews: Review[];
  decided: Decided[];
}) {
  const router = useRouter();
  const supabase = createClient();
  const toast = useToast();
  const [inviting, setInviting] = useState(false);
  const [generatedInvite, setGeneratedInvite] = useState<{ email: string; link: string } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [decideTarget, setDecideTarget] = useState<{ id: string; status: "aprovada" | "rejeitada" } | null>(null);
  const [comment, setComment] = useState("");

  const invite = async (fd: FormData) => {
    const email = String(fd.get("email") || "").trim();
    const role = String(fd.get("role") || "editor");
    const project_id = String(fd.get("project_id") || "") || null;
    if (!email) return;
    setBusy("invite");
    const response = await fetch("/api/team/invite", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, role, project_id }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(null);
    if (!response.ok) {
      toast.push(result.error || "Não foi possível enviar o convite.", "error");
      return;
    }
    setInviting(false);
    setGeneratedInvite({ email, link: result.action_link });
    toast.push("Link de convite criado. Copia-o e envia em privado.");
    router.refresh();
  };

  const cancelInvitation = async (id: string) => {
    setBusy(id);
    const response = await fetch(`/api/team/invitations/${id}`, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "cancel" }),
    });
    const result = await response.json().catch(() => ({}));
    setBusy(null);
    if (!response.ok) {
      toast.push(result.error || "Não foi possível cancelar o convite.", "error");
      return;
    }
    toast.push("Convite cancelado.");
    router.refresh();
  };

  const decide = (id: string, status: "aprovada" | "rejeitada") => {
    setDecideTarget({ id, status });
    setComment("");
  };

  async function confirmDecide() {
    if (!decideTarget) return;
    if (decideTarget.status === "rejeitada" && !comment.trim()) return;
    setBusy(decideTarget.id);
    const { error } = await supabase
      .from("posts")
      .update({
        status: decideTarget.status,
        review_comment: comment.trim() || null,
      })
      .eq("id", decideTarget.id);
    setBusy(null);
    if (error) {
      toast.push("Não foi possível registar a decisão. Tenta outra vez.", "error");
      return;
    }
    toast.push(
      decideTarget.status === "aprovada"
        ? "Publicação aprovada"
        : "Publicação rejeitada com comentário"
    );
    setDecideTarget(null);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-6">
        {/* membros */}
        <div className="overflow-hidden rounded-[var(--radius-card)] border border-border bg-card shadow-[var(--shadow-card)]">
          <SectionHeader
            icon={<IconUsers size={15} />}
            title="Membros"
            right={
              <button
                onClick={() => setInviting(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground transition hover:opacity-90"
              >
                <IconPlus size={14} /> Convidar
              </button>
            }
          />

          {members.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">
              Só tu por agora. Convida quem prepara e quem aprova as publicações.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {members.map((m, i) => {
                const role = ROLE_META[m.role] ?? ROLE_META.viewer;
                const initial = "M";
                return (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white"
                      style={{ backgroundColor: AVATAR_COLORS[i % AVATAR_COLORS.length] }}
                    >
                      {initial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">Membro da equipa</p>
                      <p className="text-xs text-muted-foreground">{m.project_name ?? "Todos os projetos"}</p>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-extrabold", role.cls)}>
                      {role.label}
                    </span>
                    <span className="tnum hidden text-xs text-muted-foreground sm:block">
                      {new Date(m.created_at).toLocaleDateString("pt-PT")}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {invitations.length > 0 && (
          <div className="card overflow-hidden">
            <SectionHeader
              icon={<IconSend size={15} />}
              title="Convites pendentes"
              right={
                <span className="tnum rounded-full bg-warn/15 px-2 py-0.5 text-[11px] font-extrabold text-warn">
                  {invitations.length}
                </span>
              }
            />
            <ul className="divide-y divide-border">
              {invitations.map((invite) => (
                <li key={invite.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{invite.email}</p>
                    <p className="text-xs text-muted-foreground">{invite.project_name ?? "Todos os projectos"} · {ROLE_META[invite.role]?.label ?? invite.role}</p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-bold", new Date(invite.expires_at) <= new Date() ? "bg-bad/10 text-bad" : "bg-warn/10 text-warn")}>
                    {new Date(invite.expires_at) <= new Date() ? "Expirado" : "Pendente"}
                  </span>
                  <button type="button" onClick={() => cancelInvitation(invite.id)} disabled={busy === invite.id} className="rounded-lg px-2 py-1 text-xs font-bold text-bad hover:bg-bad/10 disabled:opacity-50" aria-label={`Cancelar convite para ${invite.email}`}>
                    {busy === invite.id ? "…" : "Cancelar"}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* permissões explicadas */}
        <div className="card overflow-hidden">
          <SectionHeader icon={<IconShield size={15} />} title="O que cada papel faz" />
          <ul className="space-y-2 p-5 text-sm text-muted-foreground">
            <li><b className="text-foreground">Editor</b> — cria e edita publicações, envia para revisão.</li>
            <li><b className="text-foreground">Revisor</b> — aprova ou rejeita com comentário.</li>
            <li><b className="text-foreground">Administrador</b> — tudo, incluindo marcas e projeto.</li>
            <li><b className="text-foreground">Espectador</b> — vê e descarrega, não edita.</li>
          </ul>
        </div>
      </div>

      <div className="space-y-6">
      {/* fila de aprovação */}
      <div className="card h-fit overflow-hidden">
        <SectionHeader
          icon={<IconAlert size={15} />}
          title="Fila de aprovação"
          right={
            reviews.length > 0 ? (
              <span className="tnum rounded-full bg-accent px-2 py-0.5 text-[11px] font-extrabold text-white">
                {reviews.length}
              </span>
            ) : undefined
          }
        />
        <div className="space-y-4 p-5">

        {reviews.length === 0 ? (
          <div className="ruled rounded-xl border border-border p-5 text-center text-sm text-muted-foreground">
            Nada à espera de revisão. Tudo aprovado — bom trabalho.
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => (
              <div key={r.id} className="space-y-2.5 rounded-xl border border-border p-3">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/editor/${r.id}`} className="truncate text-sm font-bold hover:text-primary">
                    {r.title ?? "Sem título"}
                  </Link>
                  <Stamp kind={r.status} small />
                </div>
                <div className="canvas-cq aspect-square overflow-hidden rounded-lg border border-border">
                  <CanvasRenderer doc={r.canvas} className="h-full w-full" />
                </div>
                <p className="text-xs text-muted-foreground">
                  {r.brands?.name ?? "—"} · {r.projects?.name ?? "—"} ·{" "}
                  {new Date(r.updated_at).toLocaleDateString("pt-PT")}
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => decide(r.id, "aprovada")}
                    disabled={busy === r.id}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-ok text-xs font-extrabold text-white transition hover:opacity-90 disabled:opacity-60"
                  >
                    <IconCheck size={14} /> Aprovar
                  </button>
                  <button
                    onClick={() => decide(r.id, "rejeitada")}
                    disabled={busy === r.id}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl border border-bad text-xs font-extrabold text-bad transition hover:bg-bad hover:text-white disabled:opacity-60"
                  >
                    <IconX size={14} /> Rejeitar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      {/* decididas recentes */}
      <div className="card overflow-hidden">
        <SectionHeader icon={<IconCheck size={15} />} title="Decididas recentes" />
        <div className="space-y-3 p-5">
        {decided.length === 0 ? (
          <p className="text-sm text-muted-foreground">Ainda sem decisões registadas.</p>
        ) : (
          <div className="space-y-2">
            {decided.map((d) => (
              <Link
                key={d.id}
                href={`/editor/${d.id}`}
                className="block space-y-1 rounded-xl border border-border p-3 transition hover:border-primary"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-bold">{d.title ?? "Sem título"}</span>
                  <Stamp kind={d.status} small />
                </div>
                {d.review_comment && (
                  <p className="text-xs italic text-muted-foreground">“{d.review_comment}”</p>
                )}
                <p className="tnum text-[11px] text-muted-foreground">
                  {formatDate(d.updated_at)}
                </p>
              </Link>
            ))}
          </div>
        )}
        </div>
      </div>
      </div>

      {/* modal de decisão (aprovar / rejeitar com comentário) */}
      {decideTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" onClick={() => setDecideTarget(null)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              confirmDecide();
            }}
            className="card w-full max-w-md space-y-4"
          >
            <h2 className="text-lg font-extrabold">
              {decideTarget.status === "aprovada" ? "Aprovar publicação" : "Rejeitar publicação"}
            </h2>
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Comentário {decideTarget.status === "rejeitada" ? "(obrigatório)" : "(opcional)"}
              </span>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                required={decideTarget.status === "rejeitada"}
                placeholder={
                  decideTarget.status === "rejeitada"
                    ? "Explica o que corrigir — a equipa vê este comentário."
                    : "Ex.: ficou perfeito para o sábado."
                }
                className="input h-auto w-full py-2.5"
              />
            </label>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDecideTarget(null)}
                className="h-10 rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground transition hover:text-foreground"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={
                  busy === decideTarget.id ||
                  (decideTarget.status === "rejeitada" && !comment.trim())
                }
                className={cn(
                  "h-10 rounded-xl px-5 text-sm font-extrabold text-white transition disabled:opacity-60",
                  decideTarget.status === "aprovada" ? "bg-ok hover:opacity-90" : "bg-bad hover:opacity-90"
                )}
              >
                {busy === decideTarget.id
                  ? "A registar…"
                  : decideTarget.status === "aprovada"
                    ? "Aprovar"
                    : "Rejeitar"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* convite modal */}
      {inviting && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" onClick={() => setInviting(false)}>
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => { e.preventDefault(); invite(new FormData(e.currentTarget)); }}
            className="card w-full max-w-md space-y-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary-soft text-primary"><IconSend size={17} /></span>
              <h2 className="text-lg font-extrabold">Gerar link de convite</h2>
            </div>
            <p className="text-sm text-muted-foreground">O link activa a conta ao ser aberto, sem envio de código por email. É de uso único e expira conforme o prazo configurado no Supabase Auth. Partilha-o apenas em privado.</p>
            <label className="block space-y-1.5">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Email</span>
              <input name="email" type="email" required className="input w-full" placeholder="pessoa@exemplo.ao" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Papel</span>
                <select name="role" className="input w-full">
                  <option value="editor">Editor</option>
                  <option value="reviewer">Revisor</option>
                  <option value="admin">Administrador</option>
                  <option value="viewer">Espectador</option>
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Projeto</span>
                <select name="project_id" className="input w-full" required defaultValue="">
                  <option value="" disabled>Escolhe um projeto</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setInviting(false)} className="h-10 rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground">
                Cancelar
              </button>
              <button type="submit" disabled={busy === "invite"} className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground disabled:opacity-60">
                {busy === "invite" ? "A gerar…" : "Gerar link"}
              </button>
            </div>
          </form>
        </div>
      )}

      {generatedInvite && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/45 p-4" onClick={() => setGeneratedInvite(null)}>
          <section role="dialog" aria-modal="true" aria-labelledby="invite-link-title" onClick={(e) => e.stopPropagation()} className="card w-full max-w-lg space-y-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-ok/15 text-ok"><IconCheck size={17} /></span>
                <h2 id="invite-link-title" className="text-lg font-extrabold">Link pronto para partilhar</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">Para {generatedInvite.email}. Não publiques este link: quem o possuir pode aceitar o convite.</p>
            </div>
            <textarea readOnly rows={4} value={generatedInvite.link} className="input h-auto w-full break-all font-mono text-xs" aria-label="Link de convite" />
            <p className="text-xs text-muted-foreground">O link é de uso único; a validade segue a configuração de expiração do Supabase Auth.</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setGeneratedInvite(null)} className="h-10 rounded-xl border border-border px-4 text-sm font-bold text-muted-foreground">Fechar</button>
              <button type="button" onClick={async () => {
                try {
                  await navigator.clipboard.writeText(generatedInvite.link);
                  toast.push("Link copiado. Envia-o apenas ao destinatário.");
                } catch {
                  toast.push("Não foi possível copiar automaticamente. Selecciona e copia o link.", "error");
                }
              }} className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-primary-foreground">Copiar link</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
