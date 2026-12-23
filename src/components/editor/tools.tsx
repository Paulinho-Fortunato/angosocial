"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { IconCheck, IconCopy, IconSparkle, IconX } from "@/components/icons";
import { cn, FORMATS } from "@/lib/utils";
import type { Brand, CanvasDoc, CanvasElement } from "@/lib/types";
import {
  analyseContent,
  buildCarousel,
  buildInfographic,
  CAROUSEL_STYLES,
  CAPTION_OBJECTIVES,
  CAPTION_TONES,
  CITIES,
  generateCaptions,
  type CarouselStyle,
  type CaptionObjective,
  type CaptionTone,
  type InfoRow,
  type InfographicStyle,
  INFOGRAPHIC_STYLES,
} from "@/lib/content-tools";

/* ————————————————— shell ————————————————— */
export function ToolModal({
  title,
  subtitle,
  onClose,
  children,
  footer,
  wide,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className={cn(
          "flex max-h-[92vh] w-full flex-col overflow-hidden rounded-[16px] bg-surface shadow-2xl",
          wide ? "max-w-3xl" : "max-w-xl"
        )}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-lg font-extrabold">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-ink-2">{subtitle}</p>}
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-ink-2 hover:text-ink">
            <IconX width={18} height={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap gap-2 border-t border-border px-5 py-3.5">{footer}</div>}
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">{children}</span>;
}

const FIELD =
  "h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary";

/* ————————————————— 1. analisador ————————————————— */
export function AnalysePanel({
  pages,
  width,
  height,
  title,
  caption,
  hashtags,
  altText,
  brand,
  onAutoFix,
  onClose,
  copyText,
}: {
  pages: CanvasDoc[];
  width: number;
  height: number;
  title: string;
  caption: string;
  hashtags: string;
  altText: string;
  brand: Brand | null;
  onAutoFix: () => void;
  onClose: () => void;
  copyText: (text: string, what: string) => void;
}) {
  const analysis = useMemo(
    () => analyseContent({ pages, width, height, title, caption, hashtags, altText, brand }),
    [pages, width, height, title, caption, hashtags, altText, brand]
  );

  const tone =
    analysis.score >= 85
      ? { ring: "#16A34A", chip: "bg-[#E7F6EC] text-[#166534]" }
      : analysis.score >= 70
        ? { ring: "#4F46E5", chip: "bg-primary-soft text-primary" }
        : analysis.score >= 50
          ? { ring: "#D97706", chip: "bg-[#FDF3E3] text-[#92400E]" }
          : { ring: "#DC2626", chip: "bg-[#FDECEC] text-[#991B1B]" };

  const sevStyle: Record<string, string> = {
    alto: "border-l-[3px] border-l-[#DC2626]",
    médio: "border-l-[3px] border-l-[#D97706]",
    baixo: "border-l-[3px] border-l-[#9AA3B2]",
  };

  return (
    <ToolModal
      title="Analisador de conteúdo"
      subtitle="Contraste, margens, densidade, legenda e acessibilidade — avaliados enquanto editas."
      onClose={onClose}
      wide
      footer={
        <>
          <Button size="sm" variant="secondary" onClick={onAutoFix}>
            Corrigir automaticamente
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              copyText(
                `Pontuação ${analysis.score}/100 (${analysis.grade})\n` +
                  analysis.issues.map((i) => `• [${i.severity}] ${i.area}: ${i.message}`).join("\n"),
                "Relatório"
              )
            }
          >
            <IconCopy width={14} height={14} /> Copiar relatório
          </Button>
        </>
      }
    >
      <div className="flex items-center gap-4 rounded-[14px] border border-border bg-surface-2/60 p-4">
        <div className="relative grid h-[86px] w-[86px] shrink-0 place-items-center">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
            <circle cx="50" cy="50" r="42" fill="none" stroke="#E6E8F0" strokeWidth="10" />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke={tone.ring}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${(analysis.score / 100) * 264} 264`}
            />
          </svg>
          <span className="tnum text-2xl font-extrabold">{analysis.score}</span>
        </div>
        <div className="min-w-0">
          <span className={cn("inline-block rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide", tone.chip)}>
            {analysis.grade}
          </span>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
            {analysis.stats.pages} página{analysis.stats.pages === 1 ? "" : "s"} · {analysis.stats.elements} elementos ·{" "}
            {analysis.stats.texts} textos · {analysis.stats.hashtags} hashtags · {analysis.stats.captionWords} palavras na
            legenda
          </p>
        </div>
      </div>

      {analysis.issues.length === 0 ? (
        <div className="mt-4 flex items-start gap-3 rounded-[14px] border border-[#BBE3C8] bg-[#F2FBF5] p-4">
          <IconCheck width={18} height={18} className="mt-0.5 shrink-0 text-[#16A34A]" />
          <p className="text-sm text-[#166534]">
            Sem reparos: contraste, margens, densidade e legenda estão dentro do recomendado. Pronto a exportar.
          </p>
        </div>
      ) : (
        <ul className="mt-4 space-y-2">
          {analysis.issues.map((issue) => (
            <li key={issue.id} className={cn("rounded-r-[10px] bg-surface-2/60 px-3 py-2.5", sevStyle[issue.severity])}>
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[13px] font-bold text-ink">{issue.message}</p>
                <span className="shrink-0 text-[10px] font-extrabold uppercase tracking-wide text-ink-2">
                  {issue.area}
                </span>
              </div>
              <p className="mt-1 text-[12px] leading-snug text-ink-2">{issue.hint}</p>
            </li>
          ))}
        </ul>
      )}
    </ToolModal>
  );
}

/* ————————————————— 2. gerador de legendas ————————————————— */
export function CaptionPanel({
  brand,
  seedTitle,
  cities = CITIES,
  onApply,
  onClose,
  copyText,
}: {
  brand: Brand | null;
  seedTitle: string;
  cities?: string[];
  onApply: (caption: string, hashtags: string) => void;
  onClose: () => void;
  copyText: (text: string, what: string) => void;
}) {
  const [topic, setTopic] = useState(seedTitle);
  const [objective, setObjective] = useState<CaptionObjective>("vender");
  const [tone, setTone] = useState<CaptionTone>("próximo");
  const [city, setCity] = useState(cities[0] ?? "Luanda");
  const [audience, setAudience] = useState("clientes");
  const [offer, setOffer] = useState("");
  const [emoji, setEmoji] = useState(true);
  const [tagCount, setTagCount] = useState(5);
  const [round, setRound] = useState(0);

  const variants = useMemo(
    () =>
      generateCaptions({
        topic,
        objective,
        tone,
        city,
        audience,
        offer,
        brand,
        emoji,
        hashtagCount: tagCount,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [topic, objective, tone, city, audience, offer, emoji, tagCount, brand, round]
  );

  return (
    <ToolModal
      title="Gerador de legendas"
      subtitle="Três propostas em português de Angola, prontas a colar ou a usar directamente no post."
      onClose={onClose}
      wide
      footer={
        <Button size="sm" variant="secondary" onClick={() => setRound((r) => r + 1)}>
          <IconSparkle width={14} height={14} /> Gerar de novo
        </Button>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <label className="col-span-2 block">
          <Label>Do que falamos</Label>
          <input className={FIELD} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ex.: nova coleção de sextas" />
        </label>
        <label className="block">
          <Label>Objectivo</Label>
          <select className={FIELD} value={objective} onChange={(e) => setObjective(e.target.value as CaptionObjective)}>
            {CAPTION_OBJECTIVES.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <Label>Tom</Label>
          <select className={FIELD} value={tone} onChange={(e) => setTone(e.target.value as CaptionTone)}>
            {CAPTION_TONES.map((t) => (
              <option key={t.key} value={t.key}>
                {t.label}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <Label>Praça</Label>
          <select className={FIELD} value={city} onChange={(e) => setCity(e.target.value)}>
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <Label>Público</Label>
          <input className={FIELD} value={audience} onChange={(e) => setAudience(e.target.value)} placeholder="jovens, famílias…" />
        </label>
        <label className="col-span-2 block">
          <Label>Oferta ou detalhe (opcional)</Label>
          <input className={FIELD} value={offer} onChange={(e) => setOffer(e.target.value)} placeholder="Ex.: 2.ª peça a −50% só até sábado" />
        </label>
        <div className="col-span-2 flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-[13px] font-semibold">
            <input type="checkbox" checked={emoji} onChange={(e) => setEmoji(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
            Emojis
          </label>
          <label className="flex flex-1 items-center gap-2 text-[13px] font-semibold">
            Hashtags
            <input
              type="range"
              min={3}
              max={10}
              value={tagCount}
              onChange={(e) => setTagCount(Number(e.target.value))}
              className="flex-1 accent-[var(--primary)]"
            />
            <span className="tnum w-6 text-right">{tagCount}</span>
          </label>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {variants.map((v) => (
          <div key={`${v.id}-${round}`} className="rounded-[12px] border border-border bg-surface-2/50 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-ink-2">
                {v.label}
              </span>
              <div className="flex gap-1.5">
                <Button size="sm" variant="ghost" onClick={() => copyText(v.text, "Legenda")}>
                  <IconCopy width={13} height={13} /> Copiar
                </Button>
                <Button size="sm" variant="secondary" onClick={() => onApply(v.text, v.text.split("\n").filter((l) => l.includes("#")).join(" "))}>
                  Usar
                </Button>
              </div>
            </div>
            <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-ink">{v.text}</p>
          </div>
        ))}
      </div>
    </ToolModal>
  );
}

/* ————————————————— 3. redimensionamento inteligente ————————————————— */
const RESIZE_TARGETS = [
  "ig-square",
  "ig-portrait",
  "ig-story",
  "fb-post",
  "fb-cover",
  "fb-event",
  "custom-1080x1920",
] as const;

export function ResizePanel({
  width,
  height,
  pages,
  busy,
  onCreate,
  onClose,
}: {
  width: number;
  height: number;
  pages: number;
  busy: boolean;
  onCreate: (targets: { key: string; w: number; h: number; label: string }[]) => void;
  onClose: () => void;
}) {
  const options = RESIZE_TARGETS.map((key) => {
    if (key === "custom-1080x1920") return { key, w: 1080, h: 1920, label: "Vertical 9:16 (1080×1920)" };
    const f = FORMATS[key];
    return { key, w: f.w, h: f.h, label: `${f.label} · ${f.w}×${f.h}` };
  }).filter((o) => !(o.w === width && o.h === height));

  const [selected, setSelected] = useState<string[]>(["ig-portrait"]);

  return (
    <ToolModal
      title="Redimensionamento inteligente"
      subtitle="A mesma composição, recalculada para outros formatos. Cria uma cópia por formato — o original fica intacto."
      onClose={onClose}
      footer={
        <Button
          size="sm"
          disabled={busy || selected.length === 0}
          onClick={() => onCreate(options.filter((o) => selected.includes(o.key)))}
        >
          {busy ? "A criar…" : `Criar ${selected.length} versão${selected.length === 1 ? "" : "s"}`}
        </Button>
      }
    >
      <p className="mb-3 text-xs text-ink-2">
        Origem: <b className="text-ink">{width}×{height}</b> · {pages} página{pages === 1 ? "" : "s"}. Textos, formas, imagens
        (com corte) e efeitos são recalculados; tamanhos de letra respeitam mínimos legíveis.
      </p>
      <ul className="space-y-2">
        {options.map((o) => {
          const active = selected.includes(o.key);
          return (
            <li key={o.key}>
              <button
                onClick={() =>
                  setSelected((s) => (s.includes(o.key) ? s.filter((k) => k !== o.key) : [...s, o.key]))
                }
                className={cn(
                  "flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-colors",
                  active ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2"
                )}
              >
                <span
                  className="shrink-0 rounded-[3px] border border-ink-2/40 bg-surface"
                  style={{
                    width: 26,
                    height: Math.round((26 * o.h) / o.w) > 40 ? 34 : Math.round((26 * o.h) / o.w),
                    aspectRatio: `${o.w}/${o.h}`,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-bold text-ink">{o.label}</span>
                  <span className="tnum block text-[11px] text-ink-2">
                    escala {Math.round((Math.min(o.w / width, o.h / height) * 100))}% · {o.w}×{o.h}
                  </span>
                </span>
                {active && <IconCheck width={16} height={16} className="text-primary" />}
              </button>
            </li>
          );
        })}
      </ul>
    </ToolModal>
  );
}

/* ————————————————— 4. criador de carrosséis ————————————————— */
export function CarouselPanel({
  brand,
  width,
  height,
  onCreate,
  onClose,
}: {
  brand: Brand | null;
  width: number;
  height: number;
  onCreate: (pages: CanvasDoc[], mode: "replace" | "append") => void;
  onClose: () => void;
}) {
  const [topic, setTopic] = useState("");
  const [audience, setAudience] = useState("clientes");
  const [slides, setSlides] = useState(5);
  const [style, setStyle] = useState<CarouselStyle>("dicas");
  const [mode, setMode] = useState<"replace" | "append">("replace");

  return (
    <ToolModal
      title="Criador de carrosséis"
      subtitle="Gera a sequência completa (capa, páginas e fecho) já com as cores da marca — depois editas cada slide."
      onClose={onClose}
      footer={
        <Button
          size="sm"
          onClick={() => onCreate(buildCarousel({ topic, audience, slides, style, brand, width, height }), mode)}
        >
          Gerar {slides} páginas
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <Label>Tema do carrossel</Label>
          <input className={FIELD} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Ex.: 4 passos para escolher o teu gelado" />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <Label>Para quem</Label>
            <input className={FIELD} value={audience} onChange={(e) => setAudience(e.target.value)} />
          </label>
          <label className="block">
            <Label>Páginas (2–10)</Label>
            <input
              type="number"
              min={2}
              max={10}
              className={FIELD}
              value={slides}
              onChange={(e) => setSlides(Math.max(2, Math.min(10, Number(e.target.value) || 2)))}
            />
          </label>
        </div>
        <div>
          <Label>Estrutura</Label>
          <div className="grid grid-cols-2 gap-1.5">
            {CAROUSEL_STYLES.map((s) => (
              <button
                key={s.key}
                onClick={() => setStyle(s.key)}
                className={cn(
                  "rounded-[10px] border px-3 py-2 text-left transition-colors",
                  style === s.key ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2"
                )}
              >
                <span className="block text-[13px] font-bold text-ink">{s.label}</span>
                <span className="block text-[11px] text-ink-2">{s.hint}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Onde aplicar</Label>
          <div className="flex gap-1.5">
            {(
              [
                ["replace", "Substituir as páginas"],
                ["append", "Acrescentar ao fim"],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setMode(k)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                  mode === k ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </ToolModal>
  );
}

/* ————————————————— 5. criador de infográficos ————————————————— */
export function InfographicPanel({
  brand,
  width,
  height,
  onInsert,
  onClose,
}: {
  brand: Brand | null;
  width: number;
  height: number;
  onInsert: (elements: CanvasElement[]) => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [style, setStyle] = useState<InfographicStyle>("barras");
  const [rows, setRows] = useState<InfoRow[]>([
    { label: "Novos clientes", value: 120 },
    { label: "Encomendas", value: 86 },
    { label: "Entregas em Luanda", value: 64 },
  ]);

  const setRow = (i: number, patch: Partial<InfoRow>) =>
    setRows((r) => r.map((row, k) => (k === i ? { ...row, ...patch } : row)));

  return (
    <ToolModal
      title="Criador de infográficos"
      subtitle="Título, dados e um estilo — os elementos entram no canvas já alinhados e editáveis."
      onClose={onClose}
      footer={
        <Button size="sm" onClick={() => onInsert(buildInfographic({ title, subtitle, rows, style, brand, width, height }))}>
          Inserir no canvas
        </Button>
      }
    >
      <div className="space-y-3">
        <label className="block">
          <Label>Título</Label>
          <input className={FIELD} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: O nosso ano em números" />
        </label>
        <label className="block">
          <Label>Subtítulo (opcional)</Label>
          <input className={FIELD} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Ex.: Janeiro a Dezembro de 2026" />
        </label>
        <div>
          <Label>Estilo</Label>
          <div className="flex gap-1.5">
            {INFOGRAPHIC_STYLES.map((s) => (
              <button
                key={s.key}
                onClick={() => setStyle(s.key)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                  style === s.key ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>Dados</Label>
          <div className="space-y-1.5">
            {rows.map((row, i) => (
              <div key={i} className="flex gap-1.5">
                <input
                  className={cn(FIELD, "flex-1")}
                  value={row.label}
                  onChange={(e) => setRow(i, { label: e.target.value })}
                  placeholder={`Rótulo ${i + 1}`}
                />
                <input
                  className={cn(FIELD, "tnum w-24")}
                  type="number"
                  value={row.value}
                  onChange={(e) => setRow(i, { value: Number(e.target.value) })}
                />
                <button
                  onClick={() => setRows((r) => r.filter((_, k) => k !== i))}
                  aria-label="Remover linha"
                  className="grid w-9 place-items-center rounded-lg border border-border text-ink-2 hover:text-bad"
                  disabled={rows.length <= 1}
                >
                  <IconX width={14} height={14} />
                </button>
              </div>
            ))}
          </div>
          {rows.length < 6 && (
            <button
              onClick={() => setRows((r) => [...r, { label: "", value: 0 }])}
              className="mt-2 text-[11px] font-bold text-primary hover:underline"
            >
              + Adicionar linha
            </button>
          )}
        </div>
      </div>
    </ToolModal>
  );
}
