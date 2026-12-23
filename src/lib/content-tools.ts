/**
 * Ferramentas de conteúdo do AngoSocial.
 * Tudo aqui é puro (sem React, sem rede) para poder ser usado no editor,
 * nas páginas de ferramentas e em testes.
 */
import type { Brand, CanvasDoc, CanvasElement } from "./types";

/* ————————————————————————————————————————————————
   Cor: conversões e contraste (WCAG)
———————————————————————————————————————————————— */
export function hexToRgbTuple(hex: string): [number, number, number] {
  const h = (hex || "#000000").replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h.slice(0, 6);
  const n = parseInt(full || "000000", 16);
  return Number.isNaN(n) ? [0, 0, 0] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function channelLum(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgbTuple(hex);
  return 0.2126 * channelLum(r) + 0.7152 * channelLum(g) + 0.0722 * channelLum(b);
}

export function contrastRatio(a: string, b: string): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const light = Math.max(la, lb);
  const dark = Math.min(la, lb);
  return (light + 0.05) / (dark + 0.05);
}

/** Texto legível sobre a cor dada (preto ou branco). */
export function readableOn(hex: string): string {
  return contrastRatio(hex, "#FFFFFF") >= contrastRatio(hex, "#172033") ? "#FFFFFF" : "#172033";
}

/* ————————————————————————————————————————————————
   Analisador de conteúdo
———————————————————————————————————————————————— */
export type Severity = "alto" | "médio" | "baixo";

export type Issue = {
  id: string;
  severity: Severity;
  area: string;
  message: string;
  hint: string;
};

export type Analysis = {
  score: number;
  grade: string;
  issues: Issue[];
  stats: {
    pages: number;
    elements: number;
    texts: number;
    images: number;
    minFont: number;
    minContrast: number;
    captionWords: number;
    hashtags: number;
  };
};

const CTA_WORDS = [
  "comenta",
  "comente",
  "encomenda",
  "encomende",
  "liga",
  "ligue",
  "chama",
  "whatsapp",
  "link na bio",
  "link da bio",
  "reserva",
  "reserve",
  "visita",
  "visite",
  "escreve",
  "escreva",
  "manda",
  "mande",
  "pede",
  "peça",
  "peça já",
  "arrasta",
  "guarda",
  "partilha",
  "desliza",
];

type Rect = { x: number; y: number; w: number; h: number };

function overlaps(a: Rect, b: Rect): number {
  const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
  const y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const inter = x * y;
  const base = Math.min(a.w * a.h, b.w * b.h) || 1;
  return inter / base;
}

/** Fundo visível por baixo de um elemento de texto (rect anterior que o cobre). */
function backdropFor(page: CanvasDoc, index: number, el: CanvasElement, pageBg: string): string {
  for (let i = index - 1; i >= 0; i--) {
    const other = page.elements[i];
    if ((other.type === "rect" || other.type === "ellipse") && other.fill) {
      const cx = el.x + el.w / 2;
      const cy = el.y + el.h / 2;
      if (cx >= other.x && cx <= other.x + other.w && cy >= other.y && cy <= other.y + other.h) {
        return other.fill;
      }
    }
  }
  return pageBg;
}

export function analyseContent(input: {
  pages: CanvasDoc[];
  width: number;
  height: number;
  title: string;
  caption: string;
  hashtags: string;
  altText: string;
  brand?: Brand | null;
}): Analysis {
  const { pages, width, height, caption, hashtags, altText, title } = input;
  const issues: Issue[] = [];
  const push = (i: Issue) => issues.push(i);

  let elements = 0;
  let texts = 0;
  let images = 0;
  let minFont = Number.POSITIVE_INFINITY;
  let minContrast = 1000;

  pages.forEach((page, pIdx) => {
    const pageBg = page.bg || "#FFFFFF";
    const label = pages.length > 1 ? `Página ${pIdx + 1}` : "Publicação";

    // elementos fora da área
    page.elements.forEach((el) => {
      elements++;
      const out =
        el.x < -2 ||
        el.y < -2 ||
        el.x + el.w > width + 2 ||
        el.y + el.h > height + 2;
      if (out) {
        push({
          id: `out-${pIdx}-${el.id}`,
          severity: "alto",
          area: label,
          message: "Há um elemento a sair da área do canvas.",
          hint: "Arrasta-o para dentro dos limites: nas redes sociais o que passa da margem desaparece no corte.",
        });
      }
    });

    // margens de segurança para texto
    const safe = 0.045;
    const textEls = page.elements.filter((e) => e.type === "text");
    textEls.forEach((el, i) => {
      texts++;
      const fs = el.fontSize ?? 32;
      minFont = Math.min(minFont, fs);
      const bg = backdropFor(page, page.elements.indexOf(el), el, pageBg);
      const ratio = contrastRatio(el.color ?? "#172033", bg);
      minContrast = Math.min(minContrast, ratio);

      if (ratio < 3) {
        push({
          id: `contrast-hi-${pIdx}-${el.id}`,
          severity: "alto",
          area: label,
          message: `Contraste muito baixo (${ratio.toFixed(1)}:1) entre o texto «${(el.text ?? "").slice(0, 24)}» e o fundo.`,
          hint: "Usa texto branco sobre fundos escuros ou tinta escura sobre fundos claros. Abaixo de 3:1 o texto perde-se no telemóvel.",
        });
      } else if (ratio < 4.5) {
        push({
          id: `contrast-md-${pIdx}-${el.id}`,
          severity: "médio",
          area: label,
          message: `Contraste aceitável mas curto (${ratio.toFixed(1)}:1).`,
          hint: "O mínimo confortável é 4,5:1 para texto pequeno. Escurece ou clareia um dos lados.",
        });
      }

      if (fs < width * 0.016) {
        push({
          id: `small-${pIdx}-${el.id}`,
          severity: "médio",
          area: label,
          message: `Texto muito pequeno (${Math.round(fs)} px) para o tamanho desta peça.`,
          hint: `Abaixo de ${Math.round(width * 0.016)} px o texto desaparece no telemóvel. Aumenta ou divide em dois blocos.`,
        });
      } else if (fs < width * 0.024) {
        push({
          id: `small-${pIdx}-${el.id}`,
          severity: "baixo",
          area: label,
          message: `Texto abaixo do tamanho confortável (${Math.round(fs)} px).`,
          hint: "Em ecrãs pequenos o conforto começa nos ~2,4% da largura. Serve para notas, não para a mensagem principal.",
        });
      }

      const nearEdge =
        el.x < width * safe ||
        el.y < height * safe ||
        el.x + el.w > width * (1 - safe) ||
        el.y + el.h > height * (1 - safe);
      if (nearEdge) {
        push({
          id: `edge-${pIdx}-${el.id}`,
          severity: "baixo",
          area: label,
          message: "Texto encostado à margem de segurança.",
          hint: "O Instagram e o Facebook cortam as bordas na pré-visualização. Mantém ~5% de folga.",
        });
      }

      if ((el.text ?? "").length > 220) {
        push({
          id: `long-${pIdx}-${el.id}`,
          severity: "médio",
          area: label,
          message: "Bloco de texto muito longo para um post visual.",
          hint: "O visual pede até ~120 caracteres por bloco; o resto pertence à legenda.",
        });
      }

      // sobreposição com outros textos
      for (let j = i + 1; j < textEls.length; j++) {
        const other = textEls[j];
        if (overlaps(el, other) > 0.35) {
          push({
            id: `overlap-${pIdx}-${el.id}-${other.id}`,
            severity: "alto",
            area: label,
            message: "Dois blocos de texto sobrepõem-se.",
            hint: "Separa-os ou reduz o tamanho: sobreposição torna a leitura impossível.",
          });
          break;
        }
      }

      if (el.h && (el.fontSize ?? 32) * (el.lineHeight ?? 1.2) * 8 > el.h * 1.6) {
        // heurística suave: muitas linhas possíveis para a caixa
      }
    });

    const pageImages = page.elements.filter((e) => e.type === "image");
    images += pageImages.length;
    pageImages.forEach((el) => {
      if (!el.src) {
        push({
          id: `empty-img-${pIdx}-${el.id}`,
          severity: "médio",
          area: label,
          message: "Há uma moldura de imagem vazia.",
          hint: "Substitui por uma foto da marca ou remove a moldura antes de exportar.",
        });
      }
      if (el.crop && el.crop.zoom > 2.4) {
        push({
          id: `zoom-${pIdx}-${el.id}`,
          severity: "baixo",
          area: label,
          message: "Imagem muito ampliada (pode pixelizar).",
          hint: "Acima de ~240% de zoom a foto perde nitidez na exportação.",
        });
      }
    });

    if (page.elements.length > 9) {
      push({
        id: `dense-${pIdx}`,
        severity: "médio",
        area: label,
        message: `${page.elements.length} elementos na mesma página.`,
        hint: "Menos é mais: 3 a 6 elementos por página leem-se melhor no feed.",
      });
    }

    if (page.elements.length === 0) {
      push({
        id: `empty-${pIdx}`,
        severity: "alto",
        area: label,
        message: "Página vazia.",
        hint: "Adiciona um título e um elemento gráfico, ou remove a página do carrossel.",
      });
    }
  });

  /* legenda, hashtags, texto alternativo, título */
  const captionClean = caption.trim();
  const words = captionClean ? captionClean.split(/\s+/).length : 0;
  const tags = hashtags
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  if (!title.trim()) {
    push({
      id: "title",
      severity: "baixo",
      area: "Ficha",
      message: "A publicação não tem título interno.",
      hint: "Um título ajuda-te a encontrá-la depois em «Meus conteúdos».",
    });
  }

  if (!captionClean) {
    push({
      id: "caption-empty",
      severity: "alto",
      area: "Legenda",
      message: "Sem legenda — o post vai sair só com a imagem.",
      hint: "Usa o gerador de legendas para teres três propostas em segundos.",
    });
  } else {
    if (captionClean.length < 60) {
      push({
        id: "caption-short",
        severity: "baixo",
        area: "Legenda",
        message: "Legenda muito curta.",
        hint: "Uma ou duas frases de contexto ajudam o algoritmo e o cliente.",
      });
    }
    if (captionClean.length > 2200) {
      push({
        id: "caption-long",
        severity: "alto",
        area: "Legenda",
        message: "Legenda acima do limite do Instagram (2 200 caracteres).",
        hint: "Corta o texto ou passa parte para o primeiro comentário.",
      });
    }
    const lower = captionClean.toLowerCase();
    if (!CTA_WORDS.some((w) => lower.includes(w))) {
      push({
        id: "caption-cta",
        severity: "médio",
        area: "Legenda",
        message: "A legenda não pede nenhuma acção.",
        hint: "Fecha com «Comenta ENCOMENDA», «Escreve no WhatsApp» ou «Guarda para depois».",
      });
    }
    if (captionClean.includes("http") && !captionClean.toLowerCase().includes("link")) {
      push({
        id: "caption-link",
        severity: "baixo",
        area: "Legenda",
        message: "Link directo na legenda.",
        hint: "No Instagram os links na legenda não são clicáveis — usa «link na bio».",
      });
    }
  }

  if (tags.length < 3) {
    push({
      id: "tags-few",
      severity: "baixo",
      area: "Hashtags",
      message: `${tags.length} hashtag${tags.length === 1 ? "" : "s"} — pouco alcance.`,
      hint: "3 a 8 hashtags locais funcionam melhor (ex.: #Luanda #Angola #FeitoEmAngola).",
    });
  } else if (tags.length > 12) {
    push({
      id: "tags-many",
      severity: "baixo",
      area: "Hashtags",
      message: `${tags.length} hashtags — excesso dilui o alcance.`,
      hint: "Fica entre 3 e 8: as redes tratam o excesso como spam.",
    });
  }

  if (!altText.trim()) {
    push({
      id: "alt",
      severity: "baixo",
      area: "Acessibilidade",
      message: "Sem texto alternativo.",
      hint: "Descreve a imagem em uma frase: ajuda quem usa leitores de ecrã e melhora a pesquisa.",
    });
  }

  const penalty = issues.reduce(
    (sum, i) => sum + (i.severity === "alto" ? 12 : i.severity === "médio" ? 6 : 2),
    0
  );
  const score = Math.max(0, Math.min(100, 100 - penalty));
  const grade =
    score >= 85 ? "Excelente" : score >= 70 ? "Bom" : score >= 50 ? "Razoável" : "Precisa de trabalho";

  const order: Record<Severity, number> = { alto: 0, médio: 1, baixo: 2 };
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    score,
    grade,
    issues,
    stats: {
      pages: pages.length,
      elements,
      texts,
      images,
      minFont: Number.isFinite(minFont) ? Math.round(minFont) : 0,
      minContrast: Number.isFinite(minContrast) && minContrast < 1000 ? Math.round(minContrast * 10) / 10 : 0,
      captionWords: words,
      hashtags: tags.length,
    },
  };
}

/** Correcções automáticas seguras: elementos fora do canvas e textos pequenos. */
export function autoFixDoc(doc: CanvasDoc, width: number, height: number): { doc: CanvasDoc; fixed: number } {
  let fixed = 0;
  const minFont = Math.round(width * 0.026);
  const elements = doc.elements.map((el) => {
    const next = { ...el };
    const x = Math.min(Math.max(next.x, 0), Math.max(0, width - Math.min(next.w, width)));
    const y = Math.min(Math.max(next.y, 0), Math.max(0, height - Math.min(next.h, height)));
    if (x !== next.x || y !== next.y) {
      next.x = Math.round(x);
      next.y = Math.round(y);
      fixed++;
    }
    const w = Math.min(next.w, width);
    const h = Math.min(next.h, height);
    if (w !== next.w || h !== next.h) {
      next.w = Math.round(w);
      next.h = Math.round(h);
      fixed++;
    }
    if (next.type === "text" && (next.fontSize ?? 0) < minFont) {
      next.fontSize = minFont;
      next.h = Math.max(next.h, Math.round(minFont * 1.4));
      fixed++;
    }
    return next;
  });
  return { doc: { ...doc, elements }, fixed };
}

/* ————————————————————————————————————————————————
   Gerador de legendas
———————————————————————————————————————————————— */
export type CaptionObjective = "vender" | "informar" | "inspirar" | "promocao" | "evento";
export type CaptionTone = "directo" | "próximo" | "profissional";

export const CAPTION_OBJECTIVES: { key: CaptionObjective; label: string }[] = [
  { key: "vender", label: "Vender" },
  { key: "informar", label: "Informar" },
  { key: "inspirar", label: "Inspirar" },
  { key: "promocao", label: "Promoção" },
  { key: "evento", label: "Evento" },
];

export const CAPTION_TONES: { key: CaptionTone; label: string }[] = [
  { key: "directo", label: "Directo" },
  { key: "próximo", label: "Próximo" },
  { key: "profissional", label: "Profissional" },
];

export const CITIES = ["Luanda", "Benguela", "Huambo", "Lubango", "Cabinda", "Malanje", "Namibe", "Uíge", "Soyo"];

const CTA_BY_OBJECTIVE: Record<CaptionObjective, string> = {
  vender: "Escreve no WhatsApp e reservamos o teu.",
  informar: "Guarda esta publicação para consultares depois.",
  inspirar: "Marca quem precisa de ler isto hoje.",
  promocao: "Comenta «EU QUERO» que enviamos os detalhes.",
  evento: "Comenta «VOU» e garante o teu lugar.",
};

const EMOJI_BY_OBJECTIVE: Record<CaptionObjective, string[]> = {
  vender: ["🛍️", "✨", "🔥"],
  informar: ["📌", "💡", "📎"],
  inspirar: ["🌱", "💫", "❤️"],
  promocao: ["🎉", "⚡", "🏷️"],
  evento: ["📅", "🎟️", "🎊"],
};

function slugWords(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2)
    .slice(0, 4);
}

export function buildHashtags(input: {
  topic: string;
  brand?: Brand | null;
  city: string;
  count: number;
}): string {
  const brandTag = (input.brand?.name ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9]/g, "");
  const base = [
    ...slugWords(input.topic).map((w) => `#${w.charAt(0).toUpperCase()}${w.slice(1)}`),
    `#${input.city.replace(/\s+/g, "")}`,
    "#Angola",
    "#FeitoEmAngola",
    "#AngoSocial",
    brandTag ? `#${brandTag}` : "",
    "#NegóciosAngolanos",
    "#DicasLocais",
  ].filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const tag of base) {
    const key = tag.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= Math.max(3, Math.min(12, input.count))) break;
  }
  return out.join(" ");
}

export type CaptionVariant = { id: string; label: string; text: string };

export function generateCaptions(input: {
  topic: string;
  objective: CaptionObjective;
  tone: CaptionTone;
  city: string;
  audience: string;
  offer: string;
  brand?: Brand | null;
  emoji: boolean;
  hashtagCount: number;
}): CaptionVariant[] {
  const topic = input.topic.trim() || "o nosso novo produto";
  const audience = input.audience.trim() || "clientes";
  const city = input.city || "Luanda";
  const brandName = input.brand?.name ?? "a tua marca";
  const offer = input.offer.trim();
  const emoji = input.emoji;
  const em = EMOJI_BY_OBJECTIVE[input.objective];
  const cta = CTA_BY_OBJECTIVE[input.objective];
  const tags = buildHashtags({ topic, brand: input.brand, city, count: input.hashtagCount });

  const openers: Record<CaptionTone, string[]> = {
    directo: [`${topic}. Sem rodeios.`, `Chegou ${topic}.`, `${topic} — já disponível.`],
    próximo: [
      `Temos uma novidade que preparámos a pensar em ti: ${topic}.`,
      `Sabemos que estavas à espera disto: ${topic}.`,
      `Boa notícia para ${audience} em ${city}: ${topic}.`,
    ],
    profissional: [
      `${brandName} apresenta ${topic}.`,
      `É com satisfação que damos a conhecer ${topic}.`,
      `${topic} — nova proposta da ${brandName} para ${audience}.`,
    ],
  };

  const variants: CaptionVariant[] = [];

  // 1. directa (estrutura curta e clara)
  variants.push({
    id: "direct",
    label: "Directa",
    text: [
      openers[input.tone][0],
      offer ? `${offer}` : `${audience.charAt(0).toUpperCase()}${audience.slice(1)} em ${city} já podem contar com isto.`,
      emoji ? `${cta} ${em[0]}` : cta,
      "",
      tags,
    ].join("\n"),
  });

  // 2. história / proximidade
  variants.push({
    id: "story",
    label: "Com história",
    text: [
      emoji ? `${em[1]} ${topic}` : topic,
      "",
      `Na ${brandName} acreditamos que ${audience} merecem ${input.objective === "inspirar" ? "ideias que durem" : "escolhas bem feitas"}. Foi assim que chegámos a isto — e o resultado está à vista.`,
      offer ? `\n${offer}` : "",
      "",
      `${cta}${emoji ? ` ${em[2]}` : ""}`,
      "",
      tags,
    ]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n"),
  });

  // 3. lista / benefícios
  const benefits =
    input.objective === "vender" || input.objective === "promocao"
      ? ["Qualidade que se nota no primeiro uso", "Preço justo, sem surpresas", "Entrega em " + city]
      : input.objective === "evento"
        ? [`Data: a confirmar contigo no WhatsApp`, `Local: ${city}`, "Entrada limitada — reserva já"]
        : ["Informação clara, sem letras pequenas", `Feito por quem conhece ${city}`, "Apoio próximo todos os dias"];
  variants.push({
    id: "list",
    label: "Em lista",
    text: [
      emoji ? `${em[0]} ${openers[input.tone][2]}` : openers[input.tone][2],
      "",
      ...benefits.map((b) => `• ${b}`),
      offer ? `\n${offer}` : "",
      "",
      cta,
      "",
      tags,
    ]
      .join("\n")
      .replace(/\n{3,}/g, "\n\n"),
  });

  return variants;
}

/* ————————————————————————————————————————————————
   Redimensionamento inteligente
———————————————————————————————————————————————— */
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));

/**
 * Recalcula um documento para outro formato: posições e tamanhos em
 * percentagem, tipografia pela escala mais pequena (para nunca transbordar)
 * e limites de legibilidade.
 */
export function adaptDoc(
  doc: CanvasDoc,
  from: { w: number; h: number },
  to: { w: number; h: number }
): CanvasDoc {
  const sx = to.w / from.w;
  const sy = to.h / from.h;
  const s = Math.min(sx, sy);

  const elements: CanvasElement[] = doc.elements.map((el) => {
    const next: CanvasElement = {
      ...el,
      x: Math.round(el.x * sx),
      y: Math.round(el.y * sy),
      w: Math.round(el.w * sx),
      h: Math.round(el.h * sy),
    };
    if (el.type === "text") {
      next.fontSize = Math.round(clamp((el.fontSize ?? 32) * s, 16, to.w * 0.28));
      next.letterSpacing = el.letterSpacing ? Math.round(el.letterSpacing * s * 10) / 10 : el.letterSpacing;
      if (el.stroke) next.stroke = { ...el.stroke, width: Math.max(1, Math.round(el.stroke.width * s)) };
      if (el.shadow) {
        next.shadow = {
          ...el.shadow,
          x: Math.round(el.shadow.x * s),
          y: Math.round(el.shadow.y * s),
          blur: Math.round(el.shadow.blur * s),
        };
      }
    }
    if (el.radius) next.radius = Math.round(el.radius * s);
    if (el.type === "image") next.fit = "cover";
    // manter dentro do novo canvas
    next.w = Math.min(next.w, to.w);
    next.h = Math.min(next.h, to.h);
    next.x = Math.round(clamp(next.x, 0, Math.max(0, to.w - next.w)));
    next.y = Math.round(clamp(next.y, 0, Math.max(0, to.h - next.h)));
    return next;
  });

  return { ...doc, bg: doc.bg, elements };
}

/* ————————————————————————————————————————————————
   Blocos reutilizáveis de construção
———————————————————————————————————————————————— */
type Palette = { primary: string; secondary: string; accent: string; ink: string; paper: string };

const DEFAULT_PALETTE: Palette = {
  primary: "#4F46E5",
  secondary: "#172033",
  accent: "#FF6B4A",
  ink: "#172033",
  paper: "#FFFFFF",
};

export function paletteFromBrand(brand?: Brand | null): Palette {
  return {
    primary: brand?.primary_color || DEFAULT_PALETTE.primary,
    secondary: brand?.secondary_color || DEFAULT_PALETTE.secondary,
    accent: brand?.accent_color || DEFAULT_PALETTE.accent,
    ink: DEFAULT_PALETTE.ink,
    paper: DEFAULT_PALETTE.paper,
  };
}

let seq = 0;
const uid = () => `el-${Date.now()}-${seq++}`;

function text(o: {
  x: number;
  y: number;
  w: number;
  h: number;
  text: string;
  size: number;
  color: string;
  weight?: number;
  align?: "left" | "center" | "right";
  font?: string;
  lineHeight?: number;
  letterSpacing?: number;
  uppercase?: boolean;
  italic?: boolean;
}): CanvasElement {
  return {
    id: uid(),
    type: "text",
    x: Math.round(o.x),
    y: Math.round(o.y),
    w: Math.round(o.w),
    h: Math.round(o.h),
    text: o.text,
    fontSize: Math.round(o.size),
    color: o.color,
    weight: o.weight ?? 700,
    align: o.align ?? "left",
    fontFamily: o.font,
    lineHeight: o.lineHeight,
    letterSpacing: o.letterSpacing,
    uppercase: o.uppercase,
    italic: o.italic,
  };
}

function rect(o: {
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  radius?: number;
  opacity?: number;
}): CanvasElement {
  return {
    id: uid(),
    type: "rect",
    x: Math.round(o.x),
    y: Math.round(o.y),
    w: Math.round(o.w),
    h: Math.round(o.h),
    fill: o.fill,
    radius: o.radius ?? 0,
    opacity: o.opacity,
  };
}

/* ————————————————————————————————————————————————
   Criador de carrosséis
———————————————————————————————————————————————— */
export type CarouselStyle = "dicas" | "passos" | "vendas" | "apresentacao";

export const CAROUSEL_STYLES: { key: CarouselStyle; label: string; hint: string }[] = [
  { key: "dicas", label: "Dicas", hint: "Capa + dicas numeradas + convite final" },
  { key: "passos", label: "Passo a passo", hint: "Sequência numerada de processo" },
  { key: "vendas", label: "Vendas", hint: "Promessa, benefícios, prova, chamada" },
  { key: "apresentacao", label: "Apresentação", hint: "Quem somos, o que fazemos, contacto" },
];

export function buildCarousel(input: {
  topic: string;
  audience: string;
  slides: number;
  style: CarouselStyle;
  brand?: Brand | null;
  width: number;
  height: number;
}): CanvasDoc[] {
  const W = input.width;
  const H = input.height;
  const p = paletteFromBrand(input.brand);
  const topic = input.topic.trim() || "A tua ideia";
  const audience = input.audience.trim() || "clientes";
  const brandName = input.brand?.name ?? "A tua marca";
  const total = clamp(input.slides, 2, 10);
  const pad = Math.round(W * 0.08);
  const pages: CanvasDoc[] = [];

  const footer = (page: CanvasDoc, n: number) => {
    const fg = readableOn(page.bg || "#FFFFFF");
    page.elements.push(
      rect({ x: pad, y: H - pad - Math.round(H * 0.004), w: Math.round(W * 0.12), h: Math.round(H * 0.004), fill: p.accent })
    );
    page.elements.push(
      text({
        x: pad,
        y: H - pad - Math.round(H * 0.035),
        w: Math.round(W * 0.6),
        h: Math.round(H * 0.05),
        text: brandName,
        size: W * 0.026,
        color: fg,
        weight: 700,
      })
    );
    page.elements.push(
      text({
        x: W - pad - Math.round(W * 0.12),
        y: H - pad - Math.round(H * 0.035),
        w: Math.round(W * 0.12),
        h: Math.round(H * 0.05),
        text: `${String(n).padStart(2, "0")}/${String(total).padStart(2, "0")}`,
        size: W * 0.026,
        color: fg,
        weight: 700,
        align: "right",
      })
    );
  };

  // capa
  const cover: CanvasDoc = {
    bg: p.paper,
    elements: [
      rect({ x: 0, y: 0, w: W, h: Math.round(H * 0.012), fill: p.primary }),
      text({
        x: pad,
        y: Math.round(H * 0.18),
        w: Math.round(W * 0.84),
        h: Math.round(H * 0.34),
        text: topic,
        size: W * 0.115,
        color: p.ink,
        weight: 800,
        lineHeight: 1.02,
        letterSpacing: -1,
      }),
      text({
        x: pad,
        y: Math.round(H * 0.55),
        w: Math.round(W * 0.72),
        h: Math.round(H * 0.1),
        text: input.style === "vendas" ? `Para ${audience} em Angola` : `Um guia para ${audience}`,
        size: W * 0.036,
        color: p.primary,
        weight: 700,
      }),
      rect({ x: pad, y: Math.round(H * 0.66), w: Math.round(W * 0.22), h: Math.round(H * 0.012), fill: p.accent }),
      text({
        x: pad,
        y: Math.round(H * 0.72),
        w: Math.round(W * 0.6),
        h: Math.round(H * 0.06),
        text: "Arrasta para ver →",
        size: W * 0.028,
        color: p.ink,
        weight: 700,
      }),
    ],
  };
  footer(cover, 1);
  pages.push(cover);

  const middleCount = total - 2;
  const middleTitles: Record<CarouselStyle, string[]> = {
    dicas: ["Dica %n — começa pelo essencial", "Dica %n — o detalhe que faz diferença", "%n. Erro comum a evitar", "%n. Faz isto hoje mesmo"],
    passos: ["Passo %n — prepara", "Passo %n — executa", "Passo %n — confirma", "Passo %n — repete"],
    vendas: ["%n. O problema", "%n. A solução", "%n. Porque funciona", "%n. Quem já confia"],
    apresentacao: ["%n. Quem somos", "%n. O que fazemos", "%n. Como trabalhamos", "%n. Onde estamos"],
  };
  for (let i = 0; i < middleCount; i++) {
    const n = i + 1;
    const title = middleTitles[input.style][i % 4].replace("%n", String(n));
    const dark = i % 2 === 1;
    const page: CanvasDoc = {
      bg: dark ? p.secondary : p.paper,
      elements: [
        rect({
          x: pad,
          y: Math.round(H * 0.16),
          w: Math.round(W * 0.14),
          h: Math.round(W * 0.14),
          fill: dark ? p.accent : p.primary,
          radius: Math.round(W * 0.03),
        }),
        text({
          x: pad,
          y: Math.round(H * 0.16) + Math.round(W * 0.035),
          w: Math.round(W * 0.14),
          h: Math.round(W * 0.08),
          text: String(n),
          size: W * 0.07,
          color: readableOn(dark ? p.accent : p.primary),
          weight: 800,
          align: "center",
        }),
        text({
          x: pad,
          y: Math.round(H * 0.36),
          w: Math.round(W * 0.84),
          h: Math.round(H * 0.18),
          text: title,
          size: W * 0.075,
          color: dark ? p.paper : p.ink,
          weight: 800,
          lineHeight: 1.05,
        }),
        text({
          x: pad,
          y: Math.round(H * 0.57),
          w: Math.round(W * 0.8),
          h: Math.round(H * 0.2),
          text: "Escreve aqui a explicação em duas ou três linhas. Mantém uma ideia por página — o objectivo é que se leia num relance.",
          size: W * 0.033,
          color: dark ? p.paper : p.ink,
          weight: 500,
          lineHeight: 1.45,
        }),
      ],
    };
    footer(page, n + 1);
    pages.push(page);
  }

  // página final
  const last: CanvasDoc = {
    bg: p.primary,
    elements: [
      text({
        x: pad,
        y: Math.round(H * 0.3),
        w: Math.round(W * 0.84),
        h: Math.round(H * 0.2),
        text: input.style === "vendas" ? "Gostaste? Falamos no WhatsApp" : "Guarda e partilha",
        size: W * 0.085,
        color: readableOn(p.primary),
        weight: 800,
        lineHeight: 1.05,
      }),
      text({
        x: pad,
        y: Math.round(H * 0.53),
        w: Math.round(W * 0.78),
        h: Math.round(H * 0.12),
        text: `${brandName} · ${input.audience.trim() || "Angola"}`,
        size: W * 0.034,
        color: readableOn(p.primary),
        weight: 600,
      }),
      rect({
        x: pad,
        y: Math.round(H * 0.68),
        w: Math.round(W * 0.34),
        h: Math.round(H * 0.085),
        fill: p.accent,
        radius: Math.round(W * 0.02),
      }),
      text({
        x: pad,
        y: Math.round(H * 0.68) + Math.round(H * 0.026),
        w: Math.round(W * 0.34),
        h: Math.round(H * 0.04),
        text: "Falar agora",
        size: W * 0.03,
        color: readableOn(p.accent),
        weight: 800,
        align: "center",
      }),
    ],
  };
  footer(last, total);
  pages.push(last);

  return pages;
}

/* ————————————————————————————————————————————————
   Criador de infográficos
———————————————————————————————————————————————— */
export type InfographicStyle = "barras" | "colunas" | "numeros";

export const INFOGRAPHIC_STYLES: { key: InfographicStyle; label: string }[] = [
  { key: "barras", label: "Barras" },
  { key: "colunas", label: "Colunas" },
  { key: "numeros", label: "Números grandes" },
];

export type InfoRow = { label: string; value: number };

export function buildInfographic(input: {
  title: string;
  subtitle: string;
  rows: InfoRow[];
  style: InfographicStyle;
  brand?: Brand | null;
  width: number;
  height: number;
}): CanvasElement[] {
  const W = input.width;
  const H = input.height;
  const p = paletteFromBrand(input.brand);
  const rows = input.rows.filter((r) => r.label.trim() || r.value).slice(0, 6);
  const max = Math.max(1, ...rows.map((r) => Number.isFinite(r.value) ? r.value : 0));
  const pad = Math.round(W * 0.08);
  const els: CanvasElement[] = [];

  els.push(
    text({
      x: pad,
      y: Math.round(H * 0.1),
      w: Math.round(W * 0.84),
      h: Math.round(H * 0.12),
      text: input.title.trim() || "Infográfico",
      size: W * 0.07,
      color: p.ink,
      weight: 800,
      lineHeight: 1.05,
    })
  );
  if (input.subtitle.trim()) {
    els.push(
      text({
        x: pad,
        y: Math.round(H * 0.22),
        w: Math.round(W * 0.8),
        h: Math.round(H * 0.06),
        text: input.subtitle.trim(),
        size: W * 0.03,
        color: p.primary,
        weight: 600,
      })
    );
  }

  const top = Math.round(H * 0.33);
  const bottom = Math.round(H * 0.84);

  if (input.style === "barras") {
    const rowH = Math.floor((bottom - top) / Math.max(rows.length, 1));
    rows.forEach((row, i) => {
      const y = top + i * rowH;
      const labelH = Math.round(rowH * 0.34);
      els.push(
        text({
          x: pad,
          y,
          w: Math.round(W * 0.6),
          h: labelH,
          text: row.label || `Item ${i + 1}`,
          size: W * 0.032,
          color: p.ink,
          weight: 700,
        })
      );
      els.push(
        text({
          x: W - pad - Math.round(W * 0.14),
          y,
          w: Math.round(W * 0.14),
          h: labelH,
          text: String(row.value),
          size: W * 0.032,
          color: p.ink,
          weight: 800,
          align: "right",
        })
      );
      const trackW = Math.round(W * 0.84);
      els.push(
        rect({ x: pad, y: y + labelH + Math.round(rowH * 0.1), w: trackW, h: Math.round(rowH * 0.3), fill: "#EEF0F7", radius: Math.round(rowH * 0.15) })
      );
      els.push(
        rect({
          x: pad,
          y: y + labelH + Math.round(rowH * 0.1),
          w: Math.max(Math.round(trackW * 0.03), Math.round((trackW * Math.max(0, row.value)) / max)),
          h: Math.round(rowH * 0.3),
          fill: i % 2 === 0 ? p.primary : p.accent,
          radius: Math.round(rowH * 0.15),
        })
      );
    });
  } else if (input.style === "colunas") {
    const areaH = bottom - top - Math.round(H * 0.08);
    const colW = Math.round((W - pad * 2) / Math.max(rows.length, 1) * 0.62);
    const gap = Math.round((W - pad * 2 - colW * rows.length) / Math.max(rows.length - 1, 1));
    rows.forEach((row, i) => {
      const h = Math.max(Math.round(areaH * 0.04), Math.round((areaH * Math.max(0, row.value)) / max));
      const x = pad + i * (colW + gap);
      els.push(
        rect({ x, y: bottom - h, w: colW, h, fill: i % 2 === 0 ? p.primary : p.accent, radius: Math.round(colW * 0.08) })
      );
      els.push(
        text({
          x,
          y: bottom - h - Math.round(H * 0.06),
          w: colW,
          h: Math.round(H * 0.05),
          text: String(row.value),
          size: W * 0.03,
          color: p.ink,
          weight: 800,
          align: "center",
        })
      );
      els.push(
        text({
          x,
          y: bottom + Math.round(H * 0.012),
          w: colW,
          h: Math.round(H * 0.06),
          text: row.label,
          size: W * 0.024,
          color: p.ink,
          weight: 600,
          align: "center",
        })
      );
    });
  } else {
    const cols = rows.length > 2 ? 2 : 1;
    const cellW = Math.round((W - pad * 2 - (cols - 1) * Math.round(W * 0.03)) / cols);
    const cellH = Math.round((bottom - top) / Math.ceil(rows.length / cols));
    rows.forEach((row, i) => {
      const cx = pad + (i % cols) * (cellW + Math.round(W * 0.03));
      const cy = top + Math.floor(i / cols) * cellH;
      els.push(
        rect({
          x: cx,
          y: cy,
          w: cellW,
          h: Math.round(cellH * 0.82),
          fill: i % 2 === 0 ? "#F3F4FA" : "#FFFFFF",
          radius: Math.round(W * 0.025),
        })
      );
      els.push(
        text({
          x: cx + Math.round(cellW * 0.08),
          y: cy + Math.round(cellH * 0.1),
          w: Math.round(cellW * 0.84),
          h: Math.round(cellH * 0.4),
          text: String(row.value),
          size: W * 0.095,
          color: i % 2 === 0 ? p.primary : p.accent,
          weight: 800,
        })
      );
      els.push(
        text({
          x: cx + Math.round(cellW * 0.08),
          y: cy + Math.round(cellH * 0.52),
          w: Math.round(cellW * 0.84),
          h: Math.round(cellH * 0.26),
          text: row.label,
          size: W * 0.028,
          color: p.ink,
          weight: 600,
        })
      );
    });
  }

  els.push(
    text({
      x: pad,
      y: H - Math.round(H * 0.055),
      w: Math.round(W * 0.6),
      h: Math.round(H * 0.035),
      text: input.brand?.name ?? "",
      size: W * 0.022,
      color: p.ink,
      weight: 700,
    })
  );
  return els;
}

/* ————————————————————————————————————————————————
   Criar qualquer coisa
———————————————————————————————————————————————— */
export type StarterKind = "post" | "flyer" | "curriculo" | "convite" | "catalogo" | "apresentacao";

export type Starter = {
  kind: StarterKind;
  label: string;
  blurb: string;
  format: string;
  w: number;
  h: number;
  pages: number;
  contains: string[];
  tools: string[];
};

export const STARTERS: Starter[] = [
  {
    kind: "post",
    label: "Publicação para redes",
    blurb: "Quadrado 1080×1080 com título, suporte e assinatura da marca.",
    format: "ig-square",
    w: 1080,
    h: 1080,
    pages: 1,
    contains: ["Título e subtítulo", "Barra de cor da marca", "Assinatura", "Margens seguras"],
    tools: ["texto", "imagem", "paletas"],
  },
  {
    kind: "flyer",
    label: "Flyer",
    blurb: "A4 vertical (1240×1754) para imprimir ou enviar no WhatsApp.",
    format: "custom",
    w: 1240,
    h: 1754,
    pages: 1,
    contains: ["Cabeçalho com marca", "Oferta em destaque", "Informações de contacto", "Rodapé com cidade"],
    tools: ["texto", "imagem", "QR", "paletas"],
  },
  {
    kind: "curriculo",
    label: "Currículo",
    blurb: "A4 com coluna lateral, perfil, experiência, formação e competências.",
    format: "custom",
    w: 1240,
    h: 1754,
    pages: 1,
    contains: ["Nome e função", "Contactos", "Perfil", "Experiência e formação"],
    tools: ["texto", "formas", "exportar PDF"],
  },
  {
    kind: "convite",
    label: "Convite",
    blurb: "Vertical 1080×1350 com data, hora, local e confirmação.",
    format: "ig-portrait",
    w: 1080,
    h: 1350,
    pages: 1,
    contains: ["Moldura decorativa", "Nome do evento", "Data e local", "Confirmação"],
    tools: ["texto", "formas", "paletas"],
  },
  {
    kind: "catalogo",
    label: "Catálogo",
    blurb: "Três páginas: capa, grelha de produtos e contactos/pedidos.",
    format: "ig-portrait",
    w: 1080,
    h: 1350,
    pages: 3,
    contains: ["Capa", "Grelha de 4 produtos", "Página de encomendas", "Numeração de páginas"],
    tools: ["texto", "imagem", "carrossel"],
  },
  {
    kind: "apresentacao",
    label: "Apresentação",
    blurb: "16:9 (1920×1080) com capa, três temas e fecho.",
    format: "custom",
    w: 1920,
    h: 1080,
    pages: 3,
    contains: ["Capa", "Pontos-chave", "Fecho com contacto", "Numeração"],
    tools: ["texto", "formas", "carrossel"],
  },
];

export function starterByKind(kind: StarterKind): Starter {
  return STARTERS.find((s) => s.kind === kind) ?? STARTERS[0];
}

export function buildStarter(kind: StarterKind, input: { brand?: Brand | null; title?: string }): CanvasDoc[] {
  const spec = starterByKind(kind);
  const W = spec.w;
  const H = spec.h;
  const p = paletteFromBrand(input.brand);
  const brandName = input.brand?.name ?? "A tua marca";
  const title = input.title?.trim() || "";
  const pad = Math.round(W * 0.08);

  if (kind === "post") {
    return [
      {
        bg: p.paper,
        elements: [
          rect({ x: 0, y: 0, w: W, h: Math.round(H * 0.01), fill: p.primary }),
          text({
            x: pad,
            y: Math.round(H * 0.24),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.22),
            text: title || "A tua ideia, bem apresentada",
            size: W * 0.095,
            color: p.ink,
            weight: 800,
            lineHeight: 1.03,
          }),
          text({
            x: pad,
            y: Math.round(H * 0.48),
            w: Math.round(W * 0.72),
            h: Math.round(H * 0.12),
            text: "Uma frase que explica o valor em duas linhas, no máximo.",
            size: W * 0.036,
            color: p.primary,
            weight: 600,
            lineHeight: 1.4,
          }),
          rect({ x: pad, y: Math.round(H * 0.64), w: Math.round(W * 0.2), h: Math.round(H * 0.012), fill: p.accent }),
          text({
            x: pad,
            y: Math.round(H * 0.85),
            w: Math.round(W * 0.6),
            h: Math.round(H * 0.05),
            text: brandName,
            size: W * 0.028,
            color: p.ink,
            weight: 700,
          }),
        ],
      },
    ];
  }

  if (kind === "flyer") {
    return [
      {
        bg: p.paper,
        elements: [
          rect({ x: 0, y: 0, w: W, h: Math.round(H * 0.14), fill: p.primary }),
          text({
            x: pad,
            y: Math.round(H * 0.045),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.05),
            text: brandName,
            size: W * 0.04,
            color: readableOn(p.primary),
            weight: 800,
            uppercase: true,
            letterSpacing: 2,
          }),
          text({
            x: pad,
            y: Math.round(H * 0.2),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.16),
            text: title || "Grande promoção",
            size: W * 0.105,
            color: p.ink,
            weight: 800,
            lineHeight: 1.02,
          }),
          rect({ x: pad, y: Math.round(H * 0.39), w: Math.round(W * 0.56), h: Math.round(H * 0.12), fill: p.accent, radius: Math.round(W * 0.02) }),
          text({
            x: pad + Math.round(W * 0.02),
            y: Math.round(H * 0.435),
            w: Math.round(W * 0.52),
            h: Math.round(H * 0.055),
            text: "−30% até domingo",
            size: W * 0.042,
            color: readableOn(p.accent),
            weight: 800,
            align: "center",
            lineHeight: 1.15,
          }),
          text({
            x: pad,
            y: Math.round(H * 0.575),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.16),
            text: "Escreve aqui o que está incluído, para quem é e o que a pessoa ganha. Duas ou três linhas bastam.",
            size: W * 0.032,
            color: p.ink,
            weight: 500,
            lineHeight: 1.5,
          }),
          rect({ x: 0, y: Math.round(H * 0.82), w: W, h: Math.round(H * 0.18), fill: p.secondary }),
          text({
            x: pad,
            y: Math.round(H * 0.86),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.05),
            text: "Encomendas e informações",
            size: W * 0.03,
            color: readableOn(p.secondary),
            weight: 700,
          }),
          text({
            x: pad,
            y: Math.round(H * 0.91),
            w: Math.round(W * 0.8),
            h: Math.round(H * 0.06),
            text: "+244 9xx xxx xxx · Luanda",
            size: W * 0.045,
            color: p.accent,
            weight: 800,
          }),
        ],
      },
    ];
  }

  if (kind === "curriculo") {
    const sidebarW = Math.round(W * 0.33);
    const sx = Math.round(W * 0.05);
    const sw = Math.round(sidebarW * 0.86);
    const cx = sidebarW + Math.round(W * 0.055);
    const cw = Math.round(W * 0.56);
    const cream = readableOn(p.secondary);
    const rule = (x: number, y: number, w: number, color: string) =>
      rect({ x, y: Math.round(y), w, h: Math.max(2, Math.round(H * 0.0015)), fill: color });
    const heading = (x: number, y: number, w: number, label: string, color: string) =>
      text({
        x,
        y,
        w,
        h: Math.round(H * 0.03),
        text: label,
        size: W * 0.0155,
        color,
        weight: 800,
        uppercase: true,
        letterSpacing: Math.round(W * 0.0022),
      });

    return [
      {
        bg: p.paper,
        elements: [
          rect({ x: 0, y: 0, w: sidebarW, h: H, fill: p.secondary }),

          // identidade
          text({
            x: sx,
            y: Math.round(H * 0.075),
            w: sw,
            h: Math.round(H * 0.13),
            text: "Nome\nApelido",
            size: W * 0.052,
            color: cream,
            weight: 800,
            lineHeight: 1.08,
          }),
          text({
            x: sx,
            y: Math.round(H * 0.215),
            w: sw,
            h: Math.round(H * 0.06),
            text: title || "Gestor de marketing",
            size: W * 0.021,
            color: p.accent,
            weight: 700,
            lineHeight: 1.3,
          }),
          rule(sx, Math.round(H * 0.275), Math.round(W * 0.07), p.accent),

          // contactos
          heading(sx, Math.round(H * 0.305), sw, "Contactos", cream),
          text({
            x: sx,
            y: Math.round(H * 0.335),
            w: sw,
            h: Math.round(H * 0.16),
            text: "+244 9xx xxx xxx\nemail@exemplo.ao\nLuanda, Angola\nlinkedin.com/in/nome",
            size: W * 0.0175,
            color: cream,
            weight: 500,
            lineHeight: 1.75,
          }),

          // competências
          heading(sx, Math.round(H * 0.535), sw, "Competências", cream),
          text({
            x: sx,
            y: Math.round(H * 0.565),
            w: sw,
            h: Math.round(H * 0.18),
            text: "Estratégia de conteúdo\nGestão de equipas\nAnalítica e relatórios\nCopywriting PT\nMeta Ads",
            size: W * 0.0175,
            color: cream,
            weight: 500,
            lineHeight: 1.75,
          }),

          // idiomas
          heading(sx, Math.round(H * 0.745), sw, "Idiomas", cream),
          text({
            x: sx,
            y: Math.round(H * 0.775),
            w: sw,
            h: Math.round(H * 0.07),
            text: "Português — nativo\nInglês — avançado",
            size: W * 0.0175,
            color: cream,
            weight: 500,
            lineHeight: 1.75,
          }),

          // perfil
          heading(cx, Math.round(H * 0.085), cw, "Perfil", p.primary),
          text({
            x: cx,
            y: Math.round(H * 0.117),
            w: cw,
            h: Math.round(H * 0.09),
            text: "Duas ou três linhas sobre a tua experiência, o que fazes bem e o tipo de função que procuras.",
            size: W * 0.019,
            color: p.ink,
            weight: 500,
            lineHeight: 1.6,
          }),
          rule(cx, Math.round(H * 0.215), Math.round(W * 0.06), p.primary),

          // experiência
          heading(cx, Math.round(H * 0.245), cw, "Experiência", p.primary),
          text({
            x: cx,
            y: Math.round(H * 0.275),
            w: cw,
            h: Math.round(H * 0.03),
            text: "2022 — agora · Empresa, Luanda",
            size: W * 0.0195,
            color: p.ink,
            weight: 800,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.302),
            w: cw,
            h: Math.round(H * 0.07),
            text: "Função exercida e principais resultados em números (alcance, vendas, equipa).",
            size: W * 0.019,
            color: p.ink,
            weight: 500,
            lineHeight: 1.6,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.382),
            w: cw,
            h: Math.round(H * 0.03),
            text: "2019 — 2022 · Empresa, Benguela",
            size: W * 0.0195,
            color: p.ink,
            weight: 800,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.409),
            w: cw,
            h: Math.round(H * 0.07),
            text: "Função exercida e o que entregaste de concreto.",
            size: W * 0.019,
            color: p.ink,
            weight: 500,
            lineHeight: 1.6,
          }),
          rule(cx, Math.round(H * 0.5), Math.round(W * 0.06), p.primary),

          // formação
          heading(cx, Math.round(H * 0.53), cw, "Formação", p.primary),
          text({
            x: cx,
            y: Math.round(H * 0.56),
            w: cw,
            h: Math.round(H * 0.03),
            text: "2021 · Licenciatura em Gestão",
            size: W * 0.0195,
            color: p.ink,
            weight: 800,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.587),
            w: cw,
            h: Math.round(H * 0.03),
            text: "Universidade, Angola",
            size: W * 0.018,
            color: p.ink,
            weight: 500,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.645),
            w: cw,
            h: Math.round(H * 0.03),
            text: "2018 · Formação complementar",
            size: W * 0.0195,
            color: p.ink,
            weight: 800,
          }),
          text({
            x: cx,
            y: Math.round(H * 0.672),
            w: cw,
            h: Math.round(H * 0.03),
            text: "Instituição, cidade",
            size: W * 0.018,
            color: p.ink,
            weight: 500,
          }),
          rule(cx, Math.round(H * 0.75), Math.round(W * 0.06), p.primary),

          // nota final
          heading(cx, Math.round(H * 0.78), cw, "Referências", p.primary),
          text({
            x: cx,
            y: Math.round(H * 0.81),
            w: cw,
            h: Math.round(H * 0.06),
            text: "Disponíveis a pedido.",
            size: W * 0.019,
            color: p.ink,
            weight: 500,
            lineHeight: 1.6,
          }),
        ],
      },
    ];
  }

  if (kind === "convite") {
    return [
      {
        bg: p.secondary,
        elements: [
          rect({ x: Math.round(W * 0.04), y: Math.round(H * 0.04), w: Math.round(W * 0.92), h: Math.round(H * 0.04), fill: p.accent, radius: Math.round(W * 0.01) }),
          text({
            x: pad,
            y: Math.round(H * 0.16),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.05),
            text: "Estás convidado",
            size: W * 0.03,
            color: p.accent,
            weight: 700,
            align: "center",
            uppercase: true,
            letterSpacing: 3,
          }),
          text({
            x: pad,
            y: Math.round(H * 0.26),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.2),
            text: title || "Lançamento da coleção",
            size: W * 0.1,
            color: readableOn(p.secondary),
            weight: 800,
            align: "center",
            lineHeight: 1.05,
          }),
          rect({ x: Math.round(W * 0.38), y: Math.round(H * 0.5), w: Math.round(W * 0.24), h: Math.round(H * 0.006), fill: p.accent }),
          text({
            x: pad,
            y: Math.round(H * 0.56),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.08),
            text: "24 de Agosto · 18h00",
            size: W * 0.045,
            color: readableOn(p.secondary),
            weight: 700,
            align: "center",
          }),
          text({
            x: pad,
            y: Math.round(H * 0.63),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.06),
            text: "Espaço Cultural, Luanda",
            size: W * 0.032,
            color: p.accent,
            weight: 600,
            align: "center",
          }),
          text({
            x: pad,
            y: Math.round(H * 0.78),
            w: Math.round(W * 0.84),
            h: Math.round(H * 0.05),
            text: `Confirmação · ${brandName}`,
            size: W * 0.026,
            color: readableOn(p.secondary),
            weight: 600,
            align: "center",
          }),
        ],
      },
    ];
  }

  if (kind === "catalogo") {
    const cover: CanvasDoc = {
      bg: p.primary,
      elements: [
        text({
          x: pad,
          y: Math.round(H * 0.3),
          w: Math.round(W * 0.84),
          h: Math.round(H * 0.2),
          text: title || "Catálogo",
          size: W * 0.115,
          color: readableOn(p.primary),
          weight: 800,
          lineHeight: 1.02,
        }),
        text({
          x: pad,
          y: Math.round(H * 0.53),
          w: Math.round(W * 0.7),
          h: Math.round(H * 0.07),
          text: `${brandName} · ${new Date().getFullYear()}`,
          size: W * 0.032,
          color: readableOn(p.primary),
          weight: 600,
        }),
        text({
          x: pad,
          y: Math.round(H * 0.86),
          w: Math.round(W * 0.6),
          h: Math.round(H * 0.05),
          text: "Arrasta para ver os produtos →",
          size: W * 0.026,
          color: readableOn(p.primary),
          weight: 600,
        }),
      ],
    };

    const grid: CanvasDoc = { bg: p.paper, elements: [
      text({
        x: pad,
        y: Math.round(H * 0.09),
        w: Math.round(W * 0.84),
        h: Math.round(H * 0.07),
        text: "Produtos",
        size: W * 0.07,
        color: p.ink,
        weight: 800,
      }),
    ] };
    const gap = Math.round(W * 0.05);
    const tileW = Math.round((W - pad * 2 - gap) / 2);
    const gridTop = Math.round(H * 0.18);
    const cellH = Math.floor(((H * 0.86 - gridTop)) / 2);
    const imgH = cellH - Math.round(H * 0.088);
    for (let i = 0; i < 4; i++) {
      const x = pad + (i % 2) * (tileW + gap);
      const y = gridTop + Math.floor(i / 2) * cellH;
      grid.elements.push(
        rect({ x, y, w: tileW, h: imgH, fill: "#EEF0F7", radius: Math.round(W * 0.02) }),
        text({
          x,
          y: y + imgH + Math.round(H * 0.012),
          w: tileW,
          h: Math.round(H * 0.026),
          text: `Produto ${i + 1}`,
          size: W * 0.028,
          color: p.ink,
          weight: 700,
        }),
        text({
          x,
          y: y + imgH + Math.round(H * 0.042),
          w: tileW,
          h: Math.round(H * 0.026),
          text: "Kz 00 000",
          size: W * 0.026,
          color: p.primary,
          weight: 800,
        })
      );
    }

    const orders: CanvasDoc = {
      bg: p.secondary,
      elements: [
        text({
          x: pad,
          y: Math.round(H * 0.2),
          w: Math.round(W * 0.84),
          h: Math.round(H * 0.14),
          text: "Como encomendar",
          size: W * 0.085,
          color: readableOn(p.secondary),
          weight: 800,
          lineHeight: 1.05,
        }),
        text({
          x: pad,
          y: Math.round(H * 0.4),
          w: Math.round(W * 0.8),
          h: Math.round(H * 0.28),
          text: "1. Escolhe os produtos\n2. Envia mensagem com os códigos\n3. Combinamos entrega em Luanda\n4. Pagamento na entrega ou transferência",
          size: W * 0.032,
          color: readableOn(p.secondary),
          weight: 500,
          lineHeight: 1.8,
        }),
        text({
          x: pad,
          y: Math.round(H * 0.74),
          w: Math.round(W * 0.8),
          h: Math.round(H * 0.1),
          text: `${brandName}\n+244 9xx xxx xxx`,
          size: W * 0.034,
          color: p.accent,
          weight: 800,
          lineHeight: 1.4,
        }),
      ],
    };
    [cover, grid, orders].forEach((page, i) => {
      page.elements.push(
        text({
          x: W - pad - Math.round(W * 0.14),
          y: H - Math.round(H * 0.06),
          w: Math.round(W * 0.14),
          h: Math.round(H * 0.04),
          text: `${i + 1}/3`,
          size: W * 0.024,
          color: page.bg === p.paper ? p.ink : readableOn(p.secondary),
          weight: 700,
          align: "right",
        })
      );
    });
    return [cover, grid, orders];
  }

  // apresentação
  const cover: CanvasDoc = {
    bg: p.primary,
    elements: [
      text({
        x: pad,
        y: Math.round(H * 0.3),
        w: Math.round(W * 0.7),
        h: Math.round(H * 0.24),
        text: title || "Apresentação",
        size: W * 0.06,
        color: readableOn(p.primary),
        weight: 800,
        lineHeight: 1.02,
      }),
      text({
        x: pad,
        y: Math.round(H * 0.58),
        w: Math.round(W * 0.6),
        h: Math.round(H * 0.08),
        text: brandName,
        size: W * 0.02,
        color: p.accent,
        weight: 700,
        uppercase: true,
        letterSpacing: 3,
      }),
      rect({ x: W - Math.round(W * 0.28), y: Math.round(H * 0.3), w: Math.round(W * 0.2), h: Math.round(H * 0.4), fill: p.accent, radius: Math.round(W * 0.01) }),
    ],
  };
  const points: CanvasDoc = {
    bg: p.paper,
    elements: [
      text({
        x: pad,
        y: Math.round(H * 0.12),
        w: Math.round(W * 0.8),
        h: Math.round(H * 0.12),
        text: "Pontos-chave",
        size: W * 0.038,
        color: p.ink,
        weight: 800,
      }),
      text({
        x: pad,
        y: Math.round(H * 0.3),
        w: Math.round(W * 0.42),
        h: Math.round(H * 0.36),
        text: "• Primeiro ponto\n\n• Segundo ponto\n\n• Terceiro ponto",
        size: W * 0.02,
        color: p.ink,
        weight: 600,
        lineHeight: 1.6,
      }),
      rect({ x: W - pad - Math.round(W * 0.36), y: Math.round(H * 0.3), w: Math.round(W * 0.36), h: Math.round(H * 0.36), fill: "#EEF0F7", radius: Math.round(W * 0.012) }),
      text({
        x: W - pad - Math.round(W * 0.32),
        y: Math.round(H * 0.42),
        w: Math.round(W * 0.28),
        h: Math.round(H * 0.12),
        text: "Gráfico ou imagem",
        size: W * 0.016,
        color: p.primary,
        weight: 700,
        align: "center",
      }),
    ],
  };
  const closing: CanvasDoc = {
    bg: p.secondary,
    elements: [
      text({
        x: pad,
        y: Math.round(H * 0.34),
        w: Math.round(W * 0.7),
        h: Math.round(H * 0.2),
        text: "Obrigado",
        size: W * 0.06,
        color: readableOn(p.secondary),
        weight: 800,
      }),
      text({
        x: pad,
        y: Math.round(H * 0.58),
        w: Math.round(W * 0.6),
        h: Math.round(H * 0.1),
        text: `${brandName}\n+244 9xx xxx xxx · Luanda`,
        size: W * 0.018,
        color: p.accent,
        weight: 600,
        lineHeight: 1.5,
      }),
    ],
  };
  [cover, points, closing].forEach((page, i) => {
    page.elements.push(
      text({
        x: W - pad - Math.round(W * 0.1),
        y: H - Math.round(H * 0.09),
        w: Math.round(W * 0.1),
        h: Math.round(H * 0.05),
        text: `${i + 1}/3`,
        size: W * 0.012,
        color: page.bg === p.paper ? p.ink : readableOn(page.bg),
        weight: 700,
        align: "right",
      })
    );
  });
  return [cover, points, closing];
}
