"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import { ToolCards } from "@/components/tools/ToolCards";
import type { Brand, Post } from "@/lib/types";

export function FerramentasClient() {
  const supabase = useMemo(() => createClient(), []);
  const [posts, setPosts] = useState<Pick<Post, "id" | "title" | "format" | "updated_at">[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [postId, setPostId] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from("posts")
      .select("id, title, format, updated_at")
      .order("updated_at", { ascending: false })
      .limit(40)
      .then(({ data }) => {
        const rows = (data ?? []) as Pick<Post, "id" | "title" | "format" | "updated_at">[];
        setPosts(rows);
        setPostId(rows[0]?.id ?? "");
        setLoading(false);
      });
    supabase
      .from("brands")
      .select("*")
      .order("created_at")
      .then(({ data }) => setBrands((data ?? []) as Brand[]));
  }, [supabase]);

  const active = posts.find((p) => p.id === postId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Ferramentas</h1>
          <p className="text-sm text-ink-2">
            Analisa, escreve, adapta e gera conteúdo. As ferramentas abrem dentro do editor, com o projecto já carregado.
          </p>
        </div>
        <Button href="/criar-qualquer-coisa" size="md">
          Criar qualquer coisa
        </Button>
      </div>

      <Card className="p-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="min-w-[260px] flex-1">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">
              Publicação de trabalho
            </span>
            <select
              value={postId}
              onChange={(e) => setPostId(e.target.value)}
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
              disabled={loading || posts.length === 0}
            >
              {posts.length === 0 && <option value="">Sem publicações — cria uma primeiro</option>}
              {posts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} · {formatDate(p.updated_at)}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            {active ? (
              <>
                <Button href={`/editor/${active.id}`} variant="secondary" size="md">
                  Abrir no editor
                </Button>
                <Button href={`/editor/${active.id}?ferramenta=analisador`} size="md">
                  Analisar agora
                </Button>
              </>
            ) : (
              <Button href="/criar" size="md">
                Criar publicação
              </Button>
            )}
          </div>
        </div>
        {brands.length > 0 && (
          <p className="mt-2 text-xs text-ink-2">
            As ferramentas usam as cores da marca activa no editor
            {brands[0]?.name ? ` («${brands[0].name}»)` : ""}.
          </p>
        )}
      </Card>

      <ToolCards postId={active?.id ?? null} />

      <div className="grid gap-3 md:grid-cols-3">
        {[
          { href: "/imagem", title: "Ferramentas de imagem", hint: "Remover fundo, redimensionar, nitidez e variações — no navegador." },
          { href: "/concorrentes", title: "Análise de concorrência", hint: "Registar concorrentes e comparar formatos e estratégias." },
          { href: "/ideias", title: "Gerador de ideias", hint: "Temas, datas angolanas e perguntas para a audiência." },
        ].map((c) => (
          <Link key={c.href} href={c.href} className="card p-4 transition hover:border-primary/50">
            <p className="text-[13px] font-extrabold">{c.title}</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-2">{c.hint}</p>
            <span className="mt-2 inline-block text-[11px] font-bold text-primary">Abrir →</span>
          </Link>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="text-[15px] font-extrabold">Como se ligam</h2>
        <ol className="mt-2 space-y-1.5 text-[13px] leading-relaxed text-ink-2">
          <li>
            <b className="text-ink">1.</b> O analisador lê o canvas e a legenda e diz-te o que está a enfraquecer o post.
          </li>
          <li>
            <b className="text-ink">2.</b> O gerador de legendas escreve três alternativas e aplica a escolhida.
          </li>
          <li>
            <b className="text-ink">3.</b> O criador de carrosséis e o de infográficos constroem páginas e gráficos já editáveis.
          </li>
          <li>
            <b className="text-ink">4.</b> O redimensionamento cria cópias para outros formatos sem perder o original.
          </li>
          <li>
            <b className="text-ink">5.</b> Tudo continua guardado em JSON: cada texto, imagem e elemento abre outra vez editável.
          </li>
        </ol>
      </Card>
    </div>
  );
}
