import type { PostStatus } from "./types";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const MESES = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

/** Código público do utilizador (ex.: AS-9F3C21AB) — derivado do UUID,
 *  estável e único o suficiente para suporte/administração. */
export function userCode(id: string): string {
  const clean = id.replace(/[^a-f0-9]/gi, "").toUpperCase();
  return `AS-${(clean.slice(0, 8) || "00000000").padEnd(8, "0")}`;
}

export function formatDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return `${d.getDate()} ${MESES[d.getMonth()]}`;
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getDate()} ${MESES[d.getMonth()]}, ${hh}:${mm}`;
}

export function formatTime(iso: string | null | undefined) {
  if (!iso) return "";
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function relativeTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const min = Math.round(diff / 60000);
  if (min < 1) return "agora";
  if (min < 60) return `há ${min} min`;
  const h = Math.round(min / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  if (d < 7) return `há ${d} d`;
  return formatDate(iso);
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 12) return "Bom dia";
  if (h < 19) return "Boa tarde";
  return "Boa noite";
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}

export function initials(name: string | null | undefined) {
  if (!name) return "??";
  return name
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export const STATUS_META: Record<
  PostStatus,
  { label: string; stamp: string; dot: string }
> = {
  rascunho: { label: "Rascunho", stamp: "text-ink-2 border-ink-2/50", dot: "bg-ink-2" },
  em_revisao: { label: "Em revisão", stamp: "text-warn border-warn/60", dot: "bg-warn" },
  aprovada: { label: "Aprovada", stamp: "text-ok border-ok/60", dot: "bg-ok" },
  agendada: { label: "Agendada", stamp: "text-primary border-primary/60", dot: "bg-primary" },
  publicada: { label: "Publicada", stamp: "text-ok border-ok/60", dot: "bg-ok" },
  arquivada: { label: "Arquivada", stamp: "text-ink-2 border-ink-2/40", dot: "bg-ink-2/50" },
  rejeitada: { label: "Rejeitada", stamp: "text-bad border-bad/60", dot: "bg-bad" },
};

export const FORMATS: Record<
  string,
  { label: string; short: string; w: number; h: number; social: "Instagram" | "Facebook" | "Outro" }
> = {
  "ig-square": { label: "Publicação quadrada", short: "Quadrada", w: 1080, h: 1080, social: "Instagram" },
  "ig-portrait": { label: "Publicação vertical", short: "Vertical", w: 1080, h: 1350, social: "Instagram" },
  "ig-story": { label: "Story", short: "Story", w: 1080, h: 1920, social: "Instagram" },
  "ig-reel": { label: "Capa de Reel", short: "Reel", w: 1080, h: 1920, social: "Instagram" },
  "ig-carousel": { label: "Carrossel", short: "Carrossel", w: 1080, h: 1080, social: "Instagram" },
  "ig-ad": { label: "Anúncio", short: "Anúncio", w: 1080, h: 1080, social: "Instagram" },
  "fb-post": { label: "Publicação", short: "Post", w: 1200, h: 630, social: "Facebook" },
  "fb-cover": { label: "Capa de página", short: "Capa", w: 820, h: 312, social: "Facebook" },
  "fb-profile": { label: "Foto de perfil", short: "Avatar", w: 500, h: 500, social: "Facebook" },
  "fb-story": { label: "Story", short: "Story", w: 1080, h: 1920, social: "Facebook" },
  "fb-event": { label: "Evento", short: "Evento", w: 1920, h: 1005, social: "Facebook" },
  "fb-ad": { label: "Anúncio", short: "Anúncio", w: 1200, h: 628, social: "Facebook" },
  "fb-banner": { label: "Banner", short: "Banner", w: 1640, h: 624, social: "Facebook" },
  custom: { label: "Tamanho personalizado", short: "Custom", w: 1080, h: 1080, social: "Outro" },
};

export const TEMPLATE_CATEGORIES = [
  "Promoções",
  "Novidades",
  "Lançamentos",
  "Eventos",
  "Frases",
  "Testemunhos",
  "Produtos",
  "Serviços",
  "Datas comemorativas",
  "Educação",
  "Informações",
  "Antes e depois",
  "Ofertas",
  "Menus",
  "Imobiliário",
  "Saúde",
  "Fitness",
  "Beleza",
  "Moda",
  "Restauração",
  "Turismo",
  "Finanças",
  "Tecnologia",
  "Marca pessoal",
  "Recrutamento",
];
