"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { useToast } from "@/components/toast";
import { Button, EmptyState } from "@/components/ui";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { IconLayers, IconSearch, IconSparkle, IconStar } from "@/components/icons";
import { cn, TEMPLATE_CATEGORIES } from "@/lib/utils";
import type { Template } from "@/lib/types";

const PENDING_KEY = "angosocial:pendingTemplate";

function norm(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/stories/g, "story");
}

function canvasText(t: Template) {
  const pages = t.data?.pages?.length ? t.data.pages : t.data ? [t.data] : [];
  return pages
    .flatMap((pg) => pg.elements ?? [])
    .filter((e) => e.type === "text")
    .map((e) => e.text ?? "")
    .join(" ");
}

/** Palavras associadas a cada tipo de negócio do onboarding — usadas
 * para ordenar os templates mais relevantes para a área do utilizador. */
const SECTOR_KEYWORDS: Record<string, string[]> = {
  "Loja ou comércio": ["loja", "comercio", "roupa", "produto", "promocao", "sale", "oferta", "desconto"],
  "Restaurante ou café": ["restaurante", "cafe", "comida", "menu", "delivery", "sumo", "pizza", "hamburguer", "brunch"],
  "Salão ou beleza": ["beleza", "salao", "cabelo", "unha", "makeup", "maquiagem", "spa", "barbearia"],
  "Serviços profissionais": ["servico", "consultoria", "empresa", "profissional", "advocacia", "imobiliaria"],
  "Criador de conteúdo": ["criador", "influencer", "perfil", "apresentacao", "story", "conteudo"],
  "Agência de marketing": ["marketing", "agencia", "social media", "trafego", "branding"],
  "Marca pessoal": ["marca pessoal", "perfil", "apresentacao", "autor", "mentor"],
};

function queuePendingTemplate(id: string) {
  try {
    sessionStorage.setItem(PENDING_KEY, id);
  } catch {
    /* browser sem storage */
  }
}

/**
 * Canvas do cartão só é montado quando este se aproxima do ecrã
 * (IntersectionObserver, margem de 800px): a grelha pinta de imediato
 * caixas com a proporção/fundo reais em vez de construir ~35 canvases
 * de uma só vez — em telemóveis modestos isso era o atraso visível.
 */
function LazyCanvas({ t }: { t: Template }) {
  const ref = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      const raf = window.requestAnimationFrame(() => setShow(true));
      return () => window.cancelAnimationFrame(raf);
    }
    const ob = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShow(true);
          ob.disconnect();
        }
      },
      { rootMargin: "800px 0px" }
    );
    ob.observe(el);
    return () => ob.disconnect();
  }, []);

  return (
    <div ref={ref}>
      {show ? (
        <CanvasRenderer doc={t.data} width={t.width} height={t.height} />
      ) : (
        <div
          aria-hidden="true"
          className="w-full"
          style={{ aspectRatio: `${t.width} / ${t.height}`, background: t.data?.bg || "#ffffff" }}
        />
      )}
    </div>
  );
}

const TemplateCard = memo(function TemplateCard({
  t,
  isFav,
  isNew,
  userId,
  disabled,
  onFav,
  onUse,
}: {
  t: Template;
  isFav: boolean;
  isNew: boolean;
  userId: string | null;
  disabled: boolean;
  onFav: (t: Template) => Promise<void> | void;
  onUse: (t: Template) => void;
}) {
  return (
    <div className="group card overflow-hidden flex flex-col">
      <div className="relative">
        <LazyCanvas t={t} />
        <button
          onClick={() => onFav(t)}
          aria-label={isFav ? "Remover dos favoritos" : "Adicionar aos favoritos"}
          className={cn(
            "absolute top-2.5 right-2.5 w-8 h-8 rounded-full grid place-items-center border transition-all",
            isFav
              ? "bg-accent border-accent text-white"
              : "bg-surface/90 border-border text-ink-2 hover:text-accent"
          )}
        >
          <IconStar width={15} height={15} fill={isFav ? "currentColor" : "none"} />
        </button>
        {t.premium ? (
          <span className="absolute top-2.5 left-2.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-md bg-ink text-bg">
            Premium
          </span>
        ) : (
          <span className="absolute top-2.5 left-2.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-1 rounded-md bg-ok/15 text-ok border border-ok/40">
            Grátis
          </span>
        )}
        {!!t.data.pages?.length && (
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 rounded-md bg-ink/85 px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider text-bg tnum">
            <IconLayers size={11} /> {t.data.pages.length} páginas
          </span>
        )}
      </div>
      <div className="p-3.5 flex flex-col flex-1">
        <p className="text-sm font-bold leading-tight">{t.name}</p>
        <p className="flex flex-wrap items-center gap-1.5 text-xs text-ink-2 mt-0.5">
          <span>{t.category} · {t.width}×{t.height}</span>
          {isNew && (
            <span className="rounded bg-primary-soft px-1 py-px text-[9px] font-extrabold uppercase tracking-wider text-primary">
              Novo
            </span>
          )}
        </p>
        {t.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-snug text-ink-2">{t.description}</p>
        )}
        <div className="mt-3 pt-3 border-t border-border">
          <Button
            size="sm"
            className="w-full"
            disabled={disabled}
            onClick={() => onUse(t)}
          >
            {userId ? "Usar template" : "Criar conta grátis para usar"}
          </Button>
        </div>
      </div>
    </div>
  );
});

/**
 * Grelha de templates (cliente). Os dados chegam prontos do servidor
 * (page.tsx + cache do catálogo) — nada de fetch no browser ao montar,
 * por isso a galeria abre praticamente de imediato.
 */
export function TemplatesGrid({
  templates,
  favIds,
  userId,
  sector,
  loadError,
}: {
  templates: Template[];
  favIds: string[];
  userId: string | null;
  sector: string | null;
  loadError: boolean;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const toast = useToast();
  const [favs, setFavs] = useState<Set<string>>(() => new Set(favIds));
  const favsRef = useRef(favs);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState(params.get("categoria") ?? "");
  const [priceFilter, setPriceFilter] = useState<"all" | "free" | "pro">("all");
  const [pending, startTransition] = useTransition();
  const pendingHandled = useRef(false);

  useEffect(() => {
    favsRef.current = favs;
  }, [favs]);

  const cats = useMemo(() => {
    const present = new Set(templates.map((t) => t.category));
    // categorias oficiais primeiro; categorias de mercado criadas pelo
    // admin (ex.: "Restaurantes", "Beleza") também ganham filtro próprio
    const custom = [...present]
      .filter((c) => !TEMPLATE_CATEGORIES.includes(c))
      .sort((a, b) => a.localeCompare(b, "pt"));
    return [...TEMPLATE_CATEGORIES.filter((c) => present.has(c)), ...custom];
  }, [templates]);

  const counts = useMemo(
    () => ({
      all: templates.length,
      free: templates.filter((t) => !t.premium).length,
      pro: templates.filter((t) => t.premium).length,
    }),
    [templates]
  );

  // "Novo": criado dentro dos 30 dias seguintes ao template mais recente
  const latestCreatedTs = useMemo(
    () =>
      templates.reduce((max, t) => {
        const ts = Date.parse(t.created_at ?? "");
        return Number.isNaN(ts) ? max : Math.max(max, ts);
      }, 0),
    [templates]
  );
  const isNew = useCallback(
    (t: Template) => {
      if (!latestCreatedTs) return false;
      const ts = Date.parse(t.created_at ?? "");
      return !Number.isNaN(ts) && latestCreatedTs - ts < 30 * 86_400_000;
    },
    [latestCreatedTs]
  );

  // texto pesquisável de cada template, calculado uma vez — a pesquisa
  // por tecla não volta a varrer todos os elementos de todos os desenhos
  const searchText = useMemo(() => {
    const m = new Map<string, string>();
    for (const t of templates) {
      m.set(t.id, norm(`${t.name} ${t.category} ${(t.tags ?? []).join(" ")} ${canvasText(t)}`));
    }
    return m;
  }, [templates]);

  const filtered = useMemo(() => {
    const tokens = norm(q)
      .split(/\s+/)
      .filter(Boolean)
      .map((w) => (w === "stories" ? "story" : w));
    const sectorKeys = sector ? (SECTOR_KEYWORDS[sector] ?? []) : [];
    const scored = templates
      .filter(
        (t) =>
          (!cat || t.category === cat) &&
          (priceFilter === "all" || (priceFilter === "pro" ? t.premium : !t.premium))
      )
      .map((t) => {
        const hay = searchText.get(t.id) ?? "";
        const score = tokens.filter(
          (tok) => hay.includes(tok) || hay.includes(tok.replace(/s$/, ""))
        ).length;
        const sectorScore =
          sectorKeys.length && !tokens.length
            ? sectorKeys.filter((k) => hay.includes(norm(k))).length
            : 0;
        return { t, score, sectorScore };
      })
      .filter((x) => !tokens.length || x.score > 0);
    // Com pesquisa: melhores correspondências primeiro — "promoção roupa"
    // encontra a promoção genérica em vez de devolver zero.
    // Sem pesquisa: templates da área do utilizador primeiro.
    if (tokens.length) scored.sort((a, b) => b.score - a.score);
    else if (sectorKeys.length) scored.sort((a, b) => b.sectorScore - a.sectorScore);
    return scored.map((x) => x.t);
  }, [templates, searchText, q, cat, priceFilter, sector]);

  const toggleFav = useCallback(
    async (t: Template) => {
      if (!userId) {
        queuePendingTemplate(t.id);
        toast.push("Cria uma conta gratuita para guardares favoritos. Este template fica guardado para abrir após o registo.");
        router.push("/registo");
        return;
      }
      const has = favsRef.current.has(t.id);
      const apply = (fav: boolean) =>
        setFavs((prev) => {
          const n = new Set(prev);
          if (fav) n.add(t.id);
          else n.delete(t.id);
          return n;
        });
      apply(!has);
      const { error } = has
        ? await supabase.from("favorites").delete().match({ user_id: userId, template_id: t.id })
        : await supabase.from("favorites").insert({ user_id: userId, template_id: t.id });
      if (error) {
        // reverte a actualização optimista
        apply(has);
        toast.push("Não foi possível actualizar os favoritos.", "error");
      }
    },
    [supabase, userId, toast, router]
  );

  const createFromTemplate = useCallback(
    (t: Template) => {
      if (!userId) {
        queuePendingTemplate(t.id);
        router.push("/registo");
        return;
      }
      startTransition(async () => {
        const pages = t.data.pages?.length ? t.data.pages : [t.data];
        const { data, error } = await supabase
          .from("posts")
          .insert({
            title: t.name,
            format: t.format,
            width: t.width,
            height: t.height,
            canvas: pages[0],
            pages,
            status: "rascunho",
          })
          .select("id")
          .single();
        if (error || !data) return;
        router.push(`/editor/${data.id}`);
      });
    },
    [supabase, userId, router]
  );

  // Modelo escolhido antes do registo (galeria pública / homepage):
  // fica guardado no browser e abre no editor logo após a sessão existir.
  useEffect(() => {
    const fromParam = params.get("template");
    if (fromParam && !userId) queuePendingTemplate(fromParam);
  }, [params, userId]);

  useEffect(() => {
    if (pendingHandled.current || !userId) return;
    let pid: string | null = null;
    try {
      pid = sessionStorage.getItem(PENDING_KEY);
    } catch {
      /* sem storage */
    }
    if (!pid) pid = params.get("template");
    if (!pid) return;
    const t = templates.find((x) => x.id === pid);
    if (!t) return;
    pendingHandled.current = true;
    try {
      sessionStorage.removeItem(PENDING_KEY);
    } catch {
      /* sem storage */
    }
    createFromTemplate(t);
  }, [userId, templates, params, createFromTemplate]);

  return (
    <div className="space-y-6">
      {!userId && (
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 font-extrabold">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="" className="w-8 h-8" />
            AngoSocial
          </Link>
          <Link href="/" className="text-sm font-bold text-ink-2 hover:text-ink transition-colors">
            ← Voltar ao site
          </Link>
        </div>
      )}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="display text-2xl md:text-[2rem] font-extrabold">Templates</h1>
          <p className="text-sm text-ink-2 mt-1 tnum">
            {`${filtered.length} de ${templates.length} modelos editáveis`}
          </p>
          {sector && !q && (
            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-[11px] font-bold text-primary">
              <IconSparkle width={12} height={12} /> Ordenado para a tua área: {sector}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 h-10 px-3.5 rounded-[10px] border border-border bg-surface w-full sm:w-72 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all">
          <IconSearch width={16} height={16} className="text-ink-2" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Pesquisar templates… (ex.: promoção, sumo, story)"
            aria-label="Pesquisar templates"
            className="bg-transparent text-sm w-full outline-none placeholder:text-ink-2/70"
          />
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        <button
          onClick={() => setCat("")}
          className={cn(
            "px-3.5 py-1.5 rounded-full text-[13px] font-bold border whitespace-nowrap transition-colors",
            !cat ? "bg-ink text-bg border-ink" : "border-border bg-surface text-ink-2 hover:text-ink"
          )}
        >
          Tudo
        </button>
        {cats.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-[13px] font-bold border whitespace-nowrap transition-colors",
              cat === c ? "bg-ink text-bg border-ink" : "border-border bg-surface text-ink-2 hover:text-ink"
            )}
          >
            {c}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2 -mt-2">
        <span className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Preço:</span>
        {(
          [
            ["all", "Todos"],
            ["free", "Grátis"],
            ["pro", "PRO"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setPriceFilter(key)}
            aria-pressed={priceFilter === key}
            className={cn(
              "px-3 py-1 rounded-full text-xs font-bold border whitespace-nowrap transition-colors",
              priceFilter === key
                ? "bg-primary text-white border-primary"
                : "border-border bg-surface text-ink-2 hover:text-ink",
            )}
          >
            {label}
            <span className="tnum ml-1 opacity-70">{counts[key]}</span>
          </button>
        ))}
        {priceFilter !== "all" && (
          <button onClick={() => setPriceFilter("all")} className="text-xs font-extrabold text-primary hover:underline">
            Limpar
          </button>
        )}
      </div>
      <p className="sm:hidden -mt-2 text-[11px] text-ink-2">Desliza para ver todas as categorias →</p>

      {loadError && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4 border-bad/40">
          <p className="text-sm font-semibold text-bad">
            Não foi possível carregar os templates — verifica a ligação e tenta outra vez.
          </p>
          <Button size="sm" variant="secondary" onClick={() => window.location.reload()}>
            Tentar outra vez
          </Button>
        </div>
      )}

      {!userId && (
        <div className="card flex flex-wrap items-center justify-between gap-3 p-4 bg-primary-soft border-primary/25">
          <div className="flex items-center gap-3">
            <span className="stamp text-primary">Galeria pública</span>
            <p className="text-sm text-ink-2">
              Pré-visualização da biblioteca. Inicia sessão para editar, guardar e exportar templates.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => router.push("/login")}>
              Entrar
            </Button>
            <Button size="sm" onClick={() => router.push("/registo")}>
              Criar conta grátis
            </Button>
          </div>
        </div>
      )}

      {!loadError && filtered.length === 0 && (
        <EmptyState
          icon={<IconSearch width={28} height={28} />}
          title="Sem resultados"
          text="Nenhum template corresponde à pesquisa. Tenta outra palavra ou limpa os filtros."
          action={
            <div className="flex flex-col items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => {
                  setQ("");
                  setCat("");
                  setPriceFilter("all");
                }}
              >
                Limpar filtros
              </Button>
              {cats.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1.5">
                  <span className="text-xs text-ink-2 w-full">Ou experimenta uma categoria:</span>
                  {cats.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setQ("");
                        setCat(c);
                      }}
                      className="px-3 py-1 rounded-full text-xs font-bold border border-border bg-surface text-ink-2 transition-colors hover:border-primary hover:text-ink"
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </div>
          }
        />
      )}

      <div className="grid grid-cols-1 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((t) => (
          <TemplateCard
            key={t.id}
            t={t}
            isFav={favs.has(t.id)}
            isNew={isNew(t)}
            userId={userId}
            disabled={pending}
            onFav={toggleFav}
            onUse={createFromTemplate}
          />
        ))}
      </div>

      {!userId && (
        <p className="text-xs text-ink-2 flex items-center gap-1.5 justify-center pt-1">
          Cria uma conta gratuita para guardar favoritos e usar qualquer template.
        </p>
      )}
      {filtered.length > 0 && (
        <p className="text-xs text-ink-2 flex items-center gap-1.5 justify-center pt-2">
          <IconSparkle width={13} height={13} />
          Pré-visualização dos templates disponíveis para começares um design.
        </p>
      )}
    </div>
  );
}
