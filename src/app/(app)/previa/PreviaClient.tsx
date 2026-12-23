"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Stamp } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { CanvasDoc } from "@/lib/types";
import { IconGrid, IconPlay, IconClock, IconHeart, IconMessage, IconSend, IconChevronLeft, IconChevronRight, IconLayers } from "@/components/icons";

type Brand = {
  id: string;
  name: string;
  tagline: string | null;
  primary_color: string;
  social: { instagram?: string; facebook?: string } | null;
};

type Post = {
  id: string;
  title: string | null;
  status: string;
  canvas: CanvasDoc;
  pages: CanvasDoc[] | null;
  format: string;
  caption: string | null;
  hashtags: string | null;
  scheduled_at: string | null;
  brand_id: string | null;
  brands: { name: string; primary_color: string; social: { instagram?: string } | null } | null;
};

export function PreviaClient({ brands, posts }: { brands: Brand[]; posts: Post[] }) {
  const [brandId, setBrandId] = useState<string>(brands[0]?.id ?? "");
  const [tab, setTab] = useState<"feed" | "stories">("feed");
  const [storyIndex, setStoryIndex] = useState(0);

  const brand = brands.find((b) => b.id === brandId) ?? brands[0];
  const items = useMemo(
    () => posts.filter((p) => !brandId || p.brand_id === brandId),
    [posts, brandId],
  );

  const stats = {
    posts: items.length + 132,
    followers: brand?.name.includes("Kota") ? "8.412" : "12,9 mil",
    following: 348,
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={brandId}
          onChange={(e) => setBrandId(e.target.value)}
          className="h-10 rounded-xl border border-border bg-card px-3 text-sm font-bold outline-none focus:border-primary"
        >
          {brands.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
        <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
          <button
            onClick={() => setTab("feed")}
            className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold", tab === "feed" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
          >
            <IconGrid size={14} /> Feed
          </button>
          <button
            onClick={() => setTab("stories")}
            className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold", tab === "stories" ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
          >
            <IconPlay size={14} /> Stories 9:16
          </button>
        </div>
        <Link href="/conteudos" className="ml-auto text-xs font-bold text-primary underline-offset-2 hover:underline">
          Gerir conteúdos →
        </Link>
      </div>

      {/* phone frame */}
      <div className="flex justify-center">
        <div className="w-full max-w-[400px] overflow-hidden rounded-[32px] border-[10px] border-[#172033] bg-white shadow-[var(--shadow-lift)] dark:bg-[#0c0d12]">
          {/* status bar */}
          <div className="flex items-center justify-between bg-white px-5 pb-1 pt-2 text-[11px] font-bold text-[#172033] dark:bg-[#0c0d12] dark:text-[#f2f4f8]">
            <span className="tnum">9:41</span>
            <span className="tnum opacity-60">5G ▮▮▮ 100%</span>
          </div>

          {tab === "feed" ? (
            <div className="max-h-[640px] overflow-y-auto bg-white dark:bg-[#0c0d12]">
              {/* header */}
              <div className="flex items-center justify-between px-4 py-2 text-[#172033] dark:text-[#f2f4f8]">
                <span className="text-base font-extrabold">{brand?.social?.instagram ?? brand?.name.toLowerCase().replace(/\s+/g, "")}</span>
                <span className="text-xl leading-none">⋯</span>
              </div>

              {/* profile */}
              <div className="flex items-center gap-6 px-4 pb-3 text-[#172033] dark:text-[#f2f4f8]">
                <div
                  className="grid h-20 w-20 place-items-center rounded-full p-[3px]"
                  style={{ background: `conic-gradient(${brand?.primary_color ?? "#4F46E5"}, #FF6B4A, ${brand?.primary_color ?? "#4F46E5"})` }}
                >
                  <div className="grid h-full w-full place-items-center rounded-full bg-white text-2xl font-extrabold text-[#172033] dark:bg-[#0c0d12] dark:text-white">
                    {brand?.name.charAt(0) ?? "A"}
                  </div>
                </div>
                <div className="flex flex-1 justify-around text-center">
                  {[
                    { n: stats.posts, l: "publicações" },
                    { n: stats.followers, l: "seguidores" },
                    { n: stats.following, l: "a seguir" },
                  ].map((s) => (
                    <div key={s.l}>
                      <div className="tnum text-base font-extrabold leading-tight">{s.n}</div>
                      <div className="text-[11px] opacity-60">{s.l}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="px-4 pb-3 text-xs text-[#172033] dark:text-[#f2f4f8]">
                <p className="font-extrabold">{brand?.name}</p>
                <p className="opacity-70">{brand?.tagline ?? "Publicações que fazem sentido."}</p>
                <p className="font-semibold text-[#3758f9]">linktr.ee/{brand?.name.toLowerCase().replace(/\s+/g, "")}</p>
              </div>

              {/* highlights */}
              <div className="flex gap-4 px-4 pb-3">
                {["Novidades", "Promoções", "Bastidores", "Clientes"].map((h, i) => (
                  <div key={h} className="text-center text-[10px] text-[#172033] dark:text-[#f2f4f8]">
                    <div
                      className="mb-1 grid h-14 w-14 place-items-center rounded-full border-2 border-white bg-[var(--surface-2)] text-lg font-extrabold shadow-inner dark:border-[#0c0d12]"
                      style={{ color: brand?.primary_color }}
                    >
                      {h.charAt(0)}
                    </div>
                    {h}
                  </div>
                ))}
              </div>

              {/* tabs */}
              <div className="grid grid-cols-3 border-b border-[#dbdbdb] text-center text-[11px] font-bold uppercase text-[#8e8e8e] dark:border-[#262836]">
                <span className="py-2.5 text-[#172033] dark:text-[#f2f4f8]">▦ Publicações</span>
                <span className="py-2.5">▶ Reels</span>
                <span className="py-2.5">◎ Marcações</span>
              </div>

              {/* grid */}
              <div className="grid grid-cols-3 gap-0.5 p-0.5">
                {items.slice(0, 12).map((p) => (
                  <Link key={p.id} href={`/editor/${p.id}`} className="relative aspect-square overflow-hidden bg-[var(--surface-2)]">
                    <CanvasRenderer doc={p.canvas} className="h-full w-full" />
                    {!!p.pages?.length && p.pages.length > 1 && (
                      <span className="absolute right-1.5 top-1.5 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white tnum">
                        <IconLayers size={9} /> {p.pages.length}
                      </span>
                    )}
                    {p.status === "agendada" && (
                      <span className="absolute inset-0 grid place-items-center bg-black/45 text-white">
                        <IconClock size={18} />
                      </span>
                    )}
                    {p.status === "publicada" && (
                      <span className="absolute bottom-1 right-1 flex items-center gap-1 rounded-full bg-black/55 px-1.5 py-0.5 text-[9px] font-bold text-white">
                        <IconHeart size={9} /> {(p.id.charCodeAt(19) % 9 + 2) * 17}
                      </span>
                    )}
                  </Link>
                ))}
                {items.length === 0 && (
                  <p className="col-span-3 p-6 text-center text-xs text-[#8e8e8e]">
                    Sem conteúdos aprovados para esta marca ainda.
                  </p>
                )}
              </div>

              {/* bottom nav */}
              <div className="mt-1 flex items-center justify-around border-t border-[#dbdbdb] py-2.5 text-lg dark:border-[#262836]">
                <span>⌂</span>
                <span>⌕</span>
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-[#172033] text-xs dark:border-white">＋</span>
                <span>♡</span>
                <div className="h-6 w-6 rounded-full bg-gradient-to-tr from-[#f09433] to-[#dc2743]" />
              </div>
            </div>
          ) : (
            /* story mode 9:16 */
            <div className="relative aspect-[9/16] max-h-[640px] overflow-hidden bg-[#172033]">
              {items.length === 0 ? (
                <div className="grid h-full place-items-center p-6 text-center text-sm text-white/70">
                  Sem stories aprovados — aprova publicações na Equipa para as ver aqui.
                </div>
              ) : (
                <>
                  <CanvasRenderer
                    doc={items[storyIndex % items.length].canvas}
                    className="absolute inset-0 h-full w-full"
                  />
                  {/* progress bars */}
                  <div className="absolute left-2 right-2 top-2 flex gap-1">
                    {items.map((_, i) => (
                      <span
                        key={i}
                        className={cn("h-0.5 flex-1 rounded-full", i <= storyIndex ? "bg-white" : "bg-white/30")}
                      />
                    ))}
                  </div>
                  {/* header */}
                  <div className="absolute left-3 right-3 top-6 flex items-center gap-2 text-white">
                    <span className="grid h-8 w-8 place-items-center rounded-full text-xs font-extrabold" style={{ backgroundColor: brand?.primary_color ?? "#4F46E5" }}>
                      {brand?.name.charAt(0)}
                    </span>
                    <span className="text-xs font-bold">{brand?.social?.instagram ?? brand?.name}</span>
                    <span className="text-xs opacity-70">2 h</span>
                  </div>
                  {/* tap zones */}
                  <button
                    aria-label="Story anterior"
                    onClick={() => setStoryIndex((i) => (i - 1 + items.length) % items.length)}
                    className="absolute inset-y-0 left-0 w-1/3"
                  />
                  <button
                    aria-label="Story seguinte"
                    onClick={() => setStoryIndex((i) => (i + 1) % items.length)}
                    className="absolute inset-y-0 right-0 w-1/3"
                  />
                  {/* caption chip */}
                  <div className="absolute bottom-14 left-3 right-3 rounded-xl bg-black/45 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm">
                    {items[storyIndex % items.length].title ?? "Sem título"}
                    {items[storyIndex % items.length].scheduled_at && (
                      <span className="tnum ml-2 opacity-70">
                        agendado {new Date(items[storyIndex % items.length].scheduled_at!).toLocaleString("pt-PT", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                      </span>
                    )}
                  </div>
                  {/* reply bar */}
                  <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2">
                    <span className="flex-1 rounded-full border border-white/50 px-4 py-2 text-xs text-white/80">Enviar mensagem</span>
                    <IconHeart size={20} className="text-white" />
                    <IconSend size={20} className="text-white" />
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Prévia aproximada da interface oficial — cores e tipografia do teu brand kit aplicadas ao canvas.
      </p>
    </>
  );
}
