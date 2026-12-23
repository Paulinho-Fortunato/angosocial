"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, Input } from "@/components/ui";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { IconArrowRight, IconPlus, IconSquare, IconType } from "@/components/icons";
import { cn, FORMATS } from "@/lib/utils";
import type { Template } from "@/lib/types";

const GROUPS: { social: "Instagram" | "Facebook" | "Outro"; keys: string[] }[] = [
  { social: "Instagram", keys: ["ig-square", "ig-portrait", "ig-story", "ig-reel", "ig-carousel", "ig-ad"] },
  { social: "Facebook", keys: ["fb-post", "fb-cover", "fb-profile", "fb-story", "fb-event", "fb-ad", "fb-banner"] },
];

function CriarFlow() {
  const router = useRouter();
  const params = useSearchParams();
  const urlFormat = params.get("format");
  const [format, setFormat] = useState<string | null>(
    urlFormat && FORMATS[urlFormat] ? urlFormat : null
  );
  const [custom, setCustom] = useState({ w: 1080, h: 1080 });
  const [templates, setTemplates] = useState<Template[]>([]);
  const [creating, setCreating] = useState<string | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("templates")
      .select("*")
      .eq("active", true)
      .order("created_at")
      .then(({ data }) => setTemplates((data ?? []) as Template[]));
  }, []);

  const activeFormat = format ? FORMATS[format] : null;

  async function create(canvas?: Template["data"], title?: string, tid?: string) {
    if (!format) return;
    const key = tid ?? "blank";
    setCreating(key);
    const f = FORMATS[format];
    const supabase = createClient();
    const { data, error } = await supabase
      .from("posts")
      .insert({
        title: title ?? `Nova publicação — ${f.short}`,
        format,
        width: format === "custom" ? custom.w : f.w,
        height: format === "custom" ? custom.h : f.h,
        canvas: canvas ?? { bg: "#FFFFFF", elements: [] },
        pages: canvas?.pages?.length ? canvas.pages : [canvas ?? { bg: "#FFFFFF", elements: [] }],
        status: "rascunho",
      })
      .select("id")
      .single();
    setCreating(null);
    if (error || !data) return;
    router.push(`/editor/${data.id}`);
  }

  const compatible = useMemo(() => {
    if (!activeFormat) return [];
    const ratio = activeFormat.w / activeFormat.h;
    return templates.filter((t) => {
      const r = t.width / t.height;
      return Math.abs(r - ratio) < 0.08 || t.format === format;
    });
  }, [templates, activeFormat, format]);

  return (
    <div className="space-y-7 max-w-5xl">
      <div>
        <h1 className="display text-2xl md:text-[2rem] font-extrabold">
          {format ? "Escolhe um template" : "Escolher o formato"}
        </h1>
        <p className="text-sm text-ink-2 mt-1">
          {format
            ? `${activeFormat?.label} · ${format === "custom" ? `${custom.w}×${custom.h}` : `${activeFormat?.w} × ${activeFormat?.h}`} — ou começa em branco.`
            : "Escolhe a rede e o formato. Adaptamos o design para cada medida."}
        </p>
      </div>

      {!format && (
        <div className="space-y-8">
          {GROUPS.map((g) => (
            <section key={g.social}>
              <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-ink-2 mb-3">
                {g.social}
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {g.keys.map((k) => {
                  const f = FORMATS[k];
                  const portrait = f.h > f.w;
                  return (
                    <button
                      key={k}
                      onClick={() => setFormat(k)}
                      className="card p-4 text-left hover:border-primary/60 hover:shadow-[0_0_0_1px_var(--primary)] transition-all group"
                    >
                      <span
                        className={cn(
                          "block bg-surface-2 border border-border rounded-md mb-3 mx-auto group-hover:border-primary/40",
                          portrait ? "w-8 h-12" : f.h === f.w ? "w-11 h-11" : "w-14 h-8"
                        )}
                      />
                      <p className="text-sm font-bold leading-tight">{f.label}</p>
                      <p className="text-[11px] text-ink-2 tnum mt-0.5">
                        {f.w} × {f.h}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">Não é uma publicação?</p>
              <p className="text-xs text-ink-2">
                Flyer, currículo, convite, catálogo ou apresentação — o editor abre com as medidas e a estrutura certas.
              </p>
            </div>
            <Button size="sm" variant="secondary" href="/criar-qualquer-coisa">
              Criar qualquer coisa <IconArrowRight width={14} height={14} />
            </Button>
          </Card>

          <section>
            <h2 className="text-[13px] font-bold uppercase tracking-[0.14em] text-ink-2 mb-3">
              Personalizado
            </h2>
            <Card className="p-4 flex flex-wrap items-end gap-4 max-w-md">
              <div className="w-28">
                <Input
                  label="Largura"
                  name="w"
                  type="number"
                  min={64}
                  max={4096}
                  value={custom.w}
                  onChange={(e) => setCustom((c) => ({ ...c, w: +e.target.value }))}
                  className="tnum"
                />
              </div>
              <span className="text-ink-2 font-bold pb-2.5">×</span>
              <div className="w-28">
                <Input
                  label="Altura"
                  name="h"
                  type="number"
                  min={64}
                  max={4096}
                  value={custom.h}
                  onChange={(e) => setCustom((c) => ({ ...c, h: +e.target.value }))}
                  className="tnum"
                />
              </div>
              <Button
                variant="secondary"
                className="mb-0.5"
                onClick={() => setFormat("custom")}
                disabled={custom.w < 64 || custom.h < 64}
              >
                Usar medidas
              </Button>
            </Card>
          </section>
        </div>
      )}

      {format && (
        <div className="space-y-5">
          <button
            onClick={() => setFormat(null)}
            className="text-sm font-bold text-ink-2 hover:text-ink inline-flex items-center gap-1.5"
          >
            <IconArrowRight width={15} height={15} className="rotate-180" /> Trocar formato
          </button>

          <button
            onClick={() => create(undefined, undefined, "blank")}
            disabled={!!creating}
            className="w-full card p-5 flex items-center gap-4 text-left hover:border-primary/60 transition-all disabled:opacity-60"
          >
            <span className="w-12 h-12 rounded-xl bg-primary-soft text-primary grid place-items-center shrink-0">
              <IconPlus />
            </span>
            <span className="flex-1">
              <span className="block font-bold">Começar em branco</span>
              <span className="block text-sm text-ink-2">
                Canvas vazio com as medidas {format === "custom" ? `${custom.w}×${custom.h}` : `${activeFormat?.w}×${activeFormat?.h}`}
              </span>
            </span>
            {creating === "blank" && (
              <span className="text-xs font-bold text-primary">A criar…</span>
            )}
          </button>

          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            {compatible.map((t) => (
              <div key={t.id} className="card overflow-hidden group">
                <CanvasRenderer doc={t.data} width={t.width} height={t.height} />
                <div className="p-3.5">
                  <p className="text-sm font-bold">{t.name}</p>
                  <p className="text-xs text-ink-2 mt-0.5">{t.category}</p>
                  <Button
                    size="sm"
                    className="w-full mt-3"
                    disabled={!!creating}
                    onClick={() => create(t.data, t.name, t.id)}
                  >
                    {creating === t.id ? "A criar…" : "Usar template"}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {compatible.length === 0 && (
            <Card className="p-8 text-center text-sm text-ink-2">
              Ainda não há templates para este formato —{" "}
              <button onClick={() => create(undefined, undefined, "blank")} className="text-primary font-bold hover:underline">
                começa em branco
              </button>
              .
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function CriarPage() {
  return (
    <Suspense>
      <CriarFlow />
    </Suspense>
  );
}

