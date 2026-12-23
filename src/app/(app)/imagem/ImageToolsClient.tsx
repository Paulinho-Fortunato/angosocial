"use client";

import { useMemo, useRef, useState } from "react";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconDownload, IconImage, IconUpload } from "@/components/icons";
import { cn } from "@/lib/utils";
import { removeBackground, sharpenCanvas } from "@/lib/bg-remove";
import { createClient } from "@/lib/supabase/client";
import type { Brand } from "@/lib/types";

type Tab = "fundo" | "tamanho" | "qualidade" | "variacoes";

const PRESETS = [
  { label: "Quadrado 1080", w: 1080, h: 1080 },
  { label: "Vertical 1080×1350", w: 1080, h: 1350 },
  { label: "Story 1080×1920", w: 1080, h: 1920 },
  { label: "Facebook 1200×630", w: 1200, h: 630 },
  { label: "A4 Flyer 1240×1754", w: 1240, h: 1754 },
  { label: "Apresentação 1920×1080", w: 1920, h: 1080 },
];

const FILTERS = [
  { key: "original", label: "Original", css: "none" },
  { key: "pb", label: "Preto e branco", css: "grayscale(1) contrast(1.1)" },
  { key: "sepia", label: "Sépia", css: "sepia(0.75) contrast(1.05)" },
  { key: "contraste", label: "Contraste alto", css: "contrast(1.35) saturate(1.15)" },
  { key: "quente", label: "Quente", css: "sepia(0.25) saturate(1.3) hue-rotate(-8deg)" },
  { key: "frio", label: "Frio", css: "saturate(1.1) hue-rotate(12deg) brightness(1.03)" },
];

const CROPS = [
  { key: "1:1", w: 1, h: 1 },
  { key: "4:5", w: 4, h: 5 },
  { key: "9:16", w: 9, h: 16 },
];

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("imagem inválida"));
    };
    img.src = url;
  });
}

function drawCover(img: HTMLImageElement, w: number, h: number, filter = "none") {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return c;
  ctx.filter = filter;
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
  return c;
}

function toBlob(canvas: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? new Blob()), type));
}

export function ImageToolsClient({ brands }: { brands: Brand[] }) {
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);
  const inputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<Tab>("fundo");
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [name, setName] = useState("imagem");
  const [result, setResult] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tolerance, setTolerance] = useState(28);
  const [preset, setPreset] = useState(0);
  const [customW, setCustomW] = useState(1080);
  const [customH, setCustomH] = useState(1080);
  const [scale, setScale] = useState(2);
  const [brandId, setBrandId] = useState("");
  const [variations, setVariations] = useState<{ label: string; url: string }[]>([]);
  const [engine, setEngine] = useState<"modelo" | "cor" | null>(null);

  const brand = brands.find((b) => b.id === brandId) ?? null;

  async function pick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.push("Escolhe um ficheiro de imagem (PNG, JPG, WEBP).", "error");
      return;
    }
    try {
      const image = await loadImage(file);
      setImg(image);
      setName(file.name.replace(/\.[^.]+$/, ""));
      setResult(null);
      setVariations([]);
      toast.push(`${image.width}×${image.height} carregada`);
    } catch {
      toast.push("Não foi possível abrir a imagem.", "error");
    }
  }

  function base(): HTMLCanvasElement | null {
    if (!img) return null;
    const max = 1600;
    const s = Math.min(1, max / Math.max(img.width, img.height));
    return drawCover(img, Math.round(img.width * s), Math.round(img.height * s));
  }

  async function runFundo() {
    const b = base();
    if (!b) return;
    setBusy(true);
    setEngine(null);
    try {
      const res = await removeBackground(b, { tolerance, maxSide: 1024 });
      setResult(res.dataUrl);
      setEngine(res.engine);
      toast.push(
        res.engine === "modelo"
          ? `Fundo removido com o modelo local em ${(res.ms / 1000).toFixed(1)} s`
          : `Modelo indisponível — recorte por cor em ${(res.ms / 1000).toFixed(1)} s`
      );
    } catch {
      toast.push("Não foi possível remover o fundo.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function runTamanho() {
    if (!img) return;
    setBusy(true);
    const w = tab === "tamanho" ? Number(customW) || PRESETS[preset].w : PRESETS[preset].w;
    const h = tab === "tamanho" ? Number(customH) || PRESETS[preset].h : PRESETS[preset].h;
    const out = drawCover(img, w, h);
    setResult(out.toDataURL("image/png"));
    setBusy(false);
  }

  async function runQualidade() {
    if (!img) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 20));
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const c = sharpenCanvas(drawCover(img, w, h), 1, 0.3);
    setResult(c.toDataURL("image/png"));
    setBusy(false);
    toast.push(`Ampliada para ${w}×${h} com nitidez`);
  }

  async function runVariacoes() {
    if (!img) return;
    setBusy(true);
    const out: { label: string; url: string }[] = [];
    for (const crop of CROPS) {
      for (const f of FILTERS.slice(0, 3)) {
        const w = 1080;
        const h = Math.round((1080 * crop.h) / crop.w);
        const c = drawCover(img, w, h, f.css);
        if (brand) {
          const ctx = c.getContext("2d");
          if (ctx) {
            ctx.fillStyle = brand.primary_color;
            ctx.fillRect(0, h - Math.round(h * 0.08), w, Math.round(h * 0.08));
            ctx.fillStyle = "#FFFFFF";
            ctx.font = `700 ${Math.round(w * 0.045)}px system-ui, sans-serif`;
            ctx.fillText(brand.name, Math.round(w * 0.05), h - Math.round(h * 0.028));
          }
        }
        out.push({ label: `${crop.key} · ${f.label}`, url: c.toDataURL("image/jpeg", 0.92) });
      }
    }
    setVariations(out);
    setResult(out[0]?.url ?? null);
    setBusy(false);
    toast.push(`${out.length} variações geradas`);
  }

  function descarregar(url: string, label: string) {
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}-${label.replace(/[^\w]+/g, "-").toLowerCase()}.png`;
    a.click();
  }

  async function guardarBiblioteca(url: string) {
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("sem sessão");
      const fileName = `${name}-editada.png`;
      const path = `${user.id}/${Date.now()}-${fileName}`;
      const { error: upErr } = await supabase.storage.from("ficheiros").upload(path, blob, { contentType: "image/png" });
      if (upErr) throw upErr;
      const { error: dbErr } = await supabase.from("files").insert({
        owner_id: user.id,
        name: fileName,
        mime: "image/png",
        size: blob.size,
        kind: "imagem",
        folder: "Imagem",
        storage_path: path,
      });
      if (dbErr) throw dbErr;
      toast.push("Guardada na Biblioteca");
    } catch {
      toast.push("Não foi possível guardar na biblioteca.", "error");
    }
  }

  const TABS: { key: Tab; label: string; hint: string }[] = [
    { key: "fundo", label: "Remover fundo", hint: "Recorta o fundo liso a partir das bordas" },
    { key: "tamanho", label: "Redimensionar", hint: "Formatos sociais com recorte centrado" },
    { key: "qualidade", label: "Melhorar qualidade", hint: "Amplia e aplica nitidez" },
    { key: "variacoes", label: "Variações visuais", hint: "Recortes + filtros + faixa da marca" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
      <div className="space-y-4">
        <Card className="p-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files?.[0]);
            }}
            className="rounded-[12px] border border-dashed border-border bg-surface-2/40 px-4 py-6 text-center"
          >
            <IconImage width={22} height={22} className="mx-auto text-ink-2" />
            <p className="mt-2 text-[13px] font-bold">Arrasta uma imagem para aqui</p>
            <p className="mt-0.5 text-[11px] text-ink-2">PNG, JPG ou WEBP · processada no teu navegador</p>
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              hidden
              onChange={(e) => pick(e.target.files?.[0])}
            />
            <Button size="sm" variant="secondary" className="mt-3" onClick={() => inputRef.current?.click()}>
              <IconUpload width={14} height={14} /> Escolher imagem
            </Button>
          </div>
        </Card>

        <Card className="space-y-2 p-4">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setTab(t.key);
                setResult(null);
              }}
              aria-pressed={tab === t.key}
              className={cn(
                "w-full rounded-[10px] border px-3 py-2 text-left transition-colors",
                tab === t.key ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2"
              )}
            >
              <span className="block text-[13px] font-bold">{t.label}</span>
              <span className="block text-[11px] text-ink-2">{t.hint}</span>
            </button>
          ))}

          <div className="border-t border-border pt-3">
            {tab === "fundo" && (
              <div className="space-y-2">
                <label className="block">
                  <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">
                    Tolerância: {tolerance}
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={90}
                    value={tolerance}
                    onChange={(e) => setTolerance(Number(e.target.value))}
                    className="w-full"
                  />
                </label>
                <Button size="sm" className="w-full" onClick={runFundo} disabled={!img || busy}>
                  {busy ? "A processar…" : "Remover fundo"}
                </Button>
                <p className="text-[11px] leading-relaxed text-ink-2">
                  Modelo MODNet (Apache-2.0) local; ≈5 MB na primeira vez.{" "}
                  {engine === "cor" && <b className="text-[#92400E]">Nesta tentativa usei o recorte por cor.</b>}
                  {engine === "modelo" && <b className="text-[#166534]">Recorte feito pelo modelo.</b>}
                </p>
              </div>
            )}

            {tab === "tamanho" && (
              <div className="space-y-2">
                <select
                  value={preset}
                  onChange={(e) => {
                    const i = Number(e.target.value);
                    setPreset(i);
                    setCustomW(PRESETS[i].w);
                    setCustomH(PRESETS[i].h);
                  }}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
                >
                  {PRESETS.map((p, i) => (
                    <option key={p.label} value={i}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value))}
                    className="tnum h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px]"
                  />
                  <span className="text-ink-2">×</span>
                  <input
                    type="number"
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value))}
                    className="tnum h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px]"
                  />
                </div>
                <Button size="sm" className="w-full" onClick={runTamanho} disabled={!img || busy}>
                  Redimensionar
                </Button>
              </div>
            )}

            {tab === "qualidade" && (
              <div className="space-y-2">
                <div className="flex gap-1.5">
                  {[1.5, 2, 3].map((s) => (
                    <button
                      key={s}
                      onClick={() => setScale(s)}
                      className={cn(
                        "flex-1 rounded-full border px-2 py-1.5 text-[11px] font-bold",
                        scale === s ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                      )}
                    >
                      ×{s}
                    </button>
                  ))}
                </div>
                <Button size="sm" className="w-full" onClick={runQualidade} disabled={!img || busy}>
                  Melhorar qualidade
                </Button>
                <p className="text-[11px] text-ink-2">
                  Amplia e afina o detalhe. Não inventa pormenores que a foto não tem — para recuperação real seria preciso um
                  modelo de super-resolução.
                </p>
              </div>
            )}

            {tab === "variacoes" && (
              <div className="space-y-2">
                <select
                  value={brandId}
                  onChange={(e) => setBrandId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px]"
                >
                  <option value="">Sem faixa de marca</option>
                  {brands.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <Button size="sm" className="w-full" onClick={runVariacoes} disabled={!img || busy}>
                  Gerar 9 variações
                </Button>
                <p className="text-[11px] text-ink-2">3 recortes (1:1, 4:5, 9:16) × 3 acabamentos, com faixa da marca.</p>
              </div>
            )}
          </div>
        </Card>
      </div>

      <div className="space-y-4">
        <Card className="p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <h2 className="text-[13px] font-extrabold">Pré-visualização</h2>
            {result && (
              <div className="ml-auto flex gap-1.5">
                <Button size="sm" variant="secondary" onClick={() => descarregar(result, "editada")}>
                  <IconDownload width={13} height={13} /> Descarregar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => guardarBiblioteca(result)}>
                  Guardar na biblioteca
                </Button>
              </div>
            )}
          </div>
          <div
            className="grid min-h-[320px] place-items-center overflow-hidden rounded-[12px] p-3"
            style={{
              backgroundImage:
                "linear-gradient(45deg, #e8e8e8 25%, transparent 25%), linear-gradient(-45deg, #e8e8e8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e8e8e8 75%), linear-gradient(-45deg, transparent 75%, #e8e8e8 75%)",
              backgroundSize: "18px 18px",
              backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0",
            }}
          >
            {!img && <p className="text-[13px] text-ink-2">Carrega uma imagem para começar.</p>}
            {img && !result && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={img.src} alt="Original" className="max-h-[420px] max-w-full object-contain" />
            )}
            {result && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={result} alt="Resultado" className="max-h-[420px] max-w-full object-contain" />
            )}
            {busy && <p className="text-[12px] font-semibold text-ink-2">A processar…</p>}
          </div>
        </Card>

        {variations.length > 0 && (
          <Card className="p-4">
            <h2 className="mb-2 text-[13px] font-extrabold">Variações</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {variations.map((v) => (
                <div key={v.label} className="overflow-hidden rounded-[10px] border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={v.url} alt={v.label} className="aspect-square w-full object-cover" />
                  <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                    <span className="truncate text-[10px] font-bold text-ink-2">{v.label}</span>
                    <button
                      onClick={() => descarregar(v.url, v.label)}
                      className="text-[10px] font-bold text-primary hover:underline"
                    >
                      PNG
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-4">
          <h2 className="text-[13px] font-extrabold">O que é feito aqui — e o que não é</h2>
          <ul className="mt-1.5 space-y-1 text-[12px] leading-relaxed text-ink-2">
            <li>• Tudo corre no teu navegador: a imagem não é enviada para nenhum servidor (só vai para a biblioteca se clicares em «Guardar»).</li>
            <li>• «Remover fundo» usa preenchimento por cor a partir das bordas: excelente em fundos lisos, fraco em fundos com padrões. Não é um modelo de segmentação.</li>
            <li>• «Melhorar qualidade» amplia e afina — não recupera detalhe que não existe.</li>
            <li>• Nenhuma destas operações gasta pedidos de IA.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

export { toBlob };
