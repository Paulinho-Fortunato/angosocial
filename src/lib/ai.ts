"use client";

import { createClient } from "@/lib/supabase/client";
import type { Brand } from "@/lib/types";
import {
  analyseContent,
  buildHashtags,
  CITIES,
  generateCaptions,
  type CaptionObjective,
  type CaptionTone,
} from "@/lib/content-tools";
import type { CanvasDoc } from "@/lib/types";

/**
 * Normaliza texto vindo dos fornecedores: sem negritos de markdown, sem cabeçalhos
 * com cardinal, listas com asterisco passam a «•». Aplicado a toda a saída (IA e
 * histórico), para o painel, a legenda e o editor receberem texto limpo.
 */
export function cleanAiText(raw: string): string {
  return String(raw ?? "")
    .replace(/\r\n/g, "\n")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/__(.+?)__/g, "$1")
    .replace(/^#{1,6}\s*/gm, "")
    .replace(/^\s*[-*]\s+/gm, "• ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/* ————————————————— Gateway ————————————————— */
export type AiProviderId = "openrouter" | "gemini" | "groq" | "mistral" | "cerebras";

export type AiHealth = {
  enabled: boolean;
  providers: { id: AiProviderId; configured: boolean; models: string[] }[];
  daily_limit: number;
  monthly_limit: number;
};

export type AiResult = {
  text: string;
  engine: "ia" | "local";
  provider?: string;
  model?: string;
  latency_ms?: number;
  aviso?: string;
};

const FN_URL = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/ai-gateway`;

async function callGateway(payload: Record<string, unknown>) {
  const supabase = createClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) throw Object.assign(new Error("Sessão expirada. Entra outra vez."), { code: "sem_sessao" });
  const res = await fetch(FN_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw Object.assign(new Error(data.error ?? "Falha no serviço de IA."), {
      code: data.code ?? `http_${res.status}`,
      tentativas: data.tentativas,
    });
  }
  return data;
}

export async function aiHealth(): Promise<AiHealth> {
  return callGateway({ action: "health" });
}

export async function aiGenerate(input: {
  feature: string;
  prompt: string;
  brandId?: string | null;
}): Promise<AiResult> {
  const data = await callGateway(input);
  return {
    text: cleanAiText(String(data.text ?? "")),
    engine: "ia",
    provider: data.provider,
    model: data.model,
    latency_ms: data.latency_ms,
  };
}

/* ————————————————— Capacidades ————————————————— */
export type Capability = {
  key: string;
  label: string;
  hint: string;
  icon: string;
  /** como pedir à IA */
  aiPrompt: (i: LocalInput) => string;
  /** motor local determinístico (sempre disponível) */
  local: (i: LocalInput) => string;
};

export type LocalInput = {
  topic: string;
  text: string;
  brand: Brand | null;
  city: string;
  audience: string;
  objective: CaptionObjective;
  tone: CaptionTone;
  brandName: string;
};

const base = (i: LocalInput) => i.topic.trim() || "o nosso novo produto";
/** Remove a praça do fim do público («jovens em Luanda» → «jovens») para não duplicar a cidade. */
const who = (i: LocalInput) =>
  i.audience.trim().replace(/\s+em\s+[^,;]+$/i, "").trim() || "clientes";
const city = (i: LocalInput) => i.city || "Luanda";

const IDEAS = [
  "Apresentar o produto com um problema do dia-a-dia",
  "Mostrar os bastidores da preparação",
  "Testemunho de cliente em vídeo curto",
  "Comparação antes/depois com números",
  "Pergunta à audiência: «qual preferes?»",
  "Mini-tutorial em três passos",
  "Promoção-relâmpago válida por 24 horas",
  "Data comemorativa local com mensagem da marca",
];

const REWRITE = {
  curto: (t: string) =>
    t
      .split(/(?<=[.!?])\s+/)
      .slice(0, 2)
      .join(" ")
      .slice(0, 220),
  formal: (t: string) =>
    t
      .replace(/\bqueres\b/gi, "pretende")
      .replace(/\bpodes\b/gi, "pode")
      .replace(/\btens\b/gi, "tem")
      .replace(/\bvais\b/gi, "irá")
      .replace(/\bgiro\b/gi, "interessante"),
  entusiasta: (t: string) =>
    t
      .replace(/\./g, "!")
      .replace(/!/g, "!")
      .slice(0, 260) + " Não percas!",
};

export const CAPABILITIES: Capability[] = [
  {
    key: "publicacoes",
    label: "Gerar publicações",
    hint: "Título, apoio e chamada para uma peça",
    icon: "post",
    aiPrompt: (i) =>
      `Cria o texto para uma publicação de Instagram da marca ${i.brandName} sobre ${base(i)} para ${who(i)} em ${city(i)}. Devolve: título (máx. 6 palavras), subtítulo (1 linha) e chamada para acção.`,
    local: (i) =>
      [
        `TÍTULO: ${base(i)}`,
        `APOIO: Para ${who(i)} em ${city(i)} — ${i.objective === "vender" ? "feito para vender" : "explicado sem rodeios"}.`,
        `APOIO 2: Escolhe bem, recebe rápido, volta sempre.`,
        `CTA: ${i.objective === "promocao" ? "Comenta «EU QUERO»" : "Escreve no WhatsApp"} · ${i.brandName}`,
      ].join("\n"),
  },
  {
    key: "legendas",
    label: "Gerar legendas",
    hint: "Três variantes com CTA e hashtags",
    icon: "caption",
    aiPrompt: (i) =>
      `Escreve uma legenda de Instagram em português de Portugal para ${i.brandName} sobre ${base(i)}, tom ${i.tone}, objectivo ${i.objective}, público ${who(i)} em ${city(i)}. Máximo 700 caracteres, com chamada para acção e 5 hashtags locais.`,
    local: (i) =>
      generateCaptions({
        topic: base(i),
        objective: i.objective,
        tone: i.tone,
        city: city(i),
        audience: who(i),
        offer: "",
        brand: i.brand,
        emoji: true,
        hashtagCount: 5,
      })
        .map((v) => `— ${v.label} —\n${v.text}`)
        .join("\n\n"),
  },
  {
    key: "hashtags",
    label: "Criar hashtags",
    hint: "Locais, do sector e da marca",
    icon: "hash",
    aiPrompt: (i) =>
      `Sugere 10 hashtags para ${i.brandName} (${i.brand?.sector ?? "negócio local"}) sobre ${base(i)}, misturando locais de Angola, do sector e da marca. Devolve só as hashtags separadas por espaço.`,
    local: (i) => buildHashtags({ topic: base(i), brand: i.brand, city: city(i), count: 10 }),
  },
  {
    key: "carrossel",
    label: "Criar carrosséis",
    hint: "Estrutura de 5 slides com títulos",
    icon: "slides",
    aiPrompt: (i) =>
      `Estrutura um carrossel de 5 slides para ${i.brandName} sobre ${base(i)} para ${who(i)}. Para cada slide dá o título (máx. 6 palavras) e uma linha de corpo. Formato: 1. Título — corpo.`,
    local: (i) => {
      const tema = base(i);
      const aud = who(i);
      const slides = [
        { t: tema.charAt(0).toUpperCase() + tema.slice(1), b: `Guia rápido para ${aud} em ${city(i)}` },
        { t: "O problema", b: `Muita oferta, pouca clareza. Ninguém sabe o que escolher — e desiste.` },
        { t: "A solução", b: `${i.brandName} resolve em três passos: escolhe, encomenda, recebe.` },
        { t: "Porque funciona", b: `Feito para ${aud}: sem intermediários, sem espera desnecessária.` },
        { t: "Próximo passo", b: `${i.objective === "promocao" ? "Comenta «EU QUERO»" : "Escreve no WhatsApp"} e reservamos o teu.` },
      ];
      return slides.map((sl, n) => `${n + 1}. ${sl.t}\n   ${sl.b}`).join("\n\n");
    },
  },
  {
    key: "ideias",
    label: "Ideias de conteúdo",
    hint: "Oito ângulos para a semana",
    icon: "idea",
    aiPrompt: (i) =>
      `Dá 8 ideias de publicações para ${i.brandName} sobre ${base(i)}, adequadas a ${who(i)} em Angola, cada uma com uma linha a explicar o ângulo.`,
    local: (i) =>
      IDEAS.map((idea, n) => `${n + 1}. ${idea}\n   → ${base(i)} · ${who(i)} · ${city(i)}`).join("\n\n"),
  },
  {
    key: "campanha",
    label: "Campanhas promocionais",
    hint: "Mensagem, peças e calendário curto",
    icon: "campaign",
    aiPrompt: (i) =>
      `Desenha uma campanha promocional de 7 dias para ${i.brandName} sobre ${base(i)}. Inclui: promessa, três mensagens-chave, quatro peças (formato + objectivo) e o calendário dia a dia.`,
    local: (i) =>
      [
        `CAMPANHA · ${base(i)}`,
        `Promessa: ${i.objective === "promocao" ? "preço que não se repete" : "resultado visível em 7 dias"}.`,
        `Mensagens-chave:`,
        ` • ${base(i)} pensado para ${who(i)}`,
        ` • Entrega e apoio em ${city(i)}`,
        ` • ${i.brandName} — confiança de quem é daqui`,
        `Peças: carrossel (apresentar) · story (contagem decrescente) · publicação (prova social) · story (última chamada)`,
        `Calendário: D1 apresentação · D2 benefícios · D3 testemunho · D4 bastidores · D5 oferta · D6 última chamada · D7 agradecimento`,
      ].join("\n"),
  },
  {
    key: "reescrever",
    label: "Reescrever textos",
    hint: "Mais curto, formal ou entusiasta",
    icon: "rewrite",
    aiPrompt: (i) =>
      `Reescreve o texto seguinte em português de Portugal, tom ${i.tone}, mantendo o sentido e ficando mais claro e curto:\n\n${i.text || base(i)}`,
    local: (i) => {
      const src = i.text.trim() || base(i);
      return [
        `— Versão curta —\n${REWRITE.curto(src)}`,
        `— Versão formal —\n${REWRITE.formal(src)}`,
        `— Versão entusiasta —\n${REWRITE.entusiasta(src)}`,
      ].join("\n\n");
    },
  },
  {
    key: "titulos",
    label: "Sugerir títulos",
    hint: "Seis opções por ângulo",
    icon: "title",
    aiPrompt: (i) =>
      `Sugere 6 títulos curtos (máx. 6 palavras) para uma publicação de ${i.brandName} sobre ${base(i)}. Sem numeração, um por linha.`,
    local: (i) =>
      [
        `${base(i)} — sem complicações`,
        `O que ninguém te contou sobre ${base(i).toLowerCase()}`,
        `3 razões para escolher ${i.brandName}`,
        `${who(i).charAt(0).toUpperCase()}${who(i).slice(1)} em ${city(i)}, isto é para vocês`,
        `Feito aqui, pensado para ti`,
        `Chegou o que pediste`,
      ].join("\n"),
  },
  {
    key: "calendario",
    label: "Calendário editorial",
    hint: "Semana pronta para aprovação",
    icon: "calendar",
    aiPrompt: (i) =>
      `Cria um calendário editorial de 7 dias para ${i.brandName} sobre ${base(i)}. Para cada dia: dia da semana, categoria, título e legenda de uma linha.`,
    local: (i) =>
      weekPlan(i)
        .map((d) => `${d.day} · ${d.category}\n${d.title}\n${d.caption}`)
        .join("\n\n"),
  },
  {
    key: "paleta",
    label: "Combinar cores",
    hint: "Harmonias com HEX e RGB",
    icon: "palette",
    aiPrompt: (i) =>
      `Propõe uma paleta de 5 cores para ${i.brandName} (${i.brand?.sector ?? "comércio local"}) que comunique ${base(i)}. Devolve HEX e RGB de cada cor e uma frase a justificar.`,
    local: (i) => {
      const seed = i.brand?.primary_color || "#4F46E5";
      const swatches = paletteSwatches(seed);
      return swatches.map((s) => `${s.hex}  rgb(${s.rgb.join(", ")})`).join("\n");
    },
  },
  {
    key: "analisador",
    label: "Analisar conteúdo",
    hint: "Contraste, margens, legenda e acessibilidade",
    icon: "analise",
    aiPrompt: (i) =>
      `Analisa esta legenda como especialista de social media e indica melhorias concretas de clareza, chamada à acção e acessibilidade:\n\n${i.text || base(i)}`,
    local: (i) => {
      const caption = i.text.trim();
      const tags = buildHashtags({ topic: base(i), brand: i.brand, city: city(i), count: 5 });
      const a = analyseContent({
        pages: [
          {
            bg: i.brand?.primary_color ?? "#FFFFFF",
            elements: [
              {
                id: "ai-title",
                type: "text",
                x: 86,
                y: 320,
                w: 908,
                h: 180,
                text: base(i),
                fontSize: 84,
                weight: 800,
                color: "#FFFFFF",
                align: "left",
              },
            ],
          },
        ],
        width: 1080,
        height: 1080,
        title: base(i),
        caption: caption ? `${caption}\n\n${tags}` : "",
        hashtags: tags,
        altText: "",
        brand: i.brand,
      });
      return [
        `Pontuação: ${a.score}/100 (${a.grade})`,
        `Legenda: ${a.stats.captionWords} palavras · hashtags: ${a.stats.hashtags}`,
        ...a.issues.map((x) => `• [${x.severity}] ${x.area}: ${x.message}\n  ${x.hint}`),
        "",
        "Nota: o analisador completo (contraste no canvas, margens e sobreposições) está dentro do editor.",
      ].join("\n");
    },
  },
];

export const CAPABILITY_BY_KEY = Object.fromEntries(CAPABILITIES.map((c) => [c.key, c]));

/* ————————————————— Auxiliares locais ————————————————— */
function hslToHexSafe(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  const seg = Math.floor(hh / 60) % 6;
  const rgb: [number, number, number] =
    seg === 0 ? [c, x, 0] : seg === 1 ? [x, c, 0] : seg === 2 ? [0, c, x] : seg === 3 ? [0, x, c] : seg === 4 ? [x, 0, c] : [c, 0, x];
  const conv = (v: number) => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return `#${[conv(rgb[0]), conv(rgb[1]), conv(rgb[2])]
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

function paletteSwatches(seed: string) {
  const h = seed.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue = 0;
  if (d !== 0) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    if (max === rn) hue = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
    else if (max === gn) hue = ((bn - rn) / d + 2) * 60;
    else hue = ((rn - gn) / d + 4) * 60;
  }
  const hexes = [
    hslToHexSafe(hue, Math.max(35, s * 100), Math.min(92, Math.max(88, l * 100 + 32))),
    hslToHexSafe(hue, Math.max(45, s * 100), Math.min(72, Math.max(62, l * 100 + 16))),
    hslToHexSafe(hue, s * 100, l * 100),
    hslToHexSafe(hue, Math.min(90, s * 100 + 10), Math.max(28, l * 100 - 14)),
    hslToHexSafe(hue + 180, Math.max(40, s * 100), Math.min(60, Math.max(38, l * 100))),
  ];
  return hexes.map((hex) => {
    const v = parseInt(hex.slice(1), 16);
    return { hex, rgb: [(v >> 16) & 255, (v >> 8) & 255, v & 255] as [number, number, number] };
  });
}

const DAYS = ["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"];
const CATEGORIES = ["Produto", "Prova social", "Bastidores", "Educação", "Promoção", "Comunidade", "Institucional"];

export type WeekDay = { day: string; category: string; title: string; caption: string };

export function weekPlan(i: LocalInput): WeekDay[] {
  const tema = base(i);
  const aud = who(i);
  const praça = city(i);
  const captions: Record<string, string> = {
    Produto: `Apresentamos ${tema}. Feito para ${aud} em ${praça} — detalhes por mensagem.`,
    "Prova social": `Quem já escolheu, voltou. ${i.brandName} com clientes de ${praça}.`,
    Bastidores: `Por trás de ${tema}: como preparamos tudo, passo a passo, em ${praça}.`,
    Educação: `Três coisas que precisas de saber sobre ${tema}. Guarda para não perderes.`,
    Promoção: `Última chamada: ${tema}. Escreve «EU QUERO» e reservamos o teu.`,
    Comunidade: `${i.brandName} agradece a ${praça}. Isto é por vocês.`,
    Institucional: `${i.brandName} — ${tema}, feito aqui, com quem é daqui.`,
  };
  return DAYS.map((day, idx) => {
    const category = CATEGORIES[idx % CATEGORIES.length];
    const title =
      idx === 0
        ? `${tema}: começamos aqui`
        : idx === 4
          ? "Última chamada da semana"
          : idx === 6
            ? `Obrigado, ${praça}`
            : `${category} — ${tema}`;
    return { day, category, title, caption: captions[category] ?? `${tema} — ${category}` };
  });
}

export const AI_CITIES = CITIES;
