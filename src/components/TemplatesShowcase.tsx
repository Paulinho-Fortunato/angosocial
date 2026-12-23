"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Reveal } from "@/components/Reveal";
import { Button } from "@/components/ui";
import { IconArrowRight } from "@/components/icons";
import type { Template } from "@/lib/types";

const SHOWCASE_LIMIT = 8;

// Sem estas variáveis o cliente Supabase nem chega a ser criado — a
// galeria mostra o estado de erro em vez de rebentar (ver `loadError`).
const MISSING_CONFIG =
  !process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/**
 * Galeria da homepage ligada à biblioteca real: lê os templates activos
 * da tabela `templates` (a mesma fonte de /templates), em vez de cartões
 * estáticos de demonstração. Sem fallback disfarçado: se a consulta
 * falhar ou não houver modelos, o estado é mostrado explicitamente.
 */
export function TemplatesShowcase() {
  const [templates, setTemplates] = useState<Template[] | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const railRef = useRef<HTMLDivElement>(null);
  const loadError = fetchError || MISSING_CONFIG;

  useEffect(() => {
    // Cliente só no browser: criar durante o prerender da homepage
    // rebentava o build quando faltavam variáveis de ambiente.
    if (MISSING_CONFIG) return;
    const supabase = createClient();
    let alive = true;
    (async () => {
      const { data, error } = await supabase
        .from("templates")
        .select("*")
        .eq("active", true)
        .order("created_at")
        .limit(SHOWCASE_LIMIT);
      if (!alive) return;
      setFetchError(!!error);
      // Ignora linhas sem documento renderizável em vez de partir a galeria.
      setTemplates(
        ((data ?? []) as Template[]).filter(
          (t) => Array.isArray(t.data?.elements) && t.width > 0 && t.height > 0
        )
      );
    })();
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (loadError) {
    return (
      <div
        role="alert"
        className="mt-10 card flex flex-wrap items-center justify-between gap-3 p-4 border-bad/40"
      >
        <p className="text-sm font-semibold text-bad">
          Não foi possível carregar os templates — verifica a ligação e tenta outra vez.
        </p>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            setFetchError(false);
            setTemplates(null);
            setAttempt((n) => n + 1);
          }}
        >
          Tentar outra vez
        </Button>
      </div>
    );
  }

  if (templates === null) {
    return (
      <div aria-busy="true" className="mt-10 -mx-5 px-5 overflow-x-auto pb-4">
        <span className="sr-only" role="status">
          A carregar templates…
        </span>
        <div className="flex gap-4 w-max">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-[190px] sm:w-[220px] shrink-0 animate-pulse">
              <div className="rounded-[14px] overflow-hidden border border-border bg-surface">
                <div className="aspect-square bg-surface-2" />
                <div className="px-3.5 py-3 space-y-2">
                  <div className="h-3.5 bg-surface-2 rounded w-2/3" />
                  <div className="h-3 bg-surface-2 rounded w-1/3" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (templates.length === 0) {
    return (
      <p className="mt-10 card p-5 text-sm text-ink-2" role="status">
        Ainda não há templates publicados. Volta em breve — a biblioteca está a ser preparada.
      </p>
    );
  }

  return (
    <div className="relative">
      <div className="absolute -top-2 right-5 z-10 hidden md:flex gap-2">
        <button
          type="button"
          aria-label="Anterior"
          onClick={() => railRef.current?.scrollBy({ left: -480, behavior: "smooth" })}
          className="h-9 w-9 rounded-full border border-border bg-surface grid place-items-center text-ink-2 shadow-[var(--shadow-card)] transition-colors hover:border-primary hover:text-primary"
        >
          <IconArrowRight width={16} height={16} className="-scale-x-100" />
        </button>
        <button
          type="button"
          aria-label="Seguintes"
          onClick={() => railRef.current?.scrollBy({ left: 480, behavior: "smooth" })}
          className="h-9 w-9 rounded-full border border-border bg-surface grid place-items-center text-ink-2 shadow-[var(--shadow-card)] transition-colors hover:border-primary hover:text-primary"
        >
          <IconArrowRight width={16} height={16} />
        </button>
      </div>
      <div ref={railRef} className="mt-10 -mx-5 px-5 overflow-x-auto pb-4">
      <div className="flex gap-4 w-max">
        {templates.map((t, i) => (
          <Reveal key={t.id} delay={i * 70}>
            <Link href={`/templates?template=${encodeURIComponent(t.id)}&categoria=${encodeURIComponent(t.category)}`} className="group block w-[190px] sm:w-[220px]">
              <div className="rounded-[14px] overflow-hidden border border-border bg-surface shadow-[var(--shadow-card)] transition-transform duration-200 group-hover:-translate-y-1">
                <CanvasRenderer doc={t.data} width={t.width} height={t.height} />
                <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{t.name}</p>
                    <p className="text-xs text-ink-2">{t.category}</p>
                  </div>
                  {t.premium ? (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-ink text-bg">
                      Premium
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-ok/15 text-ok border border-ok/40">
                      Grátis
                    </span>
                  )}
                </div>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      <p className="md:hidden mt-1 text-[11px] text-ink-2">Desliza para veres mais templates →</p>
      </div>
    </div>
  );
}
