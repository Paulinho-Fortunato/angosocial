"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconPlus, IconSparkle, IconTrash } from "@/components/icons";
import { cn, formatDate } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { aiGenerate } from "@/lib/ai";

export type Competitor = {
  id: string;
  name: string;
  channel: string | null;
  handle: string | null;
  sector: string | null;
  reference_url: string | null;
  strengths: string | null;
  weaknesses: string | null;
  post_types: string[];
  notes: string | null;
  last_reviewed: string | null;
};

type Draft = Omit<Competitor, "id"> & { id?: string };

const EMPTY: Draft = {
  name: "",
  channel: "Instagram",
  handle: "",
  sector: "",
  reference_url: "",
  strengths: "",
  weaknesses: "",
  post_types: [],
  notes: "",
  last_reviewed: null,
};

const POST_TYPES = [
  "Carrossel",
  "Reel / vídeo curto",
  "Story",
  "Estático",
  "Bastidores",
  "Promoção",
  "Testemunho",
  "Tutorial",
  "Sorteio",
];

export type SnapshotResumo = {
  competitor_id: string | null;
  handle: string | null;
  followers: number | null;
  posts: { texto: string; gostos: number }[];
  metodo: string;
  fetched_at: string;
};

export function CompetitorsClient({
  competitors,
  own,
  brandNames,
  snapshots = [],
}: {
  competitors: Competitor[];
  own: { total: number; por_formato: Record<string, number>; publicadas: number; agendadas: number; hashtags: string[] };
  brandNames: string[];
  snapshots?: SnapshotResumo[];
}) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);

  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => (d ? { ...d, [k]: v } : d));

  async function save() {
    if (!draft) return;
    if (!draft.name.trim()) {
      toast.push("Dá um nome ao concorrente.", "error");
      return;
    }
    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      channel: draft.channel || null,
      handle: draft.handle?.trim() || null,
      sector: draft.sector?.trim() || null,
      reference_url: draft.reference_url?.trim() || null,
      strengths: draft.strengths?.trim() || null,
      weaknesses: draft.weaknesses?.trim() || null,
      post_types: draft.post_types,
      notes: draft.notes?.trim() || null,
      last_reviewed: draft.last_reviewed || null,
    };
    const { error } = draft.id
      ? await supabase.from("competitors").update(payload).eq("id", draft.id)
      : await supabase.from("competitors").insert(payload);
    setSaving(false);
    if (error) {
      toast.push("Não foi possível guardar.", "error");
      return;
    }
    toast.push(draft.id ? "Concorrente actualizado" : "Concorrente registado");
    setDraft(null);
    router.refresh();
  }

  async function remove(id: string) {
    if (!window.confirm("Remover este concorrente?")) return;
    await supabase.from("competitors").delete().eq("id", id);
    toast.push("Removido");
    router.refresh();
  }

  const tiposDeles = Array.from(new Set(competitors.flatMap((c) => c.post_types)));
  const meus = Object.keys(own.por_formato);
  const queElesUsamEuNao = tiposDeles.filter((t) => !meus.some((m) => m.toLowerCase().includes(t.toLowerCase().split(" ")[0])));
  const topFormato = Object.entries(own.por_formato).sort((a, b) => b[1] - a[1])[0];

  function gerarAnaliseLocal() {
    if (!competitors.length) {
      setAnalysis("Regista pelo menos um concorrente para comparar.");
      return;
    }
    const linhas = [
      `O TEU CONTEÚDO: ${own.total} publicações (${own.publicadas} publicadas, ${own.agendadas} agendadas).`,
      topFormato ? `Formato dominante: ${topFormato[0]} (${topFormato[1]}).` : "Ainda sem formato dominante.",
      `Hashtags mais usadas: ${own.hashtags.slice(0, 6).join(" ") || "—"}.`,
      "",
      `CONCORRENTES REGISTADOS (${competitors.length}):`,
      ...competitors.map(
        (c) =>
          `• ${c.name}${c.channel ? ` (${c.channel}${c.handle ? ` ${c.handle}` : ""})` : ""} — tipos: ${
            c.post_types.join(", ") || "não registado"
          }. Forças: ${c.strengths || "—"}. Fraquezas: ${c.weaknesses || "—"}.`
      ),
      "",
      "LACUNAS E OPORTUNIDADES:",
      queElesUsamEuNao.length
        ? `• Formatos que eles usam e tu ainda não: ${queElesUsamEuNao.join(", ")}.`
        : "• Cobres os formatos registados pelos concorrentes.",
      competitors.length && !competitors.some((c) => c.post_types.includes("Testemunho"))
        ? "• Nenhum concorrente registado usa testemunhos — é um espaço livre."
        : "• Testemunhos já são usados; diferencia pelo detalhe e pelos números.",
      own.agendadas === 0
        ? "• Não tens nada agendado: a regularidade é a arma mais barata contra concorrentes."
        : `• Tens ${own.agendadas} publicações agendadas — mantém a cadência.`,
    ];
    setAnalysis(linhas.join("\n"));
  }

  async function gerarAnaliseIa() {
    setAiBusy(true);
    setAiAnalysis(null);
    try {
      const res = await aiGenerate({
        feature: "analise-concorrencia",
        prompt: `Analisa a estratégia de conteúdo com base nestes dados que eu registei. Não inventes métricas.\n\n${snapshots.length ? `DADOS IMPORTADOS DAS REDES (snapshots, mais recente primeiro):\n${snapshots
            .slice(0, 10)
            .map(
              (s) =>
                `- ${competitors.find((c) => c.id === s.competitor_id)?.name ?? "referência"} @${s.handle ?? "—"}: ${
                  s.followers ?? "—"
                } seguidores; método ${s.metodo}; ${s.posts.length} publicações importadas${
                  s.posts.length ? `; exemplos: ${s.posts.slice(0, 3).map((p) => `${p.texto.slice(0, 90)} (${p.gostos} gostos)`).join(" | ")}` : ""
                }`
            )
            .join("\n")}\n\n` : ""}O MEU CONTEÚDO: ${own.total} publicações (${own.publicadas} publicadas, ${own.agendadas} agendadas); formatos: ${JSON.stringify(
          own.por_formato
        )}; hashtags: ${own.hashtags.slice(0, 8).join(" ")}.\n\nCONCORRENTES:\n${competitors
          .map(
            (c) =>
              `- ${c.name} (${c.channel ?? "?"} ${c.handle ?? ""}, sector ${c.sector ?? "?"}): tipos ${c.post_types.join(
                "/"
              )}; forças: ${c.strengths ?? "—"}; fraquezas: ${c.weaknesses ?? "—"}; notas: ${c.notes ?? "—"}`
          )
          .join("\n")}\n\nDevolve: 3 diferenças claras, 3 oportunidades concretas e 3 ideias de publicação para esta semana.`,
      });
      setAiAnalysis(res.text);
      toast.push(`Análise gerada por ${res.provider ?? "IA"}`);
    } catch (err) {
      const e = err as { code?: string; message?: string };
      toast.push(
        e.code === "sem_fornecedor" ? "IA sem chaves — usa a análise local." : e.message ?? "Falha na IA.",
        "error"
      );
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Card className="border-primary/40 bg-primary-soft/40 p-4">
        <p className="text-[12px] leading-relaxed text-ink-2">
          <b className="text-ink">Como funciona:</b> a app tenta ler apenas o que cada perfil deixa público e permite registar observações verificáveis. As métricas da Graph API correspondem às contas que autorizaste, não aos perfis dos concorrentes. Quando a rede bloqueia a leitura, a app indica-o — não inventa números.
        </p>
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" onClick={() => setDraft({ ...EMPTY })}>
          <IconPlus width={14} height={14} /> Registar concorrente
        </Button>
        <Button size="sm" variant="secondary" onClick={gerarAnaliseLocal} disabled={!competitors.length}>
          Comparar (local)
        </Button>
        <Button size="sm" variant="secondary" onClick={gerarAnaliseIa} disabled={aiBusy || !competitors.length}>
          <IconSparkle width={14} height={14} /> {aiBusy ? "A analisar…" : "Análise com IA"}
        </Button>
        <span className="ml-auto text-[11px] text-ink-2">
          {competitors.length} registados · o teu conteúdo: {own.total} publicações
          {brandNames.length ? ` · marcas: ${brandNames.join(", ")}` : ""}
        </span>
      </div>

      {analysis && (
        <Card className="p-4">
          <div className="mb-2 flex items-center">
            <h2 className="text-[13px] font-extrabold">Comparação</h2>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => copyToClipboard(analysis, toast)}>
              Copiar
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-[10px] border border-border bg-surface-2/40 p-3 font-sans text-[13px] leading-relaxed">
            {analysis}
          </pre>
        </Card>
      )}

      {aiAnalysis && (
        <Card className="p-4">
          <div className="mb-2 flex items-center">
            <h2 className="text-[13px] font-extrabold">Análise da IA</h2>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => copyToClipboard(aiAnalysis, toast)}>
              Copiar
            </Button>
          </div>
          <pre className="whitespace-pre-wrap rounded-[10px] border border-border bg-surface-2/40 p-3 font-sans text-[13px] leading-relaxed">
            {aiAnalysis}
          </pre>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {competitors.map((c) => (
          <Card key={c.id} className="space-y-2 p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold">{c.name}</p>
                <p className="truncate text-[11px] text-ink-2">
                  {[c.channel, c.handle].filter(Boolean).join(" · ") || "canal não indicado"}
                  {c.sector ? ` · ${c.sector}` : ""}
                </p>
              </div>
              <div className="ml-auto flex gap-1">
                <Button size="sm" variant="ghost" onClick={() => setDraft({ ...EMPTY, ...c })}>
                  Editar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => remove(c.id)} aria-label="Remover">
                  <IconTrash width={13} height={13} />
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1">
              {c.post_types.length ? (
                c.post_types.map((t) => (
                  <span key={t} className="rounded-full bg-surface-2 px-2 py-0.5 text-[10px] font-bold">
                    {t}
                  </span>
                ))
              ) : (
                <span className="text-[11px] text-ink-2">sem formatos registados</span>
              )}
            </div>
            {c.strengths && <p className="text-[11px] leading-relaxed"><b>Forças:</b> {c.strengths}</p>}
            {c.weaknesses && <p className="text-[11px] leading-relaxed"><b>Fraquezas:</b> {c.weaknesses}</p>}
            <p className="text-[10px] text-ink-2">
              revisto {c.last_reviewed ? formatDate(c.last_reviewed) : "—"}
              {c.reference_url ? " · link registado" : ""}
            </p>
          </Card>
        ))}
        {competitors.length === 0 && (
          <Card className="p-6 text-sm text-ink-2 md:col-span-2 xl:col-span-3">
            Ainda não registaste concorrentes. Começa por dois ou três que a tua audiência também segue.
          </Card>
        )}
      </div>

      {draft && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onClick={() => setDraft(null)}>
          <div
            className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[16px] bg-surface p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <h2 className="text-lg font-extrabold">{draft.id ? "Editar concorrente" : "Registar concorrente"}</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Nome">
                <input value={draft.name} onChange={(e) => set("name", e.target.value)} className="input" placeholder="Ex.: Pastelaria Bairro" />
              </Field>
              <Field label="Canal">
                <select value={draft.channel ?? ""} onChange={(e) => set("channel", e.target.value)} className="input">
                  {["Instagram", "Facebook", "TikTok", "WhatsApp", "YouTube", "Google Maps", "Outro"].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Perfil / handle">
                <input value={draft.handle ?? ""} onChange={(e) => set("handle", e.target.value)} className="input" placeholder="@pastelariabairro" />
              </Field>
              <Field label="Sector">
                <input value={draft.sector ?? ""} onChange={(e) => set("sector", e.target.value)} className="input" placeholder="Restauração" />
              </Field>
              <Field label="Link (opcional)">
                <input value={draft.reference_url ?? ""} onChange={(e) => set("reference_url", e.target.value)} className="input" placeholder="https://…" />
              </Field>
              <Field label="Última revisão">
                <input
                  type="date"
                  value={draft.last_reviewed ?? ""}
                  onChange={(e) => set("last_reviewed", e.target.value || null)}
                  className="input"
                />
              </Field>
            </div>

            <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-ink-2">Formatos que usa</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {POST_TYPES.map((t) => {
                const on = draft.post_types.includes(t);
                return (
                  <button
                    key={t}
                    onClick={() =>
                      set("post_types", on ? draft.post_types.filter((x) => x !== t) : [...draft.post_types, t])
                    }
                    aria-pressed={on}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] font-bold",
                      on ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                    )}
                  >
                    {t}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <Field label="Forças observadas">
                <textarea value={draft.strengths ?? ""} onChange={(e) => set("strengths", e.target.value)} rows={3} className="input" />
              </Field>
              <Field label="Fraquezas observadas">
                <textarea value={draft.weaknesses ?? ""} onChange={(e) => set("weaknesses", e.target.value)} rows={3} className="input" />
              </Field>
            </div>
            <Field label="Notas">
              <textarea value={draft.notes ?? ""} onChange={(e) => set("notes", e.target.value)} rows={2} className="input" />
            </Field>

            <div className="mt-4 flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Cancelar
              </Button>
              <Button onClick={save} disabled={saving}>
                {saving ? "A guardar…" : "Guardar"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">{label}</span>
      {children}
    </label>
  );
}

function copyToClipboard(text: string, toast: { push: (b: string, k?: "error") => void }) {
  navigator.clipboard.writeText(text);
  toast.push("Copiado");
}
