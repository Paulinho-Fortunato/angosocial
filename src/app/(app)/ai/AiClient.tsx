"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconCheck, IconCopy, IconSparkle, IconUndo, IconUpload } from "@/components/icons";
import { cn, formatDateTime } from "@/lib/utils";
import type { Brand, Post } from "@/lib/types";
import { buildCarousel } from "@/lib/content-tools";
import {
  AI_CITIES,
  aiGenerate,
  aiHealth,
  cleanAiText,
  CAPABILITIES,
  CAPABILITY_BY_KEY,
  type AiHealth,
  type AiResult,
  type LocalInput,
  weekPlan,
} from "@/lib/ai";

type Mode = "auto" | "ia" | "local";

type UsageRow = {
  id: string;
  feature: string;
  provider: string;
  model: string;
  status: string;
  error_code: string | null;
  created_at: string;
  output: string | null;
};

export function AiClient() {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);

  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandId, setBrandId] = useState("");
  const [cap, setCap] = useState("legendas");
  const [topic, setTopic] = useState("");
  const [text, setText] = useState("");
  const [city, setCity] = useState("Luanda");
  const [audience, setAudience] = useState("clientes");
  const [objective, setObjective] = useState<LocalInput["objective"]>("vender");
  const [tone, setTone] = useState<LocalInput["tone"]>("próximo");
  const [mode, setMode] = useState<Mode>("auto");

  const [health, setHealth] = useState<AiHealth | null>(null);
  const [usedToday, setUsedToday] = useState(0);
  const [result, setResult] = useState<AiResult | null>(null);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<UsageRow[]>([]);
  const [busy, setBusy] = useState(false);

  const brand = brands.find((b) => b.id === brandId) ?? null;
  const capability = CAPABILITY_BY_KEY[cap];
  const anyConfigured = Boolean(health?.providers.some((p) => p.configured));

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
    aiHealth()
      .then(setHealth)
      .catch(() => setHealth(null));
    loadUsage();
  }, [supabase]);

  async function loadUsage() {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const [{ count }, { data }] = await Promise.all([
      supabase
        .from("ai_usage")
        .select("id", { count: "exact", head: true })
        .gte("created_at", start.toISOString()),
      supabase
        .from("ai_usage")
        .select("id, feature, provider, model, status, error_code, created_at, output")
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    setUsedToday(count ?? 0);
    setHistory((data ?? []) as UsageRow[]);
  }

  const localInput: LocalInput = {
    topic,
    text,
    brand,
    city,
    audience,
    objective,
    tone,
    brandName: brand?.name ?? "a tua marca",
  };

  async function run(regenerate = false) {
    setError(null);
    setLoading(true);
    setResult(null);
    setEditing(false);
    const prompt = capability.aiPrompt(localInput);
    const useIa = mode === "ia" || (mode === "auto" && anyConfigured);

    if (!useIa) {
      const output = capability.local(localInput);
      setResult({ text: output, engine: "local" });
      setDraft(output);
      setLoading(false);
      if (mode === "auto" && !anyConfigured) {
        toast.push("Motor local: a IA por chaves ainda não está configurada.");
      }
      if (!regenerate) await logLocal(capability.key, output);
      return;
    }

    try {
      const res = await aiGenerate({ feature: capability.key, prompt, brandId: brand?.id ?? null });
      setResult(res);
      setDraft(res.text);
      loadUsage();
    } catch (err) {
      const e = err as { code?: string; message?: string };
      const mensagem =
        e.code === "sem_fornecedor"
          ? "Nenhum fornecedor de IA está configurado. O motor local do AngoSocial funciona sem chaves — usa-o enquanto um administrador adiciona as chaves."
          : e.code === "limite_diario"
            ? "Atingiste o limite diário de pedidos. O motor local continua disponível."
            : e.message ?? "Falha ao falar com o serviço de IA.";
      setError(mensagem);
      loadUsage();
    } finally {
      setLoading(false);
    }
  }

  /** Registo local (não é uma chamada de IA): fica no histórico marcado como motor local. */
  async function logLocal(feature: string, output: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    await supabase.from("ai_usage").insert({
      user_id: user.id,
      feature,
      provider: "local",
      model: "motor-angosocial",
      status: "ok",
      prompt_excerpt: (topic || "sem tema").slice(0, 240),
      output: output.slice(0, 8000),
      brand_id: brand?.id ?? null,
    });
    loadUsage();
  }

  function copiar(value?: string) {
    const t = cleanAiText(value ?? draft);
    navigator.clipboard.writeText(t);
    toast.push("Copiado para a área de transferência");
  }

  async function enviarParaEditor() {
    const content = draft.trim();
    if (!content) return;
    setBusy(true);
    try {
      const pages =
        cap === "carrossel"
          ? buildCarousel({
              topic: topic || "Carrossel",
              audience,
              slides: 5,
              style: "dicas",
              brand,
              width: 1080,
              height: 1080,
            })
          : [{ bg: "#FFFFFF", elements: [] }];
      const { data, error: insertError } = await supabase
        .from("posts")
        .insert({
          title: (topic || capability.label).slice(0, 80),
          format: cap === "carrossel" ? "ig-carousel" : "ig-square",
          width: 1080,
          height: 1080,
          canvas: { ...pages[0], version: 1 },
          pages: pages.map((p) => ({ ...p, version: 1 })),
          caption: content,
          status: "rascunho",
          brand_id: brand?.id ?? null,
        })
        .select("id")
        .single();
      if (insertError || !data) throw insertError ?? new Error("sem id");
      toast.push("Enviado para o editor como rascunho");
      router.push(`/editor/${data.id}`);
    } catch {
      toast.push("Não foi possível criar o rascunho.", "error");
    } finally {
      setBusy(false);
    }
  }

  async function criarCalendario() {
    const plan = weekPlan(localInput);
    setBusy(true);
    try {
      const rows = plan.map((d, idx) => {
        const when = new Date();
        when.setDate(when.getDate() + idx + 1);
        when.setHours(9, 0, 0, 0);
        return {
          title: `${d.day} · ${d.title}`.slice(0, 90),
          format: "ig-square",
          width: 1080,
          height: 1080,
          canvas: { bg: "#FFFFFF", elements: [], version: 1 },
          pages: [{ bg: "#FFFFFF", elements: [], version: 1 }],
          caption: `${d.title}\n${d.caption}`,
          status: "rascunho",
          scheduled_at: when.toISOString(),
          brand_id: brand?.id ?? null,
        };
      });
      const { error: insertError } = await supabase.from("posts").insert(rows);
      if (insertError) throw insertError;
      toast.push("7 rascunhos agendados — vê no calendário");
      router.push("/calendario");
    } catch {
      toast.push("Não foi possível criar o calendário.", "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-3xl font-extrabold tracking-tight">
            <IconSparkle width={26} height={26} className="text-primary" />
            AngoSocial AI
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-2">
            Passa de uma ideia a uma publicação pronta. Cada pedido diz de onde veio: <b>IA</b> (fornecedor externo com
            chave configurada) ou <b>motor local</b> (regras do AngoSocial, sempre disponível).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button href="/ai/admin" variant="secondary" size="sm">
            Administração
          </Button>
          <Button href="/ferramentas" variant="ghost" size="sm">
            Ferramentas
          </Button>
        </div>
      </div>

      {/* estado real dos fornecedores */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <div className="flex items-center gap-2">
            <span className={cn("h-2.5 w-2.5 rounded-full", anyConfigured ? "bg-[#16A34A]" : "bg-[#D97706]")} />
            <span className="text-[13px] font-bold">
              {anyConfigured ? "IA ligada" : "IA por configurar — motor local activo"}
            </span>
          </div>
          {health?.providers.map((p) => (
            <span
              key={p.id}
              className={cn(
                "rounded-full border px-2.5 py-1 text-[11px] font-bold capitalize",
                p.configured ? "border-[#BBE3C8] bg-[#F2FBF5] text-[#166534]" : "border-border text-ink-2"
              )}
              title={p.configured ? `Modelos: ${p.models.join(", ")}` : "Chave não configurada nos secrets do Supabase"}
            >
              {p.id} · {p.configured ? "activo" : "sem chave"}
            </span>
          ))}
          <span className="tnum ml-auto text-[11px] font-bold text-ink-2">
            {usedToday} / {health?.daily_limit ?? "—"} pedidos hoje
          </span>
        </div>
        {!anyConfigured && (
          <p className="mt-2 border-t border-border pt-2 text-[11px] leading-relaxed text-ink-2">
            Para ligar os fornecedores, um administrador adiciona <code>OPENROUTER_API_KEY</code>,{" "}
            <code>GEMINI_API_KEY</code> ou <code>GROQ_API_KEY</code> nos secrets do projeto Supabase. Nenhuma chave passa pelo
            navegador. Só são usados modelos gratuitos da lista aprovada.
          </p>
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
        {/* formulário */}
        <Card className="space-y-3 p-4">
          <div>
            <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-ink-2">O que precisas</span>
            <div className="grid grid-cols-2 gap-1.5">
              {CAPABILITIES.map((c) => (
                <button
                  key={c.key}
                  onClick={() => {
                    setCap(c.key);
                    setResult(null);
                    setError(null);
                    setDraft("");
                  }}
                  aria-pressed={cap === c.key}
                  className={cn(
                    "rounded-[10px] border px-2.5 py-2 text-left text-[11px] font-bold leading-tight transition-colors",
                    cap === c.key ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2 hover:bg-surface-2"
                  )}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-ink-2">{capability.hint}</p>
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

          {(cap === "reescrever" || cap === "analisador") && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Texto</span>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={4}
                placeholder="Cola aqui o texto a trabalhar"
                className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
          )}

          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Marca</span>
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
              >
                <option value="">Sem marca</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Praça</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
              >
                {AI_CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Objectivo</span>
              <select
                value={objective}
                onChange={(e) => setObjective(e.target.value as LocalInput["objective"])}
                className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
              >
                <option value="vender">Vender</option>
                <option value="informar">Informar</option>
                <option value="inspirar">Inspirar</option>
                <option value="promocao">Promoção</option>
                <option value="evento">Evento</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Tom</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as LocalInput["tone"])}
                className="h-9 w-full rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
              >
                <option value="directo">Directo</option>
                <option value="próximo">Próximo</option>
                <option value="profissional">Profissional</option>
              </select>
            </label>
          </div>

          <div>
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Motor</span>
            <div className="flex gap-1.5">
              {(
                [
                  ["auto", "Automático"],
                  ["ia", "Só IA"],
                  ["local", "Só local"],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setMode(k)}
                  aria-pressed={mode === k}
                  className={cn(
                    "flex-1 rounded-full border px-2 py-1.5 text-[11px] font-bold transition-colors",
                    mode === k ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                  )}
                  title={k === "ia" && !anyConfigured ? "Nenhum fornecedor configurado" : undefined}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <Button className="w-full" onClick={() => run(false)} disabled={loading}>
            {loading ? "A processar…" : "Gerar"}
          </Button>
          {mode === "ia" && !anyConfigured && (
            <p className="text-[11px] font-semibold text-[#92400E]">
              Nenhum fornecedor tem chave. Muda para «Automático» para usar o motor local ou pede a um administrador para
              configurar as chaves.
            </p>
          )}
        </Card>

        {/* resultado */}
        <div className="space-y-4">
          <Card className="p-4">
            {loading && (
              <div className="flex items-center gap-2 py-8 text-sm text-ink-2">
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                A preparar o teu conteúdo…
              </div>
            )}

            {!loading && error && (
              <div className="rounded-[12px] border border-[#F3D5A5] bg-[#FDF6E9] p-3.5">
                <p className="text-[13px] font-bold text-[#92400E]">Não foi possível gerar com IA</p>
                <p className="mt-1 text-[12px] leading-relaxed text-[#92400E]">{error}</p>
                <Button size="sm" variant="secondary" className="mt-2" onClick={() => setMode("local")}>
                  Usar motor local
                </Button>
              </div>
            )}

            {!loading && !result && !error && (
              <div className="py-10 text-center">
                <p className="text-sm font-bold">Escolhe o que precisas e clica em Gerar</p>
                <p className="mx-auto mt-1 max-w-sm text-xs text-ink-2">
                  O resultado aparece aqui com a indicação do motor usado. Nada é aplicado ao teu projeto sem confirmação.
                </p>
              </div>
            )}

            {!loading && result && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide",
                      result.engine === "ia" ? "bg-primary-soft text-primary" : "bg-surface-2 text-ink-2"
                    )}
                  >
                    {result.engine === "ia" ? `IA · ${result.provider} · ${result.model}` : "Motor local AngoSocial"}
                  </span>
                  {result.latency_ms != null && (
                    <span className="tnum text-[11px] text-ink-2">{result.latency_ms} ms</span>
                  )}
                  <div className="ml-auto flex gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => copiar()}>
                      <IconCopy width={13} height={13} /> Copiar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => run(true)}>
                      <IconUndo width={13} height={13} /> Regenerar
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing((v) => !v)}>
                      {editing ? "Ver" : "Editar"}
                    </Button>
                  </div>
                </div>

                {editing ? (
                  <textarea
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    rows={12}
                    className="w-full rounded-[12px] border border-border bg-surface px-3 py-2 text-[13px] leading-relaxed outline-none focus:border-primary"
                  />
                ) : (
                  <pre className="max-h-[420px] overflow-auto whitespace-pre-wrap rounded-[12px] border border-border bg-surface-2/40 p-3 font-sans text-[13px] leading-relaxed">
                    {draft}
                  </pre>
                )}

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={enviarParaEditor} disabled={busy}>
                    <IconUpload width={14} height={14} /> Enviar para o editor
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => copiar()}>
                    Copiar
                  </Button>
                  {cap === "calendario" && (
                    <Button size="sm" variant="accent" onClick={criarCalendario} disabled={busy}>
                      <IconCheck width={14} height={14} /> Aprovar e criar 7 rascunhos
                    </Button>
                  )}
                </div>
                <p className="text-[11px] text-ink-2">
                  «Enviar para o editor» cria um rascunho novo — não altera nenhum projeto existente.
                </p>
              </div>
            )}
          </Card>

          <Card className="p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[13px] font-extrabold">Histórico</h2>
              <span className="text-[11px] text-ink-2">últimos 20 pedidos</span>
            </div>
            {history.length === 0 ? (
              <p className="py-4 text-xs text-ink-2">Ainda não há pedidos registados.</p>
            ) : (
              <ul className="divide-y divide-border">
                {history.map((h) => (
                  <li key={h.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-extrabold uppercase",
                        h.provider === "local" ? "bg-surface-2 text-ink-2" : "bg-primary-soft text-primary"
                      )}
                    >
                      {h.provider === "local" ? "local" : h.provider}
                    </span>
                    <span className="text-[12px] font-bold">{CAPABILITY_BY_KEY[h.feature]?.label ?? h.feature}</span>
                    <span className="tnum text-[11px] text-ink-2">{formatDateTime(h.created_at)}</span>
                    {h.status !== "ok" && (
                      <span className="rounded bg-[#FDECEC] px-1.5 py-0.5 text-[10px] font-bold text-[#991B1B]">
                        {h.status}
                        {h.error_code ? ` · ${h.error_code}` : ""}
                      </span>
                    )}
                    {h.output && (
                      <button
                        onClick={() => copiar(h.output ?? "")}
                        className="ml-auto text-[11px] font-bold text-primary hover:underline"
                      >
                        copiar
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

export type { Post };
