"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { IconCheck, IconSparkle } from "@/components/icons";
import { cn } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";
import { aiGenerate } from "@/lib/ai";
import type { Brand } from "@/lib/types";

type Idea = { id: string; group: string; title: string; angle: string; format: string };

const THEMES = [
  "Problema → solução em 30 segundos",
  "Antes e depois com números reais",
  "Um dia na vida da equipa",
  "O erro mais comum de quem compra {tema}",
  "Como escolhemos o que vendemos",
  "Preço explicado: para onde vai o dinheiro",
  "Cliente que voltou três vezes",
  "Comparação honesta: nós vs. alternativa",
  "O que ninguém mostra sobre {tema}",
  "Checklist antes de comprar",
  "Perguntas que recebemos todas as semanas",
  "Feito em Angola: quem faz o quê",
];

const FORMATS = [
  "Carrossel de 5 slides",
  "Story com sondagem",
  "Reel de 15 segundos",
  "Publicação estática com título grande",
  "Vídeo curto de bastidores",
  "Antes/depois em duas imagens",
];

const TRENDS = [
  "Datas: 4 de Abril (paz), 11 de Novembro (independência), 25 de Setembro (herói nacional)",
  "Época das chuvas: conteúdo útil sobre deslocações e planos B",
  "Volta às aulas: material, rotinas e orçamento familiar",
  "Kwanza e preços: falar de valor sem falar de desconto",
  "Futebol e feriados: publicar onde a audiência já está",
  "Sazonalidade local: mercado, praia e festas de bairro",
  "Música angolana e playlists da marca",
  "Novos negócios de bairro: parcerias e vizinhança",
];

const PROMPTS = [
  "Qual é o teu maior problema com {tema}?",
  "Preferes A ou B? Comenta a letra",
  "Marca alguém que precisa de ver isto",
  "O que querias que existisse em {cidade}?",
  "Adivinha o preço — resposta amanhã",
];

const CITIES = ["Luanda", "Benguela", "Huambo", "Lubango", "Cabinda", "Malanje"];

function mix<T>(arr: T[], seed: number): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.abs((seed * 9301 + i * 49297) % (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function IdeasClient({ brands }: { brands: Brand[] }) {
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);

  const [seed, setSeed] = useState(1);
  const [topic, setTopic] = useState("");
  const [city, setCity] = useState("Luanda");
  const [brandId, setBrandId] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [aiText, setAiText] = useState<string | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [busy, setBusy] = useState(false);

  const brand = brands.find((b) => b.id === brandId) ?? null;
  const tema = topic.trim() || brand?.sector || "o nosso produto";

  const ideas = useMemo<Idea[]>(() => {
    const g = (group: string, list: string[], angle: string, format: string, pre = "") =>
      mix(list, seed + group.length).map((title, i) => ({
        id: `${group}-${seed}-${i}`,
        group,
        title: title.replace(/\{tema\}/g, tema).replace(/\{cidade\}/g, city),
        angle,
        format: pre || format,
      }));

    return [
      ...g("Temas", THEMES, `Conteúdo sobre ${tema} para ${brand?.audience || "a tua audiência"}.`, "Carrossel de 5 slides").slice(0, 8),
      ...g("Formatos", FORMATS, "Mesma mensagem, formato diferente — testa o que a audiência prefere.", "", "Publicação estática").slice(0, 5),
      ...g("Tendências e datas", TRENDS, "Aproveita o calendário angolano e o que está a acontecer.", "Story").slice(0, 5),
      ...g("Perguntas à audiência", PROMPTS, "Conversa directa: comentários e mensagens sobem o alcance.", "Story com sondagem").slice(0, 5),
    ];
  }, [seed, tema, city, brand]);

  function toggle(id: string) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function gerarComIa() {
    setAiBusy(true);
    setAiText(null);
    try {
      const res = await aiGenerate({
        feature: "ideias",
        prompt: `Dá 8 ideias de publicações para ${brand?.name ?? "uma marca angolana"} sobre ${tema} dirigidas a ${brand?.audience ?? "clientes"} em ${city}, no tom ${brand?.tone ?? "próximo"}. Para cada ideia: título e formato sugerido.`,
        brandId: brand?.id ?? null,
      });
      setAiText(res.text);
      toast.push(`Ideias geradas por ${res.provider ?? "IA"}`);
    } catch (err) {
      const e = err as { code?: string; message?: string };
      setAiText(null);
      toast.push(
        e.code === "sem_fornecedor" || e.code === "todos_falharam"
          ? "IA indisponível agora — as ideias do motor local continuam válidas."
          : e.message ?? "Falha na IA.",
        "error"
      );
    } finally {
      setAiBusy(false);
    }
  }

  async function criarRascunhos() {
    const chosen = ideas.filter((i) => selected.includes(i.id));
    if (!chosen.length) return;
    setBusy(true);
    try {
      const rows = chosen.map((i) => ({
        title: i.title.slice(0, 90),
        format: "ig-square",
        width: 1080,
        height: 1080,
        canvas: { bg: "#FFFFFF", elements: [], version: 1 },
        pages: [{ bg: "#FFFFFF", elements: [], version: 1 }],
        caption: `${i.title}\n\nÂngulo: ${i.angle}\nFormato sugerido: ${i.format}`,
        status: "rascunho",
        brand_id: brand?.id ?? null,
      }));
      const { error } = await supabase.from("posts").insert(rows);
      if (error) throw error;
      toast.push(`${rows.length} rascunhos criados`);
      setSelected([]);
      router.push("/conteudos");
    } catch {
      toast.push("Não foi possível criar os rascunhos.", "error");
    } finally {
      setBusy(false);
    }
  }

  const groups = Array.from(new Set(ideas.map((i) => i.group)));

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Tema</span>
            <input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder={`Ex.: ${brand?.sector ?? "pastelaria"}`}
              className="h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-ink-2">Marca</span>
            <select
              value={brandId}
              onChange={(e) => setBrandId(e.target.value)}
              className="h-10 w-full rounded-lg border border-border bg-surface px-2 text-[13px]"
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
              className="h-10 w-full rounded-lg border border-border bg-surface px-2 text-[13px]"
            >
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end gap-2">
            <Button size="sm" variant="secondary" onClick={() => setSeed((s) => s + 1)} className="flex-1">
              Outras ideias
            </Button>
            <Button size="sm" onClick={gerarComIa} disabled={aiBusy} className="flex-1">
              <IconSparkle width={14} height={14} /> {aiBusy ? "…" : "Com IA"}
            </Button>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-ink-2">
          {ideas.length} ideias para «{tema}» em {city}. O motor local é determinístico: cada clique em «Outras ideias» muda a
          ordem e a combinação. «Com IA» pede ideias novas ao fornecedor activo.
        </p>
      </Card>

      {aiText && (
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <h2 className="text-[13px] font-extrabold">Sugestões da IA</h2>
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setAiText(null)}>
              Fechar
            </Button>
          </div>
          <pre className="max-h-72 overflow-auto whitespace-pre-wrap rounded-[10px] border border-border bg-surface-2/40 p-3 font-sans text-[13px] leading-relaxed">
            {aiText}
          </pre>
        </Card>
      )}

      {groups.map((group) => (
        <section key={group}>
          <h2 className="mb-2 text-[13px] font-extrabold uppercase tracking-wide text-ink-2">{group}</h2>
          <div className="grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {ideas
              .filter((i) => i.group === group)
              .map((i) => {
                const on = selected.includes(i.id);
                return (
                  <button
                    key={i.id}
                    onClick={() => toggle(i.id)}
                    aria-pressed={on}
                    className={cn(
                      "card flex flex-col gap-1 p-3 text-left transition-colors",
                      on ? "border-primary bg-primary-soft/50" : "hover:border-primary/40"
                    )}
                  >
                    <span className="flex items-start gap-2">
                      <span
                        className={cn(
                          "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border",
                          on ? "border-primary bg-primary text-white" : "border-border"
                        )}
                      >
                        {on && <IconCheck width={11} height={11} />}
                      </span>
                      <span className="text-[13px] font-bold leading-snug">{i.title}</span>
                    </span>
                    <span className="pl-6 text-[11px] text-ink-2">{i.format}</span>
                  </button>
                );
              })}
          </div>
        </section>
      ))}

      <div className="sticky bottom-4 flex flex-wrap items-center gap-2 rounded-[12px] border border-border bg-surface/95 p-3 shadow-[var(--shadow-lift)] backdrop-blur">
        <span className="text-[12px] font-bold">{selected.length} seleccionadas</span>
        <Button size="sm" onClick={criarRascunhos} disabled={!selected.length || busy} className="ml-auto">
          {busy ? "A criar…" : `Criar ${selected.length || ""} rascunhos`}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setSelected([])} disabled={!selected.length}>
          Limpar
        </Button>
      </div>
    </div>
  );
}
