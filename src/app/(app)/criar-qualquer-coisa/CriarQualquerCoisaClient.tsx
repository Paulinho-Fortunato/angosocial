"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconArrowRight, IconCheck } from "@/components/icons";
import { cn } from "@/lib/utils";
import { buildStarter, STARTERS, type StarterKind } from "@/lib/content-tools";
import { ToolCards } from "@/components/tools/ToolCards";
import { formatDate } from "@/lib/utils";
import type { Brand, Post } from "@/lib/types";

const GLYPH: Record<StarterKind, React.ReactNode> = {
  post: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="2" />
      <path d="M8 10h8M8 14h5" strokeLinecap="round" />
    </svg>
  ),
  flyer: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <path d="M6 3h9l4 4v14H6z" strokeLinejoin="round" />
      <path d="M15 3v4h4" />
      <path d="M9 12h7M9 16h5" strokeLinecap="round" />
    </svg>
  ),
  curriculo: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 4h6v16" strokeLinejoin="round" />
      <circle cx="6" cy="8.5" r="1.4" />
      <path d="M12 9h6M12 13h6M12 17h4" strokeLinecap="round" />
    </svg>
  ),
  convite: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="2" />
      <path d="M3 10l9 5 9-5" strokeLinejoin="round" />
    </svg>
  ),
  catalogo: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="4" width="8" height="7" rx="1.5" />
      <rect x="13" y="4" width="8" height="7" rx="1.5" />
      <rect x="3" y="13" width="8" height="7" rx="1.5" />
      <rect x="13" y="13" width="8" height="7" rx="1.5" />
    </svg>
  ),
  apresentacao: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} aria-hidden="true">
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M12 16v4M8 20h8" strokeLinecap="round" />
    </svg>
  ),
};

export function CriarQualquerCoisaClient() {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandId, setBrandId] = useState("");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [posts, setPosts] = useState<Pick<Post, "id" | "title" | "updated_at">[]>([]);
  const [postId, setPostId] = useState<string>("");
  const [lastCreated, setLastCreated] = useState<string | null>(null);

  useEffect(() => {
    supabase
      .from("brands")
      .select("*")
      .order("created_at")
      .then(({ data }) => {
        const rows = (data ?? []) as Brand[];
        setBrands(rows);
        setBrandId(rows[0]?.id ?? "");
      });
    supabase
      .from("posts")
      .select("id, title, updated_at")
      .order("updated_at", { ascending: false })
      .limit(30)
      .then(({ data }) => {
        const rows = (data ?? []) as Pick<Post, "id" | "title" | "updated_at">[];
        setPosts(rows);
        setPostId((cur) => cur || rows[0]?.id || "");
      });
  }, [supabase]);

  const brand = brands.find((b) => b.id === brandId) ?? null;

  async function create(kind: StarterKind, label: string) {
    setBusy(kind);
    const pages = buildStarter(kind, { brand, title });
    const spec = STARTERS.find((s) => s.kind === kind)!;
    const { data, error } = await supabase
      .from("posts")
      .insert({
        title: title.trim() ? `${title.trim()} · ${label}` : `Sem título · ${label}`,
        format: spec.format,
        width: spec.w,
        height: spec.h,
        canvas: { ...pages[0], version: 1 },
        pages: pages.map((p) => ({ ...p, version: 1 })),
        status: "rascunho",
        caption: "",
      })
      .select("id")
      .single();
    setBusy(null);
    if (error || !data) {
      toast.push("Não foi possível criar. Tenta outra vez.", "error");
      return;
    }
    setLastCreated(String(data.id));
    setPosts((prev) => [
      { id: String(data.id), title: title.trim() ? `${title.trim()} · ${label}` : `Sem título · ${label}`, updated_at: new Date().toISOString() },
      ...prev,
    ]);
    setPostId(String(data.id));
    toast.push(`${label} criado — o editor abre com as medidas certas`);
    router.push(`/editor/${data.id}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Criar qualquer coisa</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-2">
          Diz o que queres produzir. O editor abre com as dimensões, a estrutura e as ferramentas adequadas — depois é só
          trocar textos, cores e imagens.
        </p>
      </div>

      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Título (opcional)</span>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Promoção de Agosto"
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Marca</span>
            <select
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              {brands.length === 0 && <option value="">Sem marca (usa o indigo padrão)</option>}
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="mt-2 text-xs text-ink-2">
          As cores da marca escolhida entram já aplicadas nos blocos, barras e assinaturas.
        </p>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {STARTERS.map((s) => (
          <Card key={s.kind} className="flex flex-col p-5">
            <div className="flex items-start gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-[12px] bg-primary-soft p-2.5 text-primary [&_svg]:h-full [&_svg]:w-full">
                {GLYPH[s.kind]}
              </div>
              <div className="min-w-0">
                <h2 className="text-[15px] font-extrabold">{s.label}</h2>
                <p className="tnum text-[11px] font-bold text-ink-2">
                  {s.w}×{s.h} · {s.pages} página{s.pages === 1 ? "" : "s"}
                </p>
              </div>
            </div>
            <p className="mt-3 text-[13px] font-semibold text-ink-2">{s.blurb}</p>
            <ul className="mt-2 flex-1 space-y-1">
              {s.contains.map((c) => (
                <li key={c} className="flex items-start gap-1.5 text-xs text-ink-2">
                  <IconCheck width={12} height={12} className="mt-0.5 shrink-0 text-primary" />
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[11px] text-ink-2">
              Ferramentas: {s.tools.join(" · ")}
            </p>
            <Button
              className={cn("mt-4 w-full")}
              size="md"
              disabled={busy !== null}
              onClick={() => create(s.kind, s.label)}
            >
              {busy === s.kind ? "A criar…" : "Começar"}
              {busy !== s.kind && <IconArrowRight width={15} height={15} />}
            </Button>
          </Card>
        ))}
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Ferramentas, no mesmo sítio</h2>
            <p className="text-sm text-ink-2">
              Escolhe a publicação de trabalho — a que acabaste de criar aparece já seleccionada — e a ferramenta abre
              dentro do editor.
            </p>
          </div>
          <label className="min-w-[240px]">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Publicação</span>
            <select
              value={postId}
              onChange={(e) => {
                setPostId(e.target.value);
                setLastCreated(null);
              }}
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            >
              {posts.length === 0 && <option value="">Cria a primeira peça acima</option>}
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {formatDate(p.updated_at)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {lastCreated && (
          <p className="rounded-[10px] bg-primary-soft px-3 py-2 text-xs font-semibold text-primary">
            A peça que criaste agora está seleccionada — abre uma ferramenta para continuar.
          </p>
        )}
        <ToolCards postId={postId || null} compact />
      </section>

      <Card className="p-5">
        <h2 className="text-[15px] font-extrabold">O que acontece a seguir</h2>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
          Cada estrutura nasce em JSON (páginas, elementos, cores e efeitos separados), por isso podes voltar mais tarde e
          continuar a editar texto a texto. Usa o analisador para verificar contraste e margens, o gerador de legendas para o
          texto de acompanhamento e o redimensionamento inteligente para levar a mesma peça ao story ou ao feed.
        </p>
      </Card>
    </div>
  );
}
