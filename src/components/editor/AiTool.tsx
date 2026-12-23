"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui";
import { IconSparkle, IconX } from "@/components/icons";
import { cn } from "@/lib/utils";
import type { Brand } from "@/lib/types";
import {
  aiGenerate,
  aiHealth,
  CAPABILITIES,
  type AiHealth,
  type LocalInput,
} from "@/lib/ai";

const EDITOR_CAPS = ["publicacoes", "reescrever", "legendas", "hashtags", "paleta", "ideias", "titulos"] as const;

type Action = "insert" | "replace" | "caption" | "palette" | "none";

const ACTION_BY_CAP: Record<string, Action> = {
  publicacoes: "insert",
  reescrever: "replace",
  legendas: "caption",
  hashtags: "caption",
  paleta: "palette",
  ideias: "none",
  titulos: "insert",
};

export function AiTool({
  brand,
  selectedText,
  onInsertText,
  onReplaceText,
  onApplyCaption,
  onApplyBackground,
  onClose,
}: {
  brand: Brand | null;
  selectedText: string;
  onInsertText: (text: string) => void;
  onReplaceText: (text: string) => void;
  onApplyCaption: (text: string) => void;
  onApplyBackground: (hex: string) => void;
  onClose: () => void;
}) {
  const [cap, setCap] = useState<string>("publicacoes");
  const [topic, setTopic] = useState("");
  const [health, setHealth] = useState<AiHealth | null>(null);
  const [loading, setLoading] = useState(false);
  const [out, setOut] = useState<string>("");
  const [engine, setEngine] = useState<"ia" | "local" | null>(null);
  const [provider, setProvider] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  useEffect(() => {
    aiHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  const anyConfigured = Boolean(health?.providers.some((p) => p.configured));
  const capability = CAPABILITIES.find((c) => c.key === cap)!;
  const action = ACTION_BY_CAP[cap] ?? "none";

  const colors = useMemo(() => (out.match(/#[0-9A-Fa-f]{6}/g) ?? []).slice(0, 6), [out]);

  const input: LocalInput = {
    topic,
    text: selectedText,
    brand,
    city: "Luanda",
    audience: brand?.audience ?? "clientes",
    objective: "vender",
    tone: (brand?.tone as LocalInput["tone"]) ?? "próximo",
    brandName: brand?.name ?? "a tua marca",
  };

  async function run() {
    setLoading(true);
    setError(null);
    setOut("");
    setConfirmReplace(false);
    const useIa = anyConfigured;
    if (!useIa) {
      const text = capability.local(input);
      setOut(text);
      setEngine("local");
      setProvider(null);
      setLoading(false);
      return;
    }
    try {
      const res = await aiGenerate({ feature: capability.key, prompt: capability.aiPrompt(input), brandId: brand?.id ?? null });
      setOut(res.text);
      setEngine("ia");
      setProvider(res.provider ?? null);
    } catch (err) {
      const e = err as { code?: string; message?: string };
      setError(e.code === "sem_fornecedor" ? "IA sem chaves configuradas — usa o motor local." : e.message ?? "Falha na IA.");
      const text = capability.local(input);
      setOut(text);
      setEngine("local");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-[16px] bg-surface shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="AngoSocial AI"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-extrabold">
              <IconSparkle width={18} height={18} className="text-primary" /> AngoSocial AI
            </h2>
            <p className="mt-0.5 text-xs text-ink-2">
              {anyConfigured
                ? "IA ligada com fornecedores gratuitos. Nada é aplicado sem o teu clique."
                : "Motor local activo (sem chaves de IA). Nada é aplicado sem o teu clique."}
            </p>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-ink-2 hover:text-ink">
            <IconX width={18} height={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div className="flex flex-wrap gap-1.5">
            {EDITOR_CAPS.map((key) => {
              const c = CAPABILITIES.find((x) => x.key === key)!;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setCap(key);
                    setOut("");
                    setError(null);
                  }}
                  aria-pressed={cap === key}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                    cap === key ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                  )}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Tema</span>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Ex.: promoção de café da manhã"
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
          </label>

          {selectedText && (
            <p className="rounded-lg bg-surface-2/60 px-3 py-2 text-[11px] text-ink-2">
              Texto seleccionado: «{selectedText.slice(0, 90)}
              {selectedText.length > 90 ? "…" : ""}»
            </p>
          )}

          <Button size="sm" onClick={run} disabled={loading}>
            {loading ? "A gerar…" : "Gerar"}
          </Button>

          {error && <p className="text-[12px] font-semibold text-[#92400E]">{error}</p>}

          {out && (
            <div className="space-y-2">
              <span
                className={cn(
                  "inline-block rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase",
                  engine === "ia" ? "bg-primary-soft text-primary" : "bg-surface-2 text-ink-2"
                )}
              >
                {engine === "ia" ? `IA · ${provider}` : "Motor local"}
              </span>
              <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-[10px] border border-border bg-surface-2/40 p-3 font-sans text-[13px] leading-relaxed">
                {out}
              </pre>

              {action === "insert" && (
                <Button size="sm" onClick={() => onInsertText(out)}>
                  Inserir como novo texto
                </Button>
              )}

              {action === "replace" &&
                (confirmReplace ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => {
                        onReplaceText(out);
                        setConfirmReplace(false);
                      }}
                    >
                      Confirmar substituição
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setConfirmReplace(false)}>
                      Cancelar
                    </Button>
                    <span className="text-[11px] text-ink-2">Vai substituir o texto seleccionado.</span>
                  </div>
                ) : (
                  <Button size="sm" variant="secondary" onClick={() => setConfirmReplace(true)} disabled={!selectedText}>
                    {selectedText ? "Substituir texto seleccionado" : "Selecciona um texto no canvas"}
                  </Button>
                ))}

              {action === "caption" && (
                <Button size="sm" onClick={() => onApplyCaption(out)}>
                  Aplicar à legenda do post
                </Button>
              )}

              {action === "palette" && (
                <div className="space-y-2">
                  <div className="flex gap-1.5">
                    {colors.map((c) => (
                      <button
                        key={c}
                        onClick={() => onApplyBackground(c)}
                        title={`Usar ${c} como fundo`}
                        className="h-8 flex-1 rounded-md ring-1 ring-black/10"
                        style={{ background: c }}
                      />
                    ))}
                  </div>
                  <p className="text-[11px] text-ink-2">Clica numa cor para a aplicar ao fundo da página.</p>
                </div>
              )}

              {action === "none" && <p className="text-[11px] text-ink-2">Copia o que precisares — nada é aplicado ao canvas.</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
