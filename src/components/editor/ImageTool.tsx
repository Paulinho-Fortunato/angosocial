"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { IconImage, IconSparkle, IconUpload, IconX } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Brand } from "@/lib/types";
import { imageToCanvas, removeBackground, sharpenCanvas } from "@/lib/bg-remove";

const RATIOS = [
  { label: "1:1", w: 1080, h: 1080 },
  { label: "4:5", w: 1080, h: 1350 },
  { label: "9:16", w: 1080, h: 1920 },
  { label: "16:9", w: 1920, h: 1080 },
];

const FINISHES = [
  { key: "original", css: "none" },
  { key: "pb", css: "grayscale(1) contrast(1.1)" },
  { key: "quente", css: "sepia(0.22) saturate(1.25)" },
];

export function ImageTool({
  brand,
  selectedSrc,
  onReplaceImage,
  onInsertImage,
  onClose,
}: {
  brand: Brand | null;
  selectedSrc: string | null;
  onReplaceImage: (src: string) => void;
  onInsertImage: (src: string, width: number, height: number) => void;
  onClose: () => void;
}) {
  const [source, setSource] = useState<string | null>(selectedSrc);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [ratio, setRatio] = useState(0);
  const [factors, setFactors] = useState(2);
  const [variations, setVariations] = useState<{ label: string; url: string }[]>([]);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const hasSelection = Boolean(selectedSrc);
  const usingSelection = source === selectedSrc && hasSelection;

  function pickFile(file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSource(String(reader.result));
      setPreview(null);
      setVariations([]);
    };
    reader.readAsDataURL(file);
  }

  async function runRemoveBg() {
    if (!source) return;
    setBusy(true);
    setStatus("A carregar o modelo (só na primeira vez) e a recortar…");
    setPreview(null);
    try {
      const canvas = await imageToCanvas(source);
      const res = await removeBackground(canvas, { tolerance: 30, maxSide: 1024 });
      setPreview(res.dataUrl);
      setStatus(
        res.engine === "modelo"
          ? `Fundo removido com o modelo local MODNet (Apache-2.0) em ${(res.ms / 1000).toFixed(1)} s — sem chave, sem quota.`
          : `O modelo não carregou; usei o recorte por cor (${(res.ms / 1000).toFixed(1)} s). Funciona melhor em fundos lisos.`
      );
      setConfirmReplace(false);
    } catch {
      setStatus("Não foi possível processar a imagem.");
    } finally {
      setBusy(false);
    }
  }

  async function runCrop() {
    if (!source) return;
    setBusy(true);
    setStatus("A recortar…");
    try {
      const r = RATIOS[ratio];
      const canvas = await imageToCanvas(source, r.w, r.h);
      setPreview(canvas.toDataURL("image/png"));
      setStatus(`Recortada para ${r.w}×${r.h} com enquadramento centrado.`);
      setConfirmReplace(false);
    } catch {
      setStatus("Não foi possível recortar.");
    } finally {
      setBusy(false);
    }
  }

  async function runSharpen() {
    if (!source) return;
    setBusy(true);
    setStatus("A ampliar e afinar…");
    try {
      const canvas = await imageToCanvas(source);
      const out = sharpenCanvas(canvas, factors, 0.3);
      setPreview(out.toDataURL("image/png"));
      setStatus(`Ampliada ×${factors} para ${out.width}×${out.height} com nitidez aplicada.`);
      setConfirmReplace(false);
    } catch {
      setStatus("Não foi possível melhorar a imagem.");
    } finally {
      setBusy(false);
    }
  }

  async function runVariations() {
    if (!source) return;
    setBusy(true);
    setStatus("A gerar variações com a cor da marca…");
    try {
      const out: { label: string; url: string }[] = [];
      for (const r of RATIOS.slice(0, 3)) {
        for (const f of FINISHES) {
          const canvas = await imageToCanvas(source, Math.round(r.w * 0.6), Math.round(r.h * 0.6));
          const ctx = canvas.getContext("2d");
          if (!ctx) continue;
          if (f.css !== "none") {
            const tmp = await imageToCanvas(source, canvas.width, canvas.height);
            ctx.filter = f.css;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(tmp, 0, 0);
            ctx.filter = "none";
          }
          if (brand) {
            const bandH = Math.round(canvas.height * 0.09);
            ctx.fillStyle = brand.primary_color;
            ctx.fillRect(0, canvas.height - bandH, canvas.width, bandH);
            ctx.fillStyle = "#FFFFFF";
            ctx.font = `700 ${Math.round(canvas.width * 0.05)}px system-ui, sans-serif`;
            ctx.textBaseline = "middle";
            ctx.fillText(brand.name, Math.round(canvas.width * 0.05), canvas.height - bandH / 2);
          }
          out.push({ label: `${r.label} · ${f.key}`, url: canvas.toDataURL("image/jpeg", 0.92) });
        }
      }
      setVariations(out);
      setStatus(`${out.length} variações geradas. Clica para inserir no canvas.`);
    } catch {
      setStatus("Não foi possível gerar variações.");
    } finally {
      setBusy(false);
    }
  }

  async function insertVariation(url: string) {
    const canvas = await imageToCanvas(url);
    onInsertImage(url, canvas.width, canvas.height);
    onClose();
  }

  const engineLabel = useMemo(
    () => (source ? (usingSelection ? "imagem seleccionada no canvas" : "imagem carregada agora") : "sem imagem"),
    [source, usingSelection]
  );

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-[16px] bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Ferramentas de imagem"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <IconImage width={18} height={18} className="text-primary" /> Ferramentas de imagem
            </h2>
            <p className="mt-0.5 text-xs text-ink-2">
              Fundo, formatos, nitidez e variações com a cor da marca — no teu navegador, sem gastar pedidos de IA do gateway.
            </p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-ink-2 hover:text-ink">
            <IconX width={18} height={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap items-center gap-2 rounded-lg bg-surface-2/60 px-3 py-2">
            <span className="text-[11px] font-bold">Origem: {engineLabel}</span>
            {hasSelection && !usingSelection && (
              <button onClick={() => setSource(selectedSrc)} className="text-[11px] font-bold text-primary hover:underline">
                usar a seleccionada
              </button>
            )}
            <label className="ml-auto inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-[12px] font-bold">
              <IconUpload width={13} height={13} /> Carregar
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                hidden
                onChange={(e) => pickFile(e.target.files?.[0])}
              />
            </label>
          </div>

          {!source && (
            <div className="rounded-[12px] border border-dashed border-border px-4 py-8 text-center">
              <IconImage width={22} height={22} className="mx-auto text-ink-2" />
              <p className="mt-2 text-[13px] font-bold">Selecciona uma imagem no canvas</p>
              <p className="mt-0.5 text-[11px] text-ink-2">
                Clica num elemento de imagem e volta a abrir esta ferramenta, ou carrega um ficheiro.
              </p>
            </div>
          )}

          {source && (
            <>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="rounded-[10px] border border-border p-3">
                  <p className="text-[12px] font-extrabold">Remover fundo</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-2">
                    Modelo MODNet (Apache-2.0) a correr no browser. Primeira utilização descarrega ≈5 MB.
                  </p>
                  <Button size="sm" className="mt-2 w-full" onClick={runRemoveBg} disabled={busy}>
                    <IconSparkle width={13} height={13} /> Remover fundo
                  </Button>
                </div>

                <div className="rounded-[10px] border border-border p-3">
                  <p className="text-[12px] font-extrabold">Recortar para formato</p>
                  <div className="mt-1.5 flex gap-1">
                    {RATIOS.map((r, i) => (
                      <button
                        key={r.label}
                        onClick={() => setRatio(i)}
                        className={cn(
                          "flex-1 rounded-full border px-1.5 py-1 text-[10px] font-bold",
                          ratio === i ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                        )}
                      >
                        {r.label}
                      </button>
                    ))}
                  </div>
                  <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={runCrop} disabled={busy}>
                    Recortar
                  </Button>
                </div>

                <div className="rounded-[10px] border border-border p-3">
                  <p className="text-[12px] font-extrabold">Melhorar nitidez</p>
                  <div className="mt-1.5 flex gap-1">
                    {[1.5, 2, 3].map((f) => (
                      <button
                        key={f}
                        onClick={() => setFactors(f)}
                        className={cn(
                          "flex-1 rounded-full border px-1.5 py-1 text-[10px] font-bold",
                          factors === f ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                        )}
                      >
                        ×{f}
                      </button>
                    ))}
                  </div>
                  <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={runSharpen} disabled={busy}>
                    Ampliar e afinar
                  </Button>
                </div>

                <div className="rounded-[10px] border border-border p-3">
                  <p className="text-[12px] font-extrabold">Variações com a marca</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-ink-2">
                    9 combinações de recorte e acabamento, com a faixa de {brand?.name ?? "marca"}.
                  </p>
                  <Button size="sm" variant="secondary" className="mt-2 w-full" onClick={runVariations} disabled={busy}>
                    Gerar 9 variações
                  </Button>
                </div>
              </div>

              {status && <p className="rounded-lg bg-surface-2 px-3 py-2 text-[11px] font-semibold text-ink-2">{status}</p>}

              {preview && (
                <div className="space-y-2 rounded-[12px] border border-border p-3">
                  <div
                    className="grid place-items-center rounded-lg p-2"
                    style={{
                      backgroundImage:
                        "linear-gradient(45deg,#e8e8e8 25%,transparent 25%),linear-gradient(-45deg,#e8e8e8 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#e8e8e8 75%),linear-gradient(-45deg,transparent 75%,#e8e8e8 75%)",
                      backgroundSize: "16px 16px",
                      backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={preview} alt="Pré-visualização" className="max-h-64 max-w-full object-contain" />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {hasSelection &&
                      (confirmReplace ? (
                        <>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              onReplaceImage(preview);
                              onClose();
                            }}
                          >
                            Confirmar substituição
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setConfirmReplace(false)}>
                            Cancelar
                          </Button>
                          <span className="text-[11px] text-ink-2">Vai substituir a imagem selecionada.</span>
                        </>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => setConfirmReplace(true)}>
                          Substituir a imagem seleccionada
                        </Button>
                      ))}
                    <Button
                      size="sm"
                      onClick={async () => {
                        const canvas = await imageToCanvas(preview);
                        onInsertImage(preview, canvas.width, canvas.height);
                        onClose();
                      }}
                    >
                      Inserir como imagem nova
                    </Button>
                  </div>
                  <p className="text-[11px] text-ink-2">
                    Nada é aplicado sem o teu clique. «Inserir como imagem nova» deixa a original intacta.
                  </p>
                </div>
              )}

              {variations.length > 0 && (
                <div className="grid grid-cols-3 gap-2">
                  {variations.map((v) => (
                    <button
                      key={v.label}
                      onClick={() => insertVariation(v.url)}
                      className="overflow-hidden rounded-lg border border-border text-left hover:border-primary"
                      title="Inserir no canvas"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={v.url} alt={v.label} className="aspect-square w-full object-cover" />
                      <span className="block px-2 py-1 text-[10px] font-bold text-ink-2">{v.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
