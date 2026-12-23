"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconAlert, IconCheck, IconTrash, IconZap } from "@/components/icons";
import { cn, formatDateTime } from "@/lib/utils";
import { aiGenerate, aiHealth, type AiHealth } from "@/lib/ai";
import { createClient } from "@/lib/supabase/client";

export type ProviderRow = {
  slug: string;
  label: string;
  adapter: string;
  env_key: string;
  enabled: boolean;
  ord: number;
  models: string[];
  notes: string | null;
  total: number;
  hoje: number;
  erros: number;
  ultimo_ok: string | null;
  lat_media: number | null;
};

type Limits = { daily: number; monthly: number; enabled: boolean };

/** Adaptadores que existem no código do gateway. Um fornecedor novo exige um adaptador novo. */
const CATALOG: Record<string, { label: string; envKey: string; models: string[] }> = {
  openrouter: {
    label: "OpenRouter",
    envKey: "OPENROUTER_API_KEY",
    models: ["nvidia/nemotron-3.5-super-vl:free", "google/gemma-4-31b-it:free", "openrouter/free"],
  },
  gemini: { label: "Google Gemini", envKey: "GEMINI_API_KEY", models: ["gemini-2.5-flash", "gemini-2.0-flash"] },
  groq: {
    label: "Groq",
    envKey: "GROQ_API_KEY",
    models: ["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"],
  },
  mistral: {
    label: "Mistral AI",
    envKey: "MISTRAL_API_KEY",
    models: ["mistral-small-latest", "open-mistral-nemo"],
  },
  cerebras: {
    label: "Cerebras",
    envKey: "CEREBRAS_API_KEY",
    models: ["llama-3.3-70b", "llama3.1-8b"],
  },
};

export function ProvidersClient({ providers, limits }: { providers: ProviderRow[]; limits: Limits }) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);

  const [rows, setRows] = useState<ProviderRow[]>(providers);
  const [form, setForm] = useState<Limits>(limits);
  const [saving, setSaving] = useState(false);
  const [savingLimits, setSavingLimits] = useState(false);
  const [health, setHealth] = useState<AiHealth | null>(null);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);
  const [newSlug, setNewSlug] = useState("");

  const disponiveis = Object.keys(CATALOG).filter((slug) => !rows.some((r) => r.slug === slug));
  const configured = (slug: string) => Boolean(health?.providers.find((p) => p.id === slug)?.configured);

  const ordenados = [...rows].sort((a, b) => a.ord - b.ord);
  const principal = ordenados.find((r) => r.enabled)?.slug ?? null;

  function patch(slug: string, changes: Partial<ProviderRow>) {
    setRows((prev) => prev.map((r) => (r.slug === slug ? { ...r, ...changes } : r)));
  }

  function move(slug: string, dir: -1 | 1) {
    const list = [...ordenados];
    const idx = list.findIndex((r) => r.slug === slug);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= list.length) return;
    const a = list[idx];
    const b = list[target];
    const ao = a.ord;
    const bo = b.ord;
    setRows((prev) =>
      prev.map((r) => (r.slug === a.slug ? { ...r, ord: bo } : r.slug === b.slug ? { ...r, ord: ao } : r))
    );
  }

  function tornarPrincipal(slug: string) {
    const list = ordenados.filter((r) => r.slug !== slug);
    const novo = [rows.find((r) => r.slug === slug)!, ...list].map((r, i) => ({ ...r, ord: i + 1 }));
    setRows(novo);
  }

  function adicionar() {
    const slug = newSlug || disponiveis[0];
    if (!slug || !CATALOG[slug]) return;
    const c = CATALOG[slug];
    setRows((prev) => [
      ...prev,
      {
        slug,
        label: c.label,
        adapter: slug,
        env_key: c.envKey,
        enabled: true,
        ord: Math.max(0, ...prev.map((r) => r.ord)) + 1,
        models: c.models,
        notes: null,
        total: 0,
        hoje: 0,
        erros: 0,
        ultimo_ok: null,
        lat_media: null,
      },
    ]);
    setNewSlug("");
    toast.push(`${c.label} adicionado — não esqueças de guardar.`);
  }

  function remover(slug: string) {
    if (!window.confirm(`Remover ${slug} da lista? O gateway deixa de o tentar.`)) return;
    setRows((prev) => prev.filter((r) => r.slug !== slug).map((r, i) => ({ ...r, ord: i + 1 })));
  }

  async function guardar() {
    setSaving(true);
    const payload = ordenados.map((r) => ({
      slug: r.slug,
      label: r.label,
      adapter: r.adapter,
      env_key: r.env_key,
      enabled: r.enabled,
      ord: r.ord,
      models: r.models.filter(Boolean),
      notes: r.notes ?? "",
    }));
    const { error } = await supabase.rpc("ai_admin_save_providers", { payload });
    setSaving(false);
    if (error) {
      toast.push(
        error.code === "42501" ? "Sem permissão: só administradores alteram fornecedores." : "Não foi possível guardar.",
        "error"
      );
      return;
    }
    toast.push("Fornecedores guardados — o gateway já usa a nova ordem.");
    router.refresh();
  }

  async function guardarLimites() {
    setSavingLimits(true);
    const { error } = await supabase.rpc("ai_admin_set_limits", {
      p_daily: Math.max(1, Number(form.daily) || 1),
      p_monthly: Math.max(1, Number(form.monthly) || 1),
      p_enabled: form.enabled,
    });
    setSavingLimits(false);
    if (error) {
      toast.push(error.code === "42501" ? "Sem permissão." : "Não foi possível guardar os limites.", "error");
      return;
    }
    toast.push("Limites actualizados");
    router.refresh();
  }

  async function testarLigacao() {
    setTesting(true);
    setTestResult(null);
    try {
      const h = await aiHealth();
      setHealth(h);
      const configurados = h.providers.filter((p) => p.configured).map((p) => p.id);
      if (!configurados.length) {
        setTestResult("Nenhum fornecedor tem chave nos secrets. A app usa o motor local.");
      } else {
        const r = await aiGenerate({ feature: "teste", prompt: "Responde apenas: ligação ok" });
        setTestResult(
          `Respondeu ${r.provider} · ${r.model} em ${r.latency_ms ?? "?"} ms (${r.text.slice(0, 40)}). Chaves activas: ${configurados.join(", ")}.`
        );
      }
    } catch (err) {
      const e = err as { code?: string; message?: string };
      setTestResult(`Falhou: ${e.code ?? ""} ${e.message ?? ""}`.trim());
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={guardar} disabled={saving}>
            {saving ? "A guardar…" : "Guardar fornecedores"}
          </Button>
          <Button size="sm" variant="secondary" onClick={testarLigacao} disabled={testing}>
            <IconZap width={14} height={14} /> {testing ? "A testar…" : "Testar ligação"}
          </Button>
          <span className="ml-auto text-[11px] text-ink-2">
            Principal: <b>{principal ?? "nenhum"}</b> · ordem: {ordenados.filter((r) => r.enabled).map((r) => r.slug).join(" → ") || "—"}
          </span>
        </div>
        {testResult && (
          <p className="mt-2 rounded-lg bg-surface-2 px-3 py-2 text-[12px] font-semibold text-ink-2">{testResult}</p>
        )}
        <p className="mt-2 text-[11px] leading-relaxed text-ink-2">
          O primeiro fornecedor activo é o principal. Se falhar (sem chave, 429, resposta vazia), o gateway tenta o seguinte
          pela ordem definida. Adaptadores disponíveis: <b>openrouter</b>, <b>gemini</b>, <b>groq</b> — um fornecedor novo exige
          um adaptador novo no código da Edge Function.
        </p>
      </Card>

      <div className="space-y-3">
        {ordenados.map((r, idx) => (
          <Card key={r.slug} className="p-4">
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex items-center gap-2">
                <span className="tnum grid h-7 w-7 place-items-center rounded-full bg-surface-2 text-[12px] font-extrabold">
                  {idx + 1}
                </span>
                <div>
                  <p className="flex items-center gap-2 text-sm font-extrabold">
                    {r.label}
                    {principal === r.slug && r.enabled && (
                      <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold uppercase text-primary">
                        principal
                      </span>
                    )}
                  </p>
                  <p className="tnum text-[11px] text-ink-2">
                    {r.slug} · {r.env_key}
                  </p>
                </div>
              </div>

              <div className="ml-auto flex flex-wrap items-center gap-1.5">
                <span
                  className={cn(
                    "rounded-full border px-2 py-0.5 text-[10px] font-bold",
                    configured(r.slug) ? "border-[#BBE3C8] bg-[#F2FBF5] text-[#166534]" : "border-border text-ink-2"
                  )}
                >
                  {configured(r.slug) ? "chave ligada" : health ? "sem chave" : "estado desconhecido"}
                </span>
                <button
                  onClick={() => patch(r.slug, { enabled: !r.enabled })}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-bold transition-colors",
                    r.enabled ? "bg-primary text-white" : "border border-border text-ink-2"
                  )}
                  aria-pressed={r.enabled}
                >
                  {r.enabled ? "activo" : "inactivo"}
                </button>
                <Button size="sm" variant="ghost" onClick={() => move(r.slug, -1)} disabled={idx === 0} aria-label="Subir">
                  ↑
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => move(r.slug, 1)}
                  disabled={idx === ordenados.length - 1}
                  aria-label="Descer"
                >
                  ↓
                </Button>
                <Button size="sm" variant="secondary" onClick={() => tornarPrincipal(r.slug)} disabled={idx === 0}>
                  Tornar principal
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remover(r.slug)} aria-label="Remover">
                  <IconTrash width={14} height={14} />
                </Button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,260px)]">
              <label className="block">
                <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">
                  Modelos (um por linha, pela ordem de tentativa)
                </span>
                <textarea
                  value={r.models.join("\n")}
                  onChange={(e) =>
                    patch(r.slug, { models: e.target.value.split("\n").map((m) => m.trim()).filter(Boolean) })
                  }
                  rows={Math.max(3, r.models.length)}
                  className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-[12px] outline-none focus:border-primary"
                />
              </label>

              <div className="grid grid-cols-2 gap-1.5 self-start text-[11px]">
                {[
                  ["pedidos hoje", r.hoje],
                  ["total", r.total],
                  ["erros", r.erros],
                  ["lat. média", r.lat_media ? `${r.lat_media} ms` : "—"],
                ].map(([label, value]) => (
                  <div key={String(label)} className="rounded-lg bg-surface-2/70 px-2.5 py-1.5">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-ink-2">{label}</p>
                    <p className="tnum text-[13px] font-extrabold">{value}</p>
                  </div>
                ))}
                <p className="col-span-2 text-[11px] text-ink-2">
                  Último sucesso: {r.ultimo_ok ? formatDateTime(r.ultimo_ok) : "—"}
                </p>
              </div>
            </div>

            {r.notes && <p className="mt-2 text-[11px] leading-relaxed text-ink-2">{r.notes}</p>}
          </Card>
        ))}
      </div>

      <Card className="p-4">
        <h2 className="text-[13px] font-extrabold">Adicionar fornecedor</h2>
        {disponiveis.length === 0 ? (
          <p className="mt-1 text-[12px] text-ink-2">Todos os adaptadores do gateway já estão na lista.</p>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={newSlug || disponiveis[0]}
              onChange={(e) => setNewSlug(e.target.value)}
              className="h-9 rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
            >
              {disponiveis.map((slug) => (
                <option key={slug} value={slug}>
                  {CATALOG[slug].label} ({slug})
                </option>
              ))}
            </select>
            <Button size="sm" onClick={adicionar}>
              Adicionar
            </Button>
            <span className="text-[11px] text-ink-2">
              Entra inactivo até guardares e a chave existir nos secrets.
            </span>
          </div>
        )}
      </Card>

      <Card className="p-4">
        <h2 className="text-[13px] font-extrabold">Limites de utilização</h2>
        <p className="mt-1 text-[11px] text-ink-2">
          Valem para todos os utilizadores (cada conta pode ter um limite próprio em <code>profiles.ai_daily_limit</code>). Só
          administradores escrevem aqui — a função SQL verifica o papel.
        </p>
        <div className="mt-3 flex flex-wrap items-end gap-3">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Pedidos por dia</span>
            <input
              type="number"
              min={1}
              value={form.daily}
              onChange={(e) => setForm({ ...form, daily: Number(e.target.value) })}
              className="tnum h-9 w-28 rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Pedidos por mês</span>
            <input
              type="number"
              min={1}
              value={form.monthly}
              onChange={(e) => setForm({ ...form, monthly: Number(e.target.value) })}
              className="tnum h-9 w-28 rounded-lg border border-border bg-surface px-2 text-[13px] outline-none focus:border-primary"
            />
          </label>
          <button
            onClick={() => setForm({ ...form, enabled: !form.enabled })}
            className={cn(
              "h-9 rounded-full px-3 text-[12px] font-bold",
              form.enabled ? "bg-primary text-white" : "border border-border text-ink-2"
            )}
            aria-pressed={form.enabled}
          >
            {form.enabled ? "IA ligada" : "IA desligada"}
          </button>
          <Button size="sm" onClick={guardarLimites} disabled={savingLimits}>
            {savingLimits ? "A guardar…" : "Guardar limites"}
          </Button>
        </div>
        {!form.enabled && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#92400E]">
            <IconAlert width={13} height={13} /> Com a IA desligada o gateway responde <code>desativada</code> e o painel cai no
            motor local.
          </p>
        )}
        {form.daily > 40 && (
          <p className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold text-[#92400E]">
            <IconAlert width={13} height={13} /> Acima de ~40/dia o plano gratuito do Groq/OpenRouter pode começar a devolver
            429 — o fallback cobre, mas a qualidade cai.
          </p>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink-2">
          <IconCheck width={13} height={13} /> Alterações ficam registadas no servidor e aplicam-se ao pedido seguinte.
        </p>
      </Card>
    </div>
  );
}
