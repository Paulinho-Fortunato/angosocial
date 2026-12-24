export type Plan = "free" | "pro" | "team";

export type PostStatus =
  | "rascunho"
  | "em_revisao"
  | "aprovada"
  | "agendada"
  | "publicada"
  | "arquivada"
  | "rejeitada";

export type ElementType = "text" | "rect" | "image" | "ellipse" | "line" | "graphic";

/** Sombra de texto (todos os valores em px do canvas). */
export interface TextShadow {
  x: number;
  y: number;
  blur: number;
  color: string;
}

/** Contorno de texto. */
export interface TextStroke {
  width: number;
  color: string;
}

/** Enquadramento de imagem: zoom e ponto focal normalizados (0–1). */
export interface ImageCrop {
  zoom: number;
  fx: number;
  fy: number;
}

/**
 * Traçado do selo de "conta verificada" (viewBox 24×24) — partilhado entre
 * o ícone SVG (`IconVerified`) e a exportação em canvas 2D. Manter uma
 * única fonte evita desenhar dois selos diferentes no ecrã e no ficheiro.
 */
export const VERIFIED_SEAL_PATH =
  "M12 2.2 14.7 4l3.25-.05.95 3.1 2.65 1.9-1 3.1 1 3.1-2.65 1.9-.95 3.1-3.25-.05L12 22l-2.7-1.9-3.25.05-.95-3.1-2.65-1.9 1-3.1-1-3.1L6.05 7.1 7 4l3.25.05L12 2.2Z";

export interface CanvasElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  w: number;
  h: number;
  // texto
  text?: string;
  /**
   * Mostra um selo visual de verificação ao lado do texto (ex.: um @utilizador).
   * É apenas um elemento decorativo do design — não indica verificação
   * oficial por qualquer rede social.
   */
  verified?: boolean;
  fontSize?: number;
  weight?: number;
  fontFamily?: string;
  color?: string;
  align?: "left" | "center" | "right";
  letterSpacing?: number;
  lineHeight?: number;
  italic?: boolean;
  uppercase?: boolean;
  shadow?: TextShadow | null;
  stroke?: TextStroke | null;
  // forma
  fill?: string;
  /** Preenchimento da forma com imagem (URL ou data URL; recortada pela
   * forma). Tem prioridade sobre `fill`; o ajuste usa `fit`. */
  fillImage?: string;
  radius?: number;
  // elemento gráfico da biblioteca (`src/lib/graphics.ts`): guarda só o id;
  // os traçados vivem na biblioteca e são desenhados no ecrã e na exportação
  graphic?: string;
  // gráfico com gradiente da marca activo (Instagram/Facebook); ao mudar
  // a cor manualmente nas Propriedades, volta a preenchimento sólido
  gradient?: boolean;
  /** Grupo (agrupamento do editor): elementos com o mesmo groupId
   * movem-se e redimensionam juntos. */
  groupId?: string;
  // imagem
  src?: string;
  fit?: "cover" | "contain";
  filter?: string; // CSS filter (brightness/contraste/saturação/sepia/hue) — sai também na exportação
  crop?: ImageCrop | null;
  opacity?: number;
  rotation?: number;
}

export interface CanvasDoc {
  /** Versão do formato do documento — permite migrações futuras. */
  version?: number;
  bg: string;
  elements: CanvasElement[];
}

/**
 * Documento de template: a página 1 vive em `bg`/`elements` e as restantes
 * (quando é um carrossel) em `pages`.
 */
export interface TemplateDoc extends CanvasDoc {
  pages?: CanvasDoc[];
}

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  plan: Plan;
  onboarding_done: boolean;
  role: string;
  business_sector?: string | null;
  created_at: string;
}

export interface Brand {
  id: string;
  owner_id: string;
  name: string;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  fonts: Record<string, string>;
  website: string | null;
  social: Record<string, string>;
  rules: string | null;
  /** Brand Kit inteligente (AngoSocial AI) */
  sector?: string | null;
  tone?: string | null;
  audience?: string | null;
  created_at: string;
}

export interface Project {
  id: string;
  owner_id: string;
  brand_id: string | null;
  name: string;
  description: string | null;
  cover_url: string | null;
  status: "ativo" | "pausado" | "arquivado";
  created_at: string;
}

export interface Template {
  id: string;
  owner_id: string | null;
  name: string;
  description: string | null;
  category: string;
  tags: string[];
  format: string;
  width: number;
  height: number;
  preview_url: string | null;
  data: TemplateDoc;
  premium: boolean;
  active: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  owner_id: string;
  project_id: string | null;
  brand_id: string | null;
  title: string;
  format: string;
  width: number;
  height: number;
  canvas: CanvasDoc;
  pages: CanvasDoc[];
  caption: string | null;
  hashtags: string | null;
  alt_text: string | null;
  first_comment: string | null;
  link: string | null;
  status: PostStatus;
  scheduled_at: string | null;
  /** URLs públicas (bucket published-media) das imagens renderizadas
   *  para publicação automática no Instagram; null até renderizar. */
  media_urls?: string[] | null;
  published_at?: string | null;
  published_media_id?: string | null;
  publish_error?: string | null;
  thumb_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface FileRow {
  id: string;
  owner_id: string;
  project_id: string | null;
  name: string;
  path: string | null;
  mime: string | null;
  size: number;
  kind: "imagem" | "video" | "logo" | "fonte" | "template" | "export";
  folder: string;
  tags: string[];
  favorite: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  kind: string;
  body: string;
  read: boolean;
  created_at: string;
}
