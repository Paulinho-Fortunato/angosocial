"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { CanvasRenderer } from "@/components/CanvasRenderer";
import { Button, Stamp } from "@/components/ui";
import { useToast } from "@/components/toast";
import { downloadBlob, renderToBlob } from "@/lib/export-image";
import { adaptDoc, autoFixDoc } from "@/lib/content-tools";
import { GRAPHICS, GRAPHIC_CATEGORIES, getGraphic, graphicMatches, graphicMatchesCategory, gradientEndpoints } from "@/lib/graphics";
import { AiTool } from "@/components/editor/AiTool";
import { ImageTool } from "@/components/editor/ImageTool";
import {
  AnalysePanel,
  CaptionPanel,
  CarouselPanel,
  InfographicPanel,
  ResizePanel,
} from "@/components/editor/tools";
import QRCode from "qrcode";
import { cn, formatDateTime, FORMATS, STATUS_META } from "@/lib/utils";
import { savePostMedia, uploadPostMedia } from "@/lib/publish";
import { socialPublicar } from "@/lib/social";
import type { Brand, CanvasDoc, CanvasElement, Post, PostStatus } from "@/lib/types";
import {
  IconChevronDown,
  IconCircle,
  IconCopy,
  IconDots,
  IconDownload,
  IconDroplet,
  IconEye,
  IconImage,
  IconGrid,
  IconLayers,
  IconList,
  IconMessage,
  IconPalette,
  IconRedo,
  IconSearch,
  IconSend,
  IconSquare,
  IconSparkle,
  IconStar,
  IconTrash,
  IconType,
  IconUndo,
  IconVerified,
  IconWand,
  IconX,
} from "@/components/icons";

const FONTS = [
  { css: "Archivo", import: "Archivo:wght@400;500;600;700;800", group: "Modernas" },
  { css: "Bebas Neue", import: "Bebas+Neue", group: "Impactantes" },
  { css: "Playfair Display", import: "Playfair+Display:wght@400;700", group: "Elegantes" },
  { css: "Lora", import: "Lora:wght@400;600", group: "Elegantes" },
  { css: "Caveat", import: "Caveat:wght@500;700", group: "Manuscritas" },
  { css: "Fredoka", import: "Fredoka:wght@400;600;700", group: "Divertidas" },
];

const FONT_GROUPS = FONTS.reduce<Record<string, string[]>>((acc, f) => {
  (acc[f.group] ??= []).push(f.css);
  return acc;
}, {});

/* ——— cor: conversões e geração de paletas ——— */
type PaletteMode = "mono" | "analogo" | "complementar" | "triade" | "tetrade" | "pastel" | "escuro";

const PALETTE_MODES: { key: PaletteMode; label: string }[] = [
  { key: "mono", label: "Monocromático" },
  { key: "analogo", label: "Análogo" },
  { key: "complementar", label: "Complementar" },
  { key: "triade", label: "Tríade" },
  { key: "tetrade", label: "Tétrade" },
  { key: "pastel", label: "Pastel" },
  { key: "escuro", label: "Escuro" },
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`.toUpperCase();
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255, gn = g / 255, bn = b / 255;
  const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l * 100];
  const sat = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
  else if (max === gn) h = ((bn - rn) / d + 2) * 60;
  else h = ((rn - gn) / d + 4) * 60;
  return [h, sat * 100, l * 100];
}

function hslToHex(h: number, s: number, l: number): string {
  const hh = ((h % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, s)) / 100;
  const ll = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  const seg = Math.floor(hh / 60) % 6;
  const rgb: [number, number, number] =
    seg === 0 ? [c, x, 0]
      : seg === 1 ? [x, c, 0]
        : seg === 2 ? [0, c, x]
          : seg === 3 ? [0, x, c]
            : seg === 4 ? [x, 0, c]
              : [c, 0, x];
  return rgbToHex((rgb[0] + m) * 255, (rgb[1] + m) * 255, (rgb[2] + m) * 255);
}

/** Gera 5 cores harmonizadas a partir de uma cor base. */
function generatePalette(base: string, mode: PaletteMode): string[] {
  const [h, s, l] = rgbToHsl(...hexToRgb(base));
  switch (mode) {
    case "mono":
      return [-26, -13, 0, 13, 26].map((d) => hslToHex(h, s, l + d));
    case "analogo":
      return [-40, -20, 0, 20, 40].map((d) => hslToHex(h + d, s, l));
    case "complementar":
      return [
        hslToHex(h, Math.min(90, s), Math.min(88, l + 18)),
        hslToHex(h, s, l),
        hslToHex(h + 180, s, l),
        hslToHex(h + 180, Math.min(90, s), Math.min(88, l + 18)),
        hslToHex(h, s, Math.max(12, l - 22)),
      ];
    case "triade":
      return [h, h + 120, h + 240, h, h + 120].map((hh, i) =>
        hslToHex(hh, s, Math.min(94, Math.max(14, l + (i < 3 ? 8 : -12))))
      );
    case "tetrade":
      return [h, h + 90, h + 180, h + 270, h].map((hh, i) =>
        hslToHex(hh, s, i === 4 ? Math.max(12, l - 14) : l)
      );
    case "pastel":
      return [-22, -11, 0, 11, 22].map((d, i) =>
        hslToHex(h + d, Math.min(62, Math.max(22, s * 0.5)), [86, 76, 90, 70, 82][i])
      );
    case "escuro":
      return [-18, -9, 0, 9, 18].map((d) => hslToHex(h + d, Math.max(20, s * 0.95), Math.max(10, l * 0.45 + d / 3)));
    default:
      return [base];
  }
}

const BASE_PALETTE = ["#4F46E5", "#FF6B4A", "#172033", "#FFFFFF", "#F7F8FC", "#FFF7EA", "#10B981", "#F59E0B"];

/**
 * As cores da marca activa entram à frente da paleta, para que fiquem
 * disponíveis em qualquer elemento de qualquer template.
 */
function palette(colors: string[] | null): string[] {
  if (!colors?.length) return BASE_PALETTE;
  const brandKeys = colors.map((c) => c.toLowerCase());
  return [...colors, ...BASE_PALETTE.filter((c) => !brandKeys.includes(c.toLowerCase()))];
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function slug(s: string) {
  return (
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "publicacao"
  );
}

let fontLinksLoaded = false;
function loadFontLinks() {
  if (fontLinksLoaded || typeof document === "undefined") return;
  fontLinksLoaded = true;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href =
    "https://fonts.googleapis.com/css2?" +
    FONTS.map((f) => `family=${f.import}`).join("&") +
    "&display=swap";
  document.head.appendChild(link);
}

/** Preferência do utilizador: guardar automaticamente enquanto edita.
 * Fica neste dispositivo (localStorage), não na conta — não exige
 * nenhuma alteração à base de dados. */
const AUTOSAVE_STORAGE_KEY = "angosocial:editor-autosave";
const AUTOSAVE_CHANGED_EVENT = "angosocial-editor-autosave-changed";

function subscribeAutosave(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(AUTOSAVE_CHANGED_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(AUTOSAVE_CHANGED_EVENT, onChange);
  };
}

function getAutosaveSnapshot() {
  try {
    return window.localStorage.getItem(AUTOSAVE_STORAGE_KEY) !== "0";
  } catch {
    return true;
  }
}

function getServerAutosaveSnapshot() {
  return true;
}

export function Editor({ post, templateId }: { post: Post; templateId?: string }) {
  // Modo template (admin): o "post" é um documento sintético construído a
  // partir do template e guardar escreve na tabela `templates` via API
  // admin — nunca numa linha de `posts`.
  const isTemplateMode = Boolean(templateId);
  const exitPath = isTemplateMode ? "/admin" : "/conteudos";
  const router = useRouter();
  const toast = useToast();
  const supabase = useMemo(() => createClient(), []);

  const initialPages: CanvasDoc[] = (post.pages?.length ? post.pages : [post.canvas]).filter(
    (p): p is CanvasDoc => !!p && Array.isArray(p.elements)
  );
  const [allPages, setAllPages] = useState<CanvasDoc[]>(
    initialPages.length ? initialPages : [{ bg: "#FFFFFF", elements: [] }]
  );
  const [pageIndex, setPageIndex] = useState(0);
  const pageIndexRef = useRef(0);
  const doc = allPages[pageIndex] ?? allPages[0];
  /** Escreve sempre na página activa, mantendo a identidade estável do setter. */
  const setDoc = useCallback((updater: CanvasDoc | ((d: CanvasDoc) => CanvasDoc)) => {
    setAllPages((prev) => {
      const i = Math.min(pageIndexRef.current, prev.length - 1);
      const cur = prev[i];
      const next = typeof updater === "function" ? (updater as (d: CanvasDoc) => CanvasDoc)(cur) : updater;
      if (!next || next === cur) return prev;
      const copy = prev.slice();
      copy[i] = next;
      return copy;
    });
  }, []);
  const [past, setPast] = useState<CanvasDoc[]>([]);
  const [future, setFuture] = useState<CanvasDoc[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [guides, setGuides] = useState(true);
  const [snapGuide, setSnapGuide] = useState<{ x: number | null; y: number | null }>({ x: null, y: null });
  const [tab, setTab] = useState<"props" | "layers" | "caption">("props");
  const [panelOpen, setPanelOpen] = useState(false); // painel recolhido por omissão em mobile
  const [saveState, setSaveState] = useState<"saved" | "saving" | "dirty" | "error">("saved");
  const storedAutosave = useSyncExternalStore(subscribeAutosave, getAutosaveSnapshot, getServerAutosaveSnapshot);
  const [autosaveOverride, setAutosaveOverride] = useState<boolean | null>(null);
  const autosave = autosaveOverride ?? storedAutosave;
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [title, setTitle] = useState(post.title);
  const [caption, setCaption] = useState(post.caption ?? "");
  const [hashtags, setHashtags] = useState(post.hashtags ?? "");
  const [alt, setAlt] = useState(post.alt_text ?? "");
  const [firstComment, setFirstComment] = useState(post.first_comment ?? "");
  const [link, setLink] = useState(post.link ?? "");
  const [status, setStatus] = useState<PostStatus>(post.status);
  const [scheduled, setScheduled] = useState(toLocalInput(post.scheduled_at));
  // publicação automática no Instagram (tab Legenda)
  const [igAccount, setIgAccount] = useState<{
    id: string;
    username: string | null;
    token_expires_at: string | null;
  } | null>(null);
  const [igLoaded, setIgLoaded] = useState(false);
  const [igTokenExpired, setIgTokenExpired] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [schedulingAuto, setSchedulingAuto] = useState(false);
  const [publishedAt, setPublishedAt] = useState<string | null>(post.published_at ?? null);
  const [publishedMediaId, setPublishedMediaId] = useState<string | null>(
    post.published_media_id ?? null
  );
  const [publishError, setPublishError] = useState<string | null>(post.publish_error ?? null);

  useEffect(() => {
    if (isTemplateMode) return;
    let alive = true;
    (async () => {
      const { data } = await supabase
        .from("social_accounts")
        .select("id, username, token_expires_at")
        .eq("platform", "instagram")
        .eq("status", "ligado")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!alive) return;
      setIgAccount(data ?? null);
      setIgTokenExpired(
        Boolean(
          data?.token_expires_at &&
            new Date(data.token_expires_at).getTime() <
              Date.now()
        )
      );
      setIgLoaded(true);
    })();
    return () => {
      alive = false;
    };
  }, [supabase, isTemplateMode]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewIdx, setPreviewIdx] = useState(0);
  const [exportOpen, setExportOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [graphicsOpen, setGraphicsOpen] = useState(false);
  const [graphicsQuery, setGraphicsQuery] = useState("");
  const [graphicsCat, setGraphicsCat] = useState("all");
  const [qrText, setQrText] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteBase, setPaletteBase] = useState("#4F46E5");
  const [paletteMode, setPaletteMode] = useState<PaletteMode>("analogo");
  const [analyseOpen, setAnalyseOpen] = useState(false);
  const [captionToolOpen, setCaptionToolOpen] = useState(false);
  const [resizeOpen, setResizeOpen] = useState(false);
  const [carouselToolOpen, setCarouselToolOpen] = useState(false);
  const [infoToolOpen, setInfoToolOpen] = useState(false);
  const [resizeBusy, setResizeBusy] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [imageToolOpen, setImageToolOpen] = useState(false);
  /** Menus flutuantes da toolbar ("Formas" / "Mais"), com posição
   * calculada a partir do botão clicado (fixed, fora do contentor
   * com scroll horizontal que os cortaria). */
  const [openMenu, setOpenMenu] = useState<null | "shapes" | "more">(null);
  /** Menu de atalho do elemento (pressionar e segurar / botão direito):
   * editar texto, cor, opacidade, duplicar, ordem e apagar. */
  const [ctxMenu, setCtxMenu] = useState<null | { elId: string; x: number; y: number; sheet?: boolean }>(null);
  /** A sessão do menu empurra o histórico uma única vez (primeira alteração). */
  const ctxHistRef = useRef(false);
  const ctxSeqRef = useRef(0);
  /** Temporizador do "pressionar e segurar" que abre o menu do elemento. */
  const longPressRef = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  /** Com o menu aberto por pressionar, o resto desse gesto não move o elemento. */
  const suppressGestureRef = useRef(false);
  /** Selecção múltipla (Shift+clique) para agrupar e mover vários elementos. */
  const [multiSel, setMultiSel] = useState<string[]>([]);
  const groupSeqRef = useRef(0);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({ top: 0, left: 0 });
  const [brand, setBrand] = useState<Brand | null>(null);
  const [textOverflow, setTextOverflow] = useState(false);

  const wrapRef = useRef<HTMLDivElement>(null);
  const editMenuRef = useRef<HTMLDetailsElement>(null);
  const hasUnsavedRef = useRef(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelScrollRef = useRef<HTMLDivElement>(null);
  /** Zoom definido manualmente pelo utilizador (-/+): quando true, o
   * ajuste automático ao ecrã não volta a interferir. */
  const userZoomedRef = useRef(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const replaceRef = useRef<HTMLInputElement>(null);
  const fillImageRef = useRef<HTMLInputElement>(null);
  const saveSequence = useRef(0);
  const graphicSeqRef = useRef(0);
  const firstRun = useRef(true);

  const selected = doc.elements.find((e) => e.id === sel) ?? null;
  const ctxEl = ctxMenu ? (doc.elements.find((e) => e.id === ctxMenu.elId) ?? null) : null;

  // Elementos efectivamente seleccionados: sel + multiSel, expandindo
  // qualquer grupo tocado para todos os seus membros. Sem selecção
  // principal, a selecção múltipla é ignorada (limpa-se sozinha).
  const effIds = useMemo(() => {
    const base = new Set<string>([sel, ...(sel ? multiSel : [])].filter((x): x is string => Boolean(x)));
    const groups = new Set(
      doc.elements.filter((e) => base.has(e.id) && e.groupId).map((e) => e.groupId as string),
    );
    doc.elements.forEach((e) => {
      if (e.groupId && groups.has(e.groupId)) base.add(e.id);
    });
    return [...base].filter((id) => doc.elements.some((e) => e.id === id));
  }, [doc.elements, sel, multiSel]);

  const selEls = effIds
    .map((id) => doc.elements.find((e) => e.id === id))
    .filter((e): e is CanvasElement => Boolean(e));
  const selBox =
    selEls.length > 1
      ? {
          x: Math.min(...selEls.map((e) => e.x)),
          y: Math.min(...selEls.map((e) => e.y)),
          w: Math.max(...selEls.map((e) => e.x + e.w)) - Math.min(...selEls.map((e) => e.x)),
          h: Math.max(...selEls.map((e) => e.y + e.h)) - Math.min(...selEls.map((e) => e.y)),
        }
      : null;

  const format = FORMATS[post.format];

  // cores da marca activa ficam à frente da paleta em todos os seletores
  const brandPalette = brand ? [brand.primary_color, brand.secondary_color, brand.accent_color] : null;

  /** Zoom por omissão: ajustar apenas pela LARGURA (sem passar os
   * 100%). A altura faz scroll na área do canvas — ajustar também
   * pela altura encolhia o canvas para valores ilegíveis (25%)
   * sempre que o painel inferior abria em ecrãs pequenos. */
  const fitZoom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const cs = getComputedStyle(el);
    const padX = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    const availW = el.clientWidth - padX;
    if (availW <= 0) return;
    const bw = post.height > post.width ? 360 : 560;
    const fit = Math.min(availW / bw, 1);
    setZoom(Math.max(0.35, Math.round(fit * 100) / 100));
  }, [post.height, post.width]);

  function zoomBy(delta: number) {
    userZoomedRef.current = true;
    setZoom((z) => Math.min(2, Math.max(0.5, +(z + delta).toFixed(2))));
  }

  function resetZoomFit() {
    userZoomedRef.current = false;
    fitZoom();
  }

  /** Toque duplo no fundo do canvas (só toque): amplia; repetir volta ao ajuste. */
  function onCanvasDoubleTap(e: React.MouseEvent) {
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    if ((e.target as HTMLElement).closest("[data-el-id]")) return;
    if (userZoomedRef.current) {
      resetZoomFit();
    } else {
      userZoomedRef.current = true;
      setZoom((z) => Math.min(2, Math.max(1.25, Math.round(z * 1.6 * 100) / 100)));
    }
  }

  /** Abre/fecha um menu da toolbar posicionado junto ao botão:
   * em ecrãs largos abre para a direita da rail; nos restantes,
   * por baixo da barra (sem sair do ecrã à direita). */
  function toggleMenu(kind: "shapes" | "more", e: React.MouseEvent<HTMLButtonElement>) {
    if (openMenu === kind) {
      setOpenMenu(null);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    const desktop = window.innerWidth >= 1024;
    const panelW = 256;
    setMenuPos({
      top: desktop ? r.top : r.bottom + 6,
      left: desktop ? r.right + 6 : Math.max(12, Math.min(r.left, window.innerWidth - panelW - 12)),
    });
    setOpenMenu(kind);
  }

  // novo formato/dimensões → volta a valer o ajuste automático
  useEffect(() => {
    userZoomedRef.current = false;
  }, [post.height, post.width]);

  // ajuste inicial e sempre que o espaço do canvas mudar (rotação,
  // redimensionamento, abrir/fechar o painel em ecrãs pequenos)
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const apply = () => {
      if (!userZoomedRef.current) fitZoom();
    };
    apply();
    const ro = new ResizeObserver(apply);
    ro.observe(el);
    return () => ro.disconnect();
  }, [fitZoom]);

  // a posição fixed dos menus deixaria de corresponder ao botão
  useEffect(() => {
    const onResize = () => setOpenMenu(null);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    loadFontLinks();
    supabase
      .from("brands")
      .select("*")
      .order("created_at")
      .limit(1)
      .maybeSingle()
      .then(({ data }) => setBrand((data as Brand) ?? null));
  }, [supabase]);

  /* ——— protecção contra perda de alterações por guardar ——— */
  useEffect(() => {
    if (saveState === "saved") return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  /* ——— histórico ——— */
  const beginHistory = useCallback(() => {
    setPast((p) => [...p.slice(-49), doc]);
    setFuture([]);
  }, [doc]);

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture((f) => [doc, ...f]);
    setDoc(past[past.length - 1]);
    setPast((p) => p.slice(0, -1));
    setSel(null);
  }, [past, doc]);

  const redo = useCallback(() => {
    if (!future.length) return;
    setPast((p) => [...p, doc]);
    setDoc(future[0]);
    setFuture((f) => f.slice(1));
    setSel(null);
  }, [future, doc, setDoc]);

  /* ——— páginas do carrossel ——— */
  useEffect(() => {
    pageIndexRef.current = pageIndex;
  }, [pageIndex]);

  const gotoPage = useCallback((i: number) => {
    setPageIndex(i);
    pageIndexRef.current = i;
    setSel(null);
    setPast([]);
    setFuture([]);
  }, []);

  const addPage = useCallback(
    (mode: "duplicate" | "blank") => {
      const base: CanvasDoc =
        mode === "duplicate"
          ? {
              bg: doc.bg,
              elements: doc.elements.map((e) => ({
                ...e,
                id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              })),
            }
          : { bg: doc.bg, elements: [] };
      setAllPages((prev) => {
        const next = prev.slice();
        next.splice(pageIndexRef.current + 1, 0, base);
        return next;
      });
      gotoPage(pageIndexRef.current + 1);
      toast.push(mode === "duplicate" ? "Página duplicada" : "Página em branco criada");
    },
    [doc, gotoPage, toast]
  );

  const deletePage = useCallback(
    (i: number) => {
      setAllPages((prev) => (prev.length <= 1 ? prev : prev.filter((_, k) => k !== i)));
      if (allPages.length <= 1) return;
      const next = i < pageIndexRef.current ? pageIndexRef.current - 1 : Math.min(pageIndexRef.current, allPages.length - 2);
      gotoPage(Math.max(0, next));
      toast.push(`Página ${i + 1} removida`, "info");
    },
    [allPages.length, gotoPage, toast]
  );

  const movePage = useCallback(
    (i: number, dir: -1 | 1) => {
      const j = i + dir;
      if (j < 0 || j >= allPages.length) return;
      setAllPages((prev) => {
        const next = prev.slice();
        [next[i], next[j]] = [next[j], next[i]];
        return next;
      });
      if (pageIndexRef.current === i) gotoPage(j);
      else if (pageIndexRef.current === j) gotoPage(i);
    },
    [allPages.length, gotoPage]
  );

  const updateEl = useCallback((id: string, patch: Partial<CanvasElement>) => {
    setDoc((d) => ({
      ...d,
      elements: d.elements.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }, []);

  const commitEl = useCallback(
    (id: string, patch: Partial<CanvasElement>) => {
      beginHistory();
      updateEl(id, patch);
    },
    [beginHistory, updateEl]
  );

  /* ——— guardar: manual ou automático, conforme a escolha do utilizador ——— */

  const saveNow = useCallback(async (): Promise<boolean> => {
    const sequence = ++saveSequence.current;
    setSaveState("saving");
    if (isTemplateMode && templateId) {
      const res = await fetch("/api/admin/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update-design",
          id: templateId,
          name: title,
          format: post.format,
          width: post.width,
          height: post.height,
          data: {
            ...allPages[0],
            version: 1,
            pages: allPages.map((p) => ({ ...p, version: 1 })),
          },
        }),
      }).catch(() => null);
      if (sequence !== saveSequence.current) return false;
      const ok = Boolean(res?.ok);
      setSaveState(ok ? "saved" : "error");
      return ok;
    }
    const { error } = await supabase
      .from("posts")
      .update({
        canvas: { ...allPages[0], version: 1 },
        pages: allPages.map((p) => ({ ...p, version: 1 })),
        title,
        caption,
        hashtags,
        alt_text: alt,
        first_comment: firstComment,
        link,
      })
      .eq("id", post.id)
      .select("id")
      .single();
    // Não deixar uma resposta antiga substituir o estado de um save mais recente.
    if (sequence !== saveSequence.current) return false;
    setSaveState(error ? "error" : "saved");
    return !error;
  }, [allPages, title, caption, hashtags, alt, firstComment, link, post.id, post.format, post.width, post.height, isTemplateMode, templateId, supabase]);

  // qualquer alteração marca "por guardar" (e invalida saves em curso);
  // quem guarda a seguir é o temporizador automático ou o botão Guardar
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    saveSequence.current++;
    setSaveState("dirty");
  }, [allPages, title, caption, hashtags, alt, firstComment, link]);

  // autoguardado apenas quando o utilizador o tem activado; ao activá-lo
  // com alterações pendentes, estas são guardadas de imediato (sem esperar
  // por outra alteração)
  useEffect(() => {
    if (!autosave || saveState !== "dirty") return;
    const t = setTimeout(() => {
      void saveNow();
    }, 900);
    return () => clearTimeout(t);
  }, [autosave, saveState, saveNow]);

  const hasUnsaved = saveState !== "saved";

  useEffect(() => {
    hasUnsavedRef.current = hasUnsaved;
  }, [hasUnsaved]);

  function toggleAutosave(next: boolean) {
    setAutosaveOverride(next);
    try {
      window.localStorage.setItem(AUTOSAVE_STORAGE_KEY, next ? "1" : "0");
      window.dispatchEvent(new Event(AUTOSAVE_CHANGED_EVENT));
    } catch {
      /* só esta sessão fica com a preferência */
    }
    editMenuRef.current?.removeAttribute("open");
    toast.push(
      next
        ? "Guardado automático activado"
        : "Guardado automático desactivado — usas o botão Guardar"
    );
  }

  /* sair com alterações por guardar: avisar antes de perder o trabalho */
  function tryLeave() {
    if (hasUnsaved) {
      setLeaveOpen(true);
      return;
    }
    router.push(exitPath);
  }

  async function saveAndLeave() {
    const ok = await saveNow();
    if (ok) {
      setLeaveOpen(false);
      router.push(exitPath);
    } else {
      toast.push("Não foi possível guardar. Continua a editar e tenta outra vez.", "error");
    }
  }

  // botão "voltar" do navegador: uma entrada sentinela no histórico;
  // se houver alterações por guardar, reabre o aviso em vez de sair
  useEffect(() => {
    window.history.pushState({ angosocialGuard: true }, "");
    const onPop = () => {
      if (hasUnsavedRef.current) {
        setLeaveOpen(true);
        window.history.pushState({ angosocialGuard: true }, "");
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  async function changeStatus(next: PostStatus) {
    setStatus(next);
    await supabase
      .from("posts")
      .update({
        status: next,
        scheduled_at: scheduled ? new Date(scheduled).toISOString() : null,
      })
      .eq("id", post.id);
    toast.push(`Estado: ${STATUS_META[next].label}`);
  }

  async function saveSchedule(value: string) {
    setScheduled(value);
    await supabase
      .from("posts")
      .update({ scheduled_at: value ? new Date(value).toISOString() : null })
      .eq("id", post.id);
    toast.push(value ? "Data de publicação guardada" : "Agendamento removido");
  }

  const publishBusy = publishing || schedulingAuto;

  /** Renderiza as páginas actuais, guarda as imagens públicas e a
   *  legenda/hashtags na BD (a função de publicação lê daí). */
  async function preparePublishMedia(): Promise<void> {
    await saveNow();
    const urls = await uploadPostMedia({
      id: post.id,
      width: post.width,
      height: post.height,
      pages: allPages,
    });
    await savePostMedia(post.id, urls);
    setPublishError(null);
  }

  async function publishInstagramNow() {
    if (!igAccount || igTokenExpired || publishBusy || isTemplateMode) return;
    setPublishing(true);
    try {
      toast.push("A preparar e publicar no Instagram…");
      await preparePublishMedia();
      const res = await socialPublicar(post.id);
      setStatus("publicada");
      setPublishedAt(new Date().toISOString());
      if (res.media_id) setPublishedMediaId(res.media_id);
      toast.push(
        res.permalink
          ? "Publicado no Instagram ✓"
          : "Publicado no Instagram ✓"
      );
    } catch (err) {
      const msg = (err as Error).message;
      setPublishError(msg);
      toast.push(msg, "error");
    } finally {
      setPublishing(false);
    }
  }

  async function scheduleAutoPublish() {
    if (!igAccount || igTokenExpired || publishBusy || isTemplateMode) return;
    const when = scheduled ? new Date(scheduled) : null;
    if (!when || Number.isNaN(when.getTime()) || when.getTime() <= Date.now()) {
      toast.push("Escolhe primeiro uma data e hora futuras acima.", "error");
      return;
    }
    setSchedulingAuto(true);
    try {
      toast.push("A guardar as imagens para a publicação automática…");
      await preparePublishMedia();
      const { error } = await supabase
        .from("posts")
        .update({
          status: "agendada",
          scheduled_at: when.toISOString(),
          publish_error: null,
        })
        .eq("id", post.id);
      if (error) throw new Error(error.message);
      setStatus("agendada");
      toast.push(
        `Publicação automática agendada para ${formatDateTime(when.toISOString())} — a imagem guardada é a deste momento.`
      );
    } catch (err) {
      const msg = (err as Error).message;
      setPublishError(msg);
      toast.push(msg, "error");
    } finally {
      setSchedulingAuto(false);
    }
  }

  /* ——— atalhos de teclado ——— */
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (e.key.toLowerCase() === "y" || (e.key.toLowerCase() === "z" && e.shiftKey))
      ) {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "d" && selected) {
        e.preventDefault();
        beginHistory();
        const copy = { ...selected, id: `el-${Date.now()}`, x: selected.x + 12, y: selected.y + 12 };
        setDoc((d) => ({ ...d, elements: [...d.elements, copy] }));
        setSel(copy.id);
      } else if ((e.ctrlKey || e.metaKey) && e.key === "0") {
        e.preventDefault();
        userZoomedRef.current = false;
        fitZoom();
      } else if (selected && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
        beginHistory();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateEl(selected.id, { x: selected.x + dx, y: selected.y + dy });
      } else if ((e.key === "Delete" || e.key === "Backspace") && sel) {
        e.preventDefault();
        beginHistory();
        // num grupo, apagar apaga o grupo inteiro
        if (selected?.groupId) {
          const gid = selected.groupId;
          setDoc((d) => ({ ...d, elements: d.elements.filter((x) => x.groupId !== gid) }));
          toast.push("Grupo removido");
        } else {
          setDoc((d) => ({ ...d, elements: d.elements.filter((x) => x.id !== sel) }));
          toast.push("Elemento removido");
        }
        setSel(null);
      } else if (e.key === "Escape") {
        setSel(null);
        setOpenMenu(null);
        setCtxMenu(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sel, selected, undo, redo, beginHistory, setDoc, updateEl, fitZoom, toast]);

  /* ——— medir overflow do texto selecionado ——— */
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (!sel) {
        setTextOverflow(false);
        return;
      }
      const node = document.querySelector(`[data-el-id="${sel}"]`) as HTMLElement | null;
      setTextOverflow(Boolean(node && node.scrollHeight > node.clientHeight + 4));
    });
    return () => cancelAnimationFrame(id);
  }, [sel, doc]);

  /* ——— adicionar elementos ——— */
  function addElement(type: CanvasElement["type"]) {
    beginHistory();
    const id = `el-${Date.now()}`;
    const W = post.width;
    const H = post.height;
    let el: CanvasElement;
    if (type === "text") {
      el = {
        id,
        type: "text",
        x: Math.round(W * 0.15),
        y: Math.round(H * 0.42),
        w: Math.round(W * 0.7),
        h: Math.round(H * 0.16),
        text: "Texto novo",
        fontSize: Math.round(W * 0.06),
        weight: 700,
        color: "#172033",
        align: "center",
      };
    } else if (type === "rect") {
      el = { id, type: "rect", x: Math.round(W * 0.3), y: Math.round(H * 0.35), w: Math.round(W * 0.4), h: Math.round(H * 0.3), fill: "#4F46E5", radius: 16 };
    } else if (type === "ellipse") {
      el = { id, type: "ellipse", x: Math.round(W * 0.35), y: Math.round(H * 0.3), w: Math.round(W * 0.3), h: Math.round(W * 0.3), fill: "#FF6B4A" };
    } else {
      el = { id, type: "rect", x: 0, y: 0, w: W, h: H, fill: "#FFFFFF" };
    }
    setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
    setSel(id);
    setTab("props");
  }

  /** Adiciona um elemento gráfico da biblioteca, centrado e seleccionável. */
  function addGraphic(graphicId: string) {
    const g = getGraphic(graphicId);
    if (!g) return;
    beginHistory();
    const id = `el-g${++graphicSeqRef.current}`;
    const size = Math.round(Math.min(post.width, post.height) * 0.34);
    const el: CanvasElement = {
      id,
      type: "graphic",
      graphic: g.id,
      x: Math.round((post.width - size) / 2),
      y: Math.round((post.height - size) / 2),
      w: size,
      h: size,
      fill: g.defaultFill ?? "#FF6B4A",
      ...(g.gradient ? { gradient: true } : {}),
    };
    setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
    setSel(id);
    setTab("props");
    setGraphicsOpen(false);
    setGraphicsQuery("");
    setGraphicsCat("all");
    toast.push(`«${g.label}» adicionado — muda a cor em Propriedades`);
  }

  function closeGraphics() {
    setGraphicsOpen(false);
    setGraphicsQuery("");
    setGraphicsCat("all");
  }

  const visibleDecor = GRAPHICS.filter(
    (g) => g.category === "decor" && graphicMatches(g, graphicsQuery) && graphicMatchesCategory(g, graphicsCat),
  );
  const visibleSocial = GRAPHICS.filter(
    (g) => g.category === "social" && graphicMatches(g, graphicsQuery) && graphicMatchesCategory(g, graphicsCat),
  );

  function addLogo() {
    beginHistory();
    const id = `el-${Date.now()}`;
    const name = brand?.name ?? "A tua marca";
    const el: CanvasElement = {
      id,
      type: "text",
      x: Math.round(post.width * 0.06),
      y: Math.round(post.height * 0.9),
      w: Math.round(post.width * 0.5),
      h: Math.round(post.height * 0.06),
      text: name,
      fontSize: Math.round(post.width * 0.032),
      weight: 800,
      color: brand?.primary_color ?? "#4F46E5",
      align: "left",
    };
    setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
    setSel(id);
    setTab("props");
    toast.push("Logótipo da marca adicionado");
  }

  function onImagePick(file: File) {
    if (file.size > 8 * 1024 * 1024) {
      toast.push("Imagem demasiado grande (máx. 8 MB)", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      beginHistory();
      const id = `el-${Date.now()}`;
      const el: CanvasElement = {
        id,
        type: "image",
        x: Math.round(post.width * 0.15),
        y: Math.round(post.height * 0.2),
        w: Math.round(post.width * 0.7),
        h: Math.round(post.height * 0.6),
        src: String(reader.result),
        fit: "cover",
        radius: 16,
      };
      setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
      setSel(id);
      setTab("props");
    };
    reader.readAsDataURL(file);
  }

  function replaceImage(file: File) {
    if (!sel) return;
    const reader = new FileReader();
    reader.onload = () => {
      commitEl(sel, { src: String(reader.result) });
      toast.push("Imagem substituída — o layout mantém-se");
    };
    reader.readAsDataURL(file);
  }

  /** Preenchimento de uma forma (rect/elipse/linha) com imagem escolhida. */
  function fillShapeWithImage(file: File) {
    if (!sel) return;
    if (file.size > 8 * 1024 * 1024) {
      toast.push("Imagem demasiado grande (máx. 8 MB)", "error");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      commitEl(sel, { fillImage: String(reader.result) });
      toast.push("Forma preenchida com a imagem");
    };
    reader.readAsDataURL(file);
  }

  /* ——— remover fundo (fundos lisos) ——— */
  async function removeBackground() {
    const el = selected;
    if (!el || el.type !== "image" || !el.src) return;
    try {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.crossOrigin = "anonymous";
        i.onload = () => resolve(i);
        i.onerror = () => reject(new Error("img"));
        i.src = el.src!;
      });
      const max = 1400;
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const w = Math.round(img.width * scale);
      const h = Math.round(img.height * scale);
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d");
      if (!ctx) throw new Error("ctx");
      ctx.drawImage(img, 0, 0, w, h);
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;

      // cor de fundo = média dos cantos
      let r0 = 0, g0 = 0, b0 = 0, n = 0;
      for (const [x, y] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) {
        const i = (y * w + x) * 4;
        r0 += px[i]; g0 += px[i + 1]; b0 += px[i + 2]; n++;
      }
      r0 /= n; g0 /= n; b0 /= n;

      const T = 42; // tolerância principal
      const T2 = T * 1.9; // margem de suavização
      const dist = (i: number) => {
        const dr = px[i] - r0, dg = px[i + 1] - g0, db = px[i + 2] - b0;
        return Math.sqrt(dr * dr + dg * dg + db * db);
      };

      // preenchimento a partir das bordas: só remove fundo ligado à moldura
      const seen = new Uint8Array(w * h);
      const queue: number[] = [];
      for (let x = 0; x < w; x++) {
        queue.push(x, (h - 1) * w + x);
      }
      for (let y = 0; y < h; y++) {
        queue.push(y * w, y * w + w - 1);
      }
      while (queue.length) {
        const p = queue.pop()!;
        if (seen[p]) continue;
        seen[p] = 1;
        const i = p * 4;
        if (dist(i) > T) continue;
        const x = p % w;
        px[i + 3] = 0;
        if (x > 0 && !seen[p - 1]) queue.push(p - 1);
        if (x < w - 1 && !seen[p + 1]) queue.push(p + 1);
        if (p - w >= 0 && !seen[p - w]) queue.push(p - w);
        if (p + w < w * h && !seen[p + w]) queue.push(p + w);
      }
      // suavizar a orla (pixels claros junto ao recorte ficam semitransparentes)
      for (let p = 0; p < w * h; p++) {
        const i = p * 4;
        if (px[i + 3] !== 0) {
          const d = dist(i);
          if (d < T2) px[i + 3] = Math.round(255 * ((d - T) / (T2 - T)));
        }
      }

      ctx.putImageData(data, 0, 0);
      const url = c.toDataURL("image/png");
      commitEl(el.id, { src: url, crop: null });
      toast.push("Fundo removido — afina com o zoom do enquadramento");
    } catch {
      toast.push("Não foi possível remover o fundo desta imagem.", "error");
    }
  }

  /* ——— arrastar e redimensionar ——— */
  function startGesture(
    e: React.PointerEvent,
    el: CanvasElement,
    mode: "move" | "resize" | `resize-${"nw" | "ne" | "sw" | "se"}`,
  ) {
    // Shift+clique num elemento: alterna a selecção múltipla (para agrupar),
    // sem iniciar arrasto.
    if (mode === "move" && e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      setSel(el.id);
      setTab("props");
      setPanelOpen(true);
      setMultiSel((prev) =>
        prev.includes(el.id) ? prev.filter((x) => x !== el.id) : [...prev, el.id],
      );
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    setSel(el.id);
    setTab("props");
    beginHistory();
    const wrap = wrapRef.current;
    if (!wrap) return;
    const rect = wrap.getBoundingClientRect();
    const scale = rect.width / post.width;
    const sx = e.clientX;
    const sy = e.clientY;
    const orig = { x: el.x, y: el.y, w: el.w, h: el.h };

    // Conjunto que se move/redimensiona junto: o grupo do elemento, a
    // selecção múltipla efectiva, ou só o elemento.
    const memberIds: string[] = (() => {
      if (el.groupId) {
        const g = doc.elements.filter((x) => x.groupId === el.groupId).map((x) => x.id);
        if (g.length > 1) return g;
      }
      if (effIds.length > 1 && effIds.includes(el.id)) return effIds;
      return [el.id];
    })();
    const origMap = new Map(
      memberIds.map((id) => {
        const m = doc.elements.find((x) => x.id === id) ?? el;
        return [id, { x: m.x, y: m.y, w: m.w, h: m.h }] as const;
      }),
    );
    const bb = {
      x: Math.min(...memberIds.map((id) => origMap.get(id)!.x)),
      y: Math.min(...memberIds.map((id) => origMap.get(id)!.y)),
      w:
        Math.max(...memberIds.map((id) => origMap.get(id)!.x + origMap.get(id)!.w)) -
        Math.min(...memberIds.map((id) => origMap.get(id)!.x)),
      h:
        Math.max(...memberIds.map((id) => origMap.get(id)!.y + origMap.get(id)!.h)) -
        Math.min(...memberIds.map((id) => origMap.get(id)!.y)),
    };

    // Resize pelos 4 cantos sobre uma caixa (elemento ou caixa do grupo):
    // o canto oposto fica fixo; Shift mantém a proporção; mínimos 24×16.
    const cornerBox = (
      o: { x: number; y: number; w: number; h: number },
      dx: number,
      dy: number,
      corner: string,
      keepRatio: boolean,
    ) => {
      let x = o.x;
      let y = o.y;
      let w = o.w;
      let h = o.h;
      if (corner === "se") { w = o.w + dx; h = o.h + dy; }
      if (corner === "sw") { w = o.w - dx; x = o.x + dx; h = o.h + dy; }
      if (corner === "ne") { w = o.w + dx; h = o.h - dy; y = o.y + dy; }
      if (corner === "nw") { w = o.w - dx; x = o.x + dx; h = o.h - dy; y = o.y + dy; }
      if (keepRatio && o.h > 0) {
        const ratio = o.w / o.h;
        if (Math.abs(w - o.w) >= Math.abs(h - o.h)) {
          const nh = Math.round(w / ratio);
          if (corner.startsWith("n")) y += h - nh;
          h = nh;
        } else {
          const nw2 = Math.round(h * ratio);
          if (corner.endsWith("w")) x += w - nw2;
          w = nw2;
        }
      }
      const minW = 24;
      const minH = 16;
      if (w < minW) {
        if (corner.endsWith("w")) x -= minW - w;
        w = minW;
      }
      if (h < minH) {
        if (corner.startsWith("n")) y -= minH - h;
        h = minH;
      }
      return { x, y, w, h };
    };

    let gestureMoved = false;
    const onMove = (ev: PointerEvent) => {
      // menu aberto por pressionar durante este gesto: não mover mais
      if (suppressGestureRef.current) return;
      if (Math.abs(ev.clientX - sx) > 8 || Math.abs(ev.clientY - sy) > 8) gestureMoved = true;
      const dx = Math.round((ev.clientX - sx) / scale);
      const dy = Math.round((ev.clientY - sy) / scale);
      if (mode === "move") {
        const others = doc.elements.filter((item) => item.id !== el.id);
        const xTargets = [0, post.width / 2, post.width, ...others.flatMap((item) => [item.x, item.x + item.w / 2, item.x + item.w])];
        const yTargets = [0, post.height / 2, post.height, ...others.flatMap((item) => [item.y, item.y + item.h / 2, item.y + item.h])];
        const snap = (pos: number, size: number, targets: number[]) => {
          let best = { pos, guide: null as number | null, distance: 10 };
          for (const anchor of [pos, pos + size / 2, pos + size]) {
            for (const target of targets) {
              const distance = Math.abs(anchor - target);
              if (distance < best.distance) best = { pos: pos + target - anchor, guide: target, distance };
            }
          }
          return best;
        };
        const x = snap(orig.x + dx, orig.w, xTargets);
        const y = snap(orig.y + dy, orig.h, yTargets);
        setSnapGuide({ x: x.guide, y: y.guide });
        if (memberIds.length > 1) {
          // grupo/selecção: todos se deslocam com o mesmo delta
          const ddx = x.pos - orig.x;
          const ddy = y.pos - orig.y;
          setDoc((d) => ({
            ...d,
            elements: d.elements.map((m) => {
              const o = origMap.get(m.id);
              return o ? { ...m, x: o.x + ddx, y: o.y + ddy } : m;
            }),
          }));
        } else {
          updateEl(el.id, { x: x.pos, y: y.pos });
        }
      } else {
        setSnapGuide({ x: null, y: null });
        // Resize pelos 4 cantos: o canto oposto fica fixo.
        // "resize" (legado) = canto inferior direito.
        const corner = mode === "resize" ? "se" : mode.slice("resize-".length);
        if (memberIds.length > 1) {
          // Grupo/selecção: redimensionar a caixa envolvente e escalar
          // cada membro proporcionalmente dentro dela.
          const nb = cornerBox(bb, dx, dy, corner, ev.shiftKey);
          const scx = bb.w > 0 ? nb.w / bb.w : 1;
          const scy = bb.h > 0 ? nb.h / bb.h : 1;
          setDoc((d) => ({
            ...d,
            elements: d.elements.map((m) => {
              const o = origMap.get(m.id);
              if (!o) return m;
              return {
                ...m,
                x: Math.round(nb.x + (o.x - bb.x) * scx),
                y: Math.round(nb.y + (o.y - bb.y) * scy),
                w: Math.max(8, Math.round(o.w * scx)),
                h: Math.max(8, Math.round(o.h * scy)),
              };
            }),
          }));
        } else {
          const nb = cornerBox(orig, dx, dy, corner, ev.shiftKey);
          updateEl(el.id, { x: Math.round(nb.x), y: Math.round(nb.y), w: Math.round(nb.w), h: Math.round(nb.h) });
        }
      }
    };
    const onUp = () => {
      const wasSuppressed = suppressGestureRef.current;
      suppressGestureRef.current = false;
      // toque simples (sem arrastar) no telemóvel: abre as Propriedades
      // logo — sem isso o painel inferior fica recolhido e a selecção
      // parece não ter opções. No desktop o painel está sempre visível.
      if (!wasSuppressed && !gestureMoved && mode === "move" && e.pointerType === "touch") {
        setPanelOpen(true);
      }
      setSnapGuide({ x: null, y: null });
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove, { passive: false });
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  }

  /* ——— menu de atalho do elemento (pressionar e segurar / botão direito) ——— */

  function ctxTouch() {
    if (!ctxHistRef.current) {
      beginHistory();
      ctxHistRef.current = true;
    }
  }

  function openCtxMenu(clientX: number, clientY: number, el: CanvasElement) {
    ctxHistRef.current = false;
    setSel(el.id);
    setTab("props");
    // telemóvel: folha inferior com rolagem própria — as opções nunca
    // ficam cortadas fora do ecrã; ecrãs maiores: menu junto ao toque,
    // com altura reservada para o conteúdo completo
    if (window.innerWidth < 640) {
      setCtxMenu({ elId: el.id, x: 8, y: 8, sheet: true });
      return;
    }
    setCtxMenu({
      elId: el.id,
      x: Math.max(8, Math.min(clientX, window.innerWidth - 268)),
      y: Math.max(8, Math.min(clientY, window.innerHeight - 500)),
    });
  }

  function cancelLongPress() {
    if (longPressRef.current) {
      clearTimeout(longPressRef.current.timer);
      longPressRef.current = null;
    }
  }

  /** Pressionar e segurar (~0,5s quase sem mover) abre as opções rápidas
   * do elemento — gesto principal no telemóvel, também funciona com rato. */
  function startLongPress(e: React.PointerEvent, el: CanvasElement) {
    cancelLongPress();
    const x = e.clientX;
    const y = e.clientY;
    const timer = setTimeout(() => {
      longPressRef.current = null;
      suppressGestureRef.current = true;
      try {
        navigator.vibrate?.(25);
      } catch {
        /* sem vibração neste dispositivo */
      }
      openCtxMenu(x, y, el);
    }, 480);
    longPressRef.current = { timer, x, y };
    const onMove = (ev: PointerEvent) => {
      if (Math.abs(ev.clientX - x) > 10 || Math.abs(ev.clientY - y) > 10) cancelLongPress();
    };
    const onUp = () => {
      cancelLongPress();
      window.removeEventListener("pointermove", onMove);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp, { once: true });
    window.addEventListener("pointercancel", onUp, { once: true });
  }

  function ctxDelete() {
    if (!ctxEl) return;
    beginHistory();
    // num grupo, apagar apaga o grupo inteiro
    if (ctxEl.groupId) {
      const gid = ctxEl.groupId;
      setDoc((d) => ({ ...d, elements: d.elements.filter((x) => x.groupId !== gid) }));
      toast.push("Grupo removido");
    } else {
      setDoc((d) => ({ ...d, elements: d.elements.filter((x) => x.id !== ctxEl.id) }));
      toast.push("Elemento removido");
    }
    setSel(null);
    setCtxMenu(null);
  }

  function ctxDuplicate() {
    if (!ctxEl) return;
    beginHistory();
    if (ctxEl.groupId) {
      // duplicar o grupo inteiro, com um novo groupId partilhado
      const gid = `grp-${++groupSeqRef.current}`;
      const copies: CanvasElement[] = doc.elements
        .filter((x) => x.groupId === ctxEl.groupId)
        .map((m) => ({
          ...m,
          id: `el-${m.id}-c${++ctxSeqRef.current}`,
          groupId: gid,
          x: m.x + 16,
          y: m.y + 16,
        }));
      setDoc((d) => ({ ...d, elements: [...d.elements, ...copies] }));
      setSel(copies[0]?.id ?? null);
      setMultiSel([]);
      setCtxMenu(null);
      return;
    }
    const copy: CanvasElement = {
      ...ctxEl,
      id: `el-copy-${ctxEl.id}-${++ctxSeqRef.current}`,
      x: ctxEl.x + 16,
      y: ctxEl.y + 16,
    };
    setDoc((d) => ({ ...d, elements: [...d.elements, copy] }));
    setSel(copy.id);
    setCtxMenu(null);
  }

  function ctxReorder(dir: 1 | -1) {
    if (!ctxEl) return;
    const idx = doc.elements.findIndex((x) => x.id === ctxEl.id);
    const j = idx + dir;
    if (idx < 0 || j < 0 || j >= doc.elements.length) return;
    ctxTouch();
    setDoc((d) => {
      const els = [...d.elements];
      const i = els.findIndex((x) => x.id === ctxEl.id);
      if (i < 0 || i + dir < 0 || i + dir >= els.length) return d;
      [els[i], els[i + dir]] = [els[i + dir], els[i]];
      return { ...d, elements: els };
    });
  }

  function ctxApplyColor(c: string) {
    if (!ctxEl || ctxEl.type === "image") return;
    ctxTouch();
    if (ctxEl.type === "text") updateEl(ctxEl.id, { color: c });
    else updateEl(ctxEl.id, { fill: c, ...(ctxEl.type === "graphic" ? { gradient: false } : {}), ...(ctxEl.fillImage ? { fillImage: undefined } : {}) });
  }

  /* ——— agrupar / desagrupar elementos ——— */

  function groupSelection() {
    if (effIds.length < 2) return;
    beginHistory();
    const gid = `grp-${++groupSeqRef.current}`;
    setDoc((d) => ({
      ...d,
      elements: d.elements.map((m) => (effIds.includes(m.id) ? { ...m, groupId: gid } : m)),
    }));
    setMultiSel([]);
    toast.push("Elementos agrupados — movem e redimensionam juntos");
  }

  function ungroupSelection() {
    const gid = selected?.groupId;
    if (!gid) return;
    beginHistory();
    setDoc((d) => ({
      ...d,
      elements: d.elements.map((m) => (m.groupId === gid ? { ...m, groupId: undefined } : m)),
    }));
    toast.push("Grupo dissolvido");
  }

  /* ——— exportar ——— */
  async function exportAs(type: "png" | "jpg") {
    setExportOpen(false);
    try {
      toast.push("A exportar…");
      const blob = await renderToBlob(doc, post.width, post.height, type);
      downloadBlob(blob, `${slug(title)}.${type}`);
      toast.push(`Publicação exportada em ${type.toUpperCase()}`);
    } catch {
      toast.push("Falha na exportação", "error");
    }
  }

  /** Projecto completo em JSON — reabre com todos os elementos editáveis. */
  function exportProject() {
    setExportOpen(false);
    const project = {
      app: "AngoSocial",
      version: 1,
      title,
      format: post.format,
      width: post.width,
      height: post.height,
      pages: allPages.map((p) => ({ version: 1, ...p })),
      caption,
      hashtags,
      altText: alt,
      firstComment,
      link,
      status,
      scheduledAt: scheduled || null,
      exportedAt: new Date().toISOString(),
    };
    downloadBlob(
      new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }),
      `${slug(title)}.json`
    );
    toast.push("Projeto exportado em JSON — todos os elementos continuam editáveis");
  }

  /* ——— ferramentas de conteúdo ——— */
  function autoFixAll() {
    beginHistory();
    let fixed = 0;
    setAllPages((prev) =>
      prev.map((page) => {
        const res = autoFixDoc(page, post.width, post.height);
        fixed += res.fixed;
        return res.doc;
      })
    );
    toast.push(
      fixed > 0
        ? `${fixed} ajuste${fixed === 1 ? "" : "s"} aplicado${fixed === 1 ? "" : "s"} no canvas`
        : "Nada a corrigir no canvas — trata dos avisos de legenda"
    );
  }

  async function createResized(
    targets: { key: string; w: number; h: number; label: string }[]
  ) {
    if (!targets.length) return;
    setResizeBusy(true);
    const created: string[] = [];
    for (const t of targets) {
      const pagesOut = allPages.map((pg) =>
        adaptDoc(pg, { w: post.width, h: post.height }, { w: t.w, h: t.h })
      );
      const { data, error } = await supabase
        .from("posts")
        .insert({
          title: `${title} · ${t.w}×${t.h}`,
          format: t.key.startsWith("custom") ? "custom" : t.key,
          width: t.w,
          height: t.h,
          canvas: { ...pagesOut[0], version: 1 },
          pages: pagesOut.map((pg) => ({ ...pg, version: 1 })),
          caption,
          hashtags,
          alt_text: alt,
          status: "rascunho",
        })
        .select("id")
        .single();
      if (!error && data) created.push(String(data.id));
    }
    setResizeBusy(false);
    if (!created.length) {
      toast.push("Não foi possível criar as versões.", "error");
      return;
    }
    setResizeOpen(false);
    toast.push(`${created.length} versão${created.length === 1 ? "" : "ões"} criada${created.length === 1 ? "" : "s"} em «Meus conteúdos»`);
    if (created.length === 1) {
      router.push(`/editor/${created[0]}`);
    } else {
      router.push("/conteudos");
    }
  }

  /* ——— atalho ?ferramenta= vindo da página de ferramentas ——— */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const q = new URLSearchParams(window.location.search).get("ferramenta");
    if (!q) return;
    const open: Record<string, (v: boolean) => void> = {
      analisador: setAnalyseOpen,
      legendas: setCaptionToolOpen,
      carrossel: setCarouselToolOpen,
      infografico: setInfoToolOpen,
      redimensionar: setResizeOpen,
      paletas: setPaletteOpen,
      ia: setAiOpen,
      imagem: setImageToolOpen,
    };
    open[q]?.(true);
  }, []);

  /* ——— ferramentas de conteúdo ——— */
  const paletteColors = useMemo(
    () => generatePalette(paletteBase, paletteMode),
    [paletteBase, paletteMode]
  );

  function applyPaletteBg(color: string) {
    beginHistory();
    setDoc({ ...doc, bg: color });
    toast.push(`Fundo ${color} aplicado`);
  }

  function addPaletteSamples(colors: string[]) {
    beginHistory();
    const size = Math.round(Math.min(post.width, post.height) * 0.15);
    const gap = Math.round(size * 0.14);
    const totalW = size * colors.length + gap * (colors.length - 1);
    const startX = Math.round((post.width - totalW) / 2);
    const y = Math.round(post.height - size - post.height * 0.07);
    const els: CanvasElement[] = colors.map((c, i) => ({
      id: `el-${Date.now()}-${i}`,
      type: "rect",
      x: startX + i * (size + gap),
      y,
      w: size,
      h: size,
      fill: c,
      radius: Math.round(size * 0.14),
    }));
    setDoc((d) => ({ ...d, elements: [...d.elements, ...els] }));
    setPaletteOpen(false);
    toast.push("Amostras de cor adicionadas ao canvas");
  }

  async function savePaletteToBrand(colors: string[]) {
    if (!brand) return;
    const patch = { primary_color: colors[0], secondary_color: colors[2], accent_color: colors[4] };
    const { error } = await supabase.from("brands").update(patch).eq("id", brand.id);
    if (error) {
      toast.push("Não foi possível guardar a paleta na marca.", "error");
      return;
    }
    setBrand({ ...brand, ...patch });
    toast.push(`Paleta guardada na marca «${brand.name}»`);
  }

  /** Exporta todas as páginas do carrossel, numeradas pela ordem. */
  async function exportAll(type: "png" | "jpg") {
    setExportOpen(false);
    try {
      toast.push(`A exportar ${allPages.length} páginas…`);
      for (let i = 0; i < allPages.length; i++) {
        const blob = await renderToBlob(allPages[i], post.width, post.height, type);
        downloadBlob(blob, `${slug(title)}-${String(i + 1).padStart(2, "0")}.${type}`);
        await new Promise((r) => setTimeout(r, 320));
      }
      toast.push(`Carrossel exportado: ${allPages.length} páginas em ${type.toUpperCase()}`);
    } catch {
      toast.push("Falha na exportação do carrossel", "error");
    }
  }

  async function copyText(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.push(`${what} copiado`);
    } catch {
      toast.push("Não foi possível copiar", "error");
    }
    setExportOpen(false);
  }

  /* ——— aplicar identidade ——— */
  function applyBrand() {
    if (!brand) return;
    beginHistory();
    const map: Record<string, string> = {
      "#4F46E5": brand.primary_color,
      "#FF6B4A": brand.secondary_color,
      "#172033": brand.accent_color,
    };
    setDoc((d) => ({
      ...d,
      elements: d.elements.map((e) => ({
        ...e,
        fill: e.fill ? (map[e.fill] ?? e.fill) : e.fill,
        color: e.color ? (map[e.color] ?? e.color) : e.color,
      })),
    }));
    toast.push(`Identidade «${brand.name}» aplicada`);
  }

  const baseW = post.height > post.width ? 360 : 560;
  const outOfBounds = selected
    ? selected.x < 0 ||
      selected.y < 0 ||
      selected.x + selected.w > post.width ||
      selected.y + selected.h > post.height
    : false;

  const tools: { key: string; label: string; icon: React.ReactNode; action?: () => void }[] = [
    { key: "select", label: "Selecionar", icon: <CursorIcon />, action: () => setSel(null) },
    { key: "text", label: "Texto", icon: <IconType width={18} height={18} />, action: () => addElement("text") },
    { key: "image", label: "Imagem", icon: <IconImage width={18} height={18} /> },
    { key: "imagem-tools", label: "Ferramentas de imagem", icon: <IconWand width={18} height={18} />, action: () => setImageToolOpen(true) },
    { key: "shapes", label: "Formas", icon: <IconSquare width={18} height={18} /> },
    { key: "graphics", label: "Elementos gráficos", icon: <GraphicsIcon />, action: () => setGraphicsOpen(true) },
    { key: "logo", label: "Logótipo", icon: <IconStar width={18} height={18} />, action: addLogo },
    { key: "qr", label: "Código QR", icon: <QrIcon />, action: () => setQrOpen(true) },
    { key: "palette", label: "Paletas de cor", icon: <IconPalette width={18} height={18} />, action: () => setPaletteOpen(true) },
    { key: "ai", label: "AngoSocial AI", icon: <IconSparkle width={18} height={18} />, action: () => setAiOpen(true) },
    { key: "analyse", label: "Analisador de conteúdo", icon: <AnalyseIcon />, action: () => setAnalyseOpen(true) },
    { key: "caption", label: "Gerador de legendas", icon: <IconMessage width={18} height={18} />, action: () => setCaptionToolOpen(true) },
    { key: "carousel", label: "Criador de carrosséis", icon: <IconLayers width={18} height={18} />, action: () => setCarouselToolOpen(true) },
    { key: "infographic", label: "Criador de infográficos", icon: <IconList width={18} height={18} />, action: () => setInfoToolOpen(true) },
    { key: "resize", label: "Redimensionamento inteligente", icon: <IconGrid width={18} height={18} />, action: () => setResizeOpen(true) },
    { key: "bg", label: "Fundo", icon: <IconDroplet width={18} height={18} />, action: () => { setSel(null); setTab("props"); setPanelOpen(true); } },
  ];

  // toolbar compacta: só o essencial fica visível; o resto vive no
  // menu "Mais" (com etiquetas, para não depender de tooltip)
  const PRIMARY_TOOL_KEYS = ["select", "text", "image", "shapes", "graphics", "logo", "bg"];
  const primaryTools = tools.filter((t) => PRIMARY_TOOL_KEYS.includes(t.key));
  const secondaryTools = tools.filter(
    (t) => !PRIMARY_TOOL_KEYS.includes(t.key) && !(isTemplateMode && t.key === "caption")
  );

  async function createQr() {
    const text = qrText.trim();
    if (!text) return;
    try {
      const dataUrl = await QRCode.toDataURL(text, {
        margin: 1,
        width: 512,
        errorCorrectionLevel: "M",
        color: { dark: "#172033", light: "#FFFFFF" },
      });
      beginHistory();
      const id = `el-${Date.now()}`;
      const size = Math.round(Math.min(post.width, post.height) * 0.32);
      const el: CanvasElement = {
        id,
        type: "image",
        x: Math.round((post.width - size) / 2),
        y: Math.round((post.height - size) / 2),
        w: size,
        h: size,
        src: dataUrl,
        fit: "contain",
        radius: 0,
      };
      setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
      setSel(id);
      setTab("props");
      setQrOpen(false);
      setQrText("");
      toast.push("Código QR adicionado ao canvas");
    } catch {
      toast.push("Não foi possível gerar o código QR.", "error");
    }
  }

  return (
    <div className="-mx-4 lg:-mx-8 -my-6 lg:-my-8 flex flex-col h-[100dvh] overflow-x-clip">
      {/* barra superior */}
      <header className="shrink-0 border-b border-border bg-surface px-3 lg:px-4 h-14 flex items-center gap-2 lg:gap-3">
        <button
          onClick={tryLeave}
          className="w-9 h-9 shrink-0 grid place-items-center rounded-lg hover:bg-surface-2 text-ink-2"
          aria-label={isTemplateMode ? "Voltar ao painel do site" : "Voltar aos conteúdos"}
        >
          <IconX width={16} height={16} />
        </button>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label={isTemplateMode ? "Nome do template" : "Nome da publicação"}
          className="font-bold text-sm bg-transparent outline-none border-b border-transparent focus:border-primary min-w-0 flex-1 max-w-[240px] py-1"
        />
        {isTemplateMode && (
          <span className="hidden sm:inline-flex shrink-0 items-center rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
            Template do catálogo
          </span>
        )}
        <span
          className={cn(
            "text-xs font-semibold hidden md:inline",
            saveState === "saved" ? "text-ok" : saveState === "error" ? "text-bad" : "text-ink-2"
          )}
          role={saveState === "error" ? "alert" : "status"}
          title={saveState === "error" ? "Não foi possível guardar. Verifica a ligação e altera novamente para tentar de novo." : undefined}
        >
          {saveState === "saved"
            ? "Guardado ✓"
            : saveState === "saving"
              ? "A guardar…"
              : saveState === "error"
                ? "Erro ao guardar"
                : "Alterações por guardar"}
        </span>

        {/* guardar manual: aparece quando o automático está desligado
            (ou depois de um erro, para tentar de novo) */}
        {hasUnsaved && (!autosave || saveState === "error") && (
          <Button
            size="sm"
            onClick={() => void saveNow()}
            disabled={saveState === "saving"}
            className="shrink-0"
          >
            {saveState === "saving" ? "A guardar…" : saveState === "error" ? "Tentar guardar" : "Guardar"}
          </Button>
        )}

        <div className="flex-1" />

        <details ref={editMenuRef} className="relative shrink-0">
          <summary className="list-none cursor-pointer h-9 px-3 rounded-lg border border-border hover:bg-surface-2 text-xs font-bold flex items-center gap-2 whitespace-nowrap select-none">
            Editar <IconChevronDown width={13} height={13} />
          </summary>
          <div className="absolute right-0 mt-2 w-56 card p-2 shadow-[var(--shadow-card)] z-50">
            <div className="px-2 pb-1 text-[10px] uppercase tracking-wide text-ink-2 font-bold">Histórico</div>
            <button onClick={undo} disabled={!past.length} className="w-full text-left px-2 py-2 rounded-lg text-sm hover:bg-surface-2 disabled:opacity-40 flex items-center gap-2" title="Ctrl+Z">
              <IconUndo width={15} height={15} /> Desfazer
            </button>
            <button onClick={redo} disabled={!future.length} className="w-full text-left px-2 py-2 rounded-lg text-sm hover:bg-surface-2 disabled:opacity-40 flex items-center gap-2" title="Ctrl+Shift+Z">
              <IconRedo width={15} height={15} /> Refazer
            </button>
            <div className="border-t border-border my-1" />
            <button onClick={() => setGuides((g) => !g)} className="w-full text-left px-2 py-2 rounded-lg text-sm hover:bg-surface-2 flex items-center gap-2" aria-pressed={guides}>
              <IconEye width={15} height={15} /> Guias {guides ? "activadas" : "desactivadas"}
            </button>
            <div className="border-t border-border my-1" />
            <div className="px-2 pb-1 text-[10px] uppercase tracking-wide text-ink-2 font-bold">Guardar</div>
            <button
              onClick={() => toggleAutosave(!autosave)}
              role="switch"
              aria-checked={autosave}
              className="w-full text-left px-2 py-2 rounded-lg text-sm hover:bg-surface-2 flex items-center gap-2"
            >
              <span className={`relative h-5 w-9 shrink-0 rounded-full transition-colors ${autosave ? "bg-primary" : "bg-border"}`} aria-hidden="true">
                <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${autosave ? "left-[18px]" : "left-0.5"}`} />
              </span>
              Guardado automático {autosave ? "activado" : "desactivado"}
            </button>
            <p className="px-2 pb-1 text-[11px] leading-snug text-ink-2">
              {autosave
                ? "As alterações são guardadas sozinhas enquanto editas."
                : "Só guarda quando tocares em Guardar. Se tentares sair com alterações por guardar, avisamos-te antes."}
            </p>
          </div>
        </details>

        {/* embrulhados em <span> responsivo: o cn() da app não faz
            merge de classes, logo `hidden` no próprio Stamp/Button
            perdia contra o `inline-flex` interno e ambos apareciam
            no telemóvel, estourando o cabeçalho. O span não tem
            display base concorrente, por isso esconde mesmo. */}
        {!isTemplateMode && (
          <span className="hidden shrink-0 lg:inline-flex">
            <Stamp status={status} key={status} className="stamp-settle" />
          </span>
        )}

        <span className="hidden shrink-0 md:inline-flex">
          <Button size="sm" variant="secondary" onClick={() => { setPreviewIdx(pageIndex); setPreviewOpen(true); }}>
            Pré-visualizar
          </Button>
        </span>

        <div className="relative shrink-0">
          <Button size="sm" onClick={() => setExportOpen((v) => !v)}>
            <IconDownload width={15} height={15} /> <span className="hidden sm:inline">Exportar</span>
            <IconChevronDown width={13} height={13} />
          </Button>
          {exportOpen && (
            <div className="absolute right-0 mt-2 w-56 card p-1.5 shadow-[var(--shadow-card)] z-50">
              <button
                onClick={() => exportAs("png")}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2"
              >
                Exportar PNG{allPages.length > 1 ? " (página actual)" : " (tamanho cheio)"}
              </button>
              <button
                onClick={() => exportAs("jpg")}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2"
              >
                Exportar JPG
              </button>
              {allPages.length > 1 && (
                <>
                  <div className="border-t border-border my-1" />
                  <button
                    onClick={() => exportAll("png")}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm font-bold text-primary hover:bg-primary-soft flex items-center gap-2"
                  >
                    <IconDownload width={14} height={14} /> Exportar carrossel · {allPages.length} páginas
                  </button>
                </>
              )}
              <div className="border-t border-border my-1" />
              <button
                onClick={exportProject}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2 flex items-center gap-2"
              >
                <IconLayers width={14} height={14} /> Projeto editável (.json)
              </button>
              <button
                onClick={() => copyText(caption, "Legenda")}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2 flex items-center gap-2"
              >
                <IconCopy width={14} height={14} /> Copiar legenda
              </button>
              <button
                onClick={() => copyText(hashtags, "Hashtags")}
                className="w-full text-left px-3 py-2 rounded-lg text-sm font-semibold hover:bg-surface-2 flex items-center gap-2"
              >
                <IconCopy width={14} height={14} /> Copiar hashtags
              </button>
              <p className="px-3 py-2 text-[11px] leading-snug text-ink-2">
                O projecto vive em JSON: cada texto, forma e imagem continua editável quando voltares.
              </p>
            </div>
          )}
        </div>
      </header>

      {/* corpo — em <lg: ferramentas (auto) / canvas (única região com scroll) / gaveta (auto) */}
      <div className="flex-1 min-h-0 grid grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-cols-[3.5rem_1fr_18.5rem] lg:grid-rows-none">
        {/* ferramentas — compacta: primárias visíveis + menu "Mais".
            Os popovers são fixed (posicionados pela toggleMenu) porque
            esta fila tem scroll horizontal em <lg e os cortaria. */}
        <div className="lg:border-r border-border bg-surface flex lg:flex-col gap-1 p-1.5 overflow-x-auto lg:overflow-visible border-b lg:border-b-0">
          {primaryTools.map((t) => (
            <button
              key={t.key}
              onClick={
                t.key === "image"
                  ? () => fileRef.current?.click()
                  : t.key === "shapes"
                    ? (e) => toggleMenu("shapes", e)
                    : t.action
              }
              title={t.label}
              aria-label={t.label}
              aria-expanded={t.key === "shapes" ? openMenu === "shapes" : undefined}
              aria-haspopup={t.key === "shapes" ? "true" : undefined}
              className={`w-10 h-10 shrink-0 rounded-[10px] grid place-items-center transition-colors ${
                t.key === "shapes" && openMenu === "shapes"
                  ? "bg-primary-soft text-primary"
                  : "text-ink-2 hover:bg-surface-2 hover:text-ink"
              }`}
            >
              {t.icon}
            </button>
          ))}
          <button
            onClick={(e) => toggleMenu("more", e)}
            title="Mais ferramentas"
            aria-label="Mais ferramentas"
            aria-expanded={openMenu === "more"}
            aria-haspopup="menu"
            className={`w-10 h-10 shrink-0 rounded-[10px] grid place-items-center transition-colors ${
              openMenu === "more"
                ? "bg-primary-soft text-primary"
                : "text-ink-2 hover:bg-surface-2 hover:text-ink"
            }`}
          >
            <IconDots width={18} height={18} />
          </button>

          {openMenu === "shapes" && (
            <div
              className="fixed z-50 flex w-64 max-w-[calc(100vw-1.5rem)] gap-1 rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-lift)]"
              style={{ top: menuPos.top, left: menuPos.left }}
              role="group"
              aria-label="Adicionar forma"
            >
              <button type="button" onClick={() => { addElement("rect"); setOpenMenu(null); }} className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2" aria-label="Adicionar retângulo">
                <IconSquare width={16} height={16} /> Rectângulo
              </button>
              <button type="button" onClick={() => { addElement("ellipse"); setOpenMenu(null); }} className="flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold text-ink hover:bg-surface-2" aria-label="Adicionar elipse">
                <IconCircle width={16} height={16} /> Elipse
              </button>
            </div>
          )}

          {openMenu === "more" && (
            <div
              className="fixed z-50 w-64 max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-surface p-1.5 shadow-[var(--shadow-lift)]"
              style={{ top: menuPos.top, left: menuPos.left }}
              role="menu"
              aria-label="Mais ferramentas"
            >
              {secondaryTools.map((t) => (
                <button
                  key={t.key}
                  role="menuitem"
                  onClick={() => {
                    setOpenMenu(null);
                    t.action?.();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm font-semibold text-ink hover:bg-surface-2"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface-2 text-ink-2">{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => e.target.files?.[0] && onImagePick(e.target.files[0])}
          />
          <input
            ref={replaceRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => e.target.files?.[0] && replaceImage(e.target.files[0])}
          />
          <input
            ref={fillImageRef}
            type="file"
            accept="image/*"
            hidden
            aria-label="Imagem para preencher a forma"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) fillShapeWithImage(f);
            }}
          />
        </div>

        {/* canvas + páginas do carrossel */}
        <div className="relative min-h-0 flex flex-col">
          <div className="shrink-0 flex items-center gap-2 border-b border-border bg-surface px-3 py-2 overflow-x-auto">
            <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-ink-2">
              {allPages.length > 1 ? `Carrossel · ${allPages.length}` : "Páginas"}
            </span>
            <div className="flex items-center gap-2">
              {allPages.map((p, i) => (
                <div key={i} className="relative shrink-0 pt-1.5">
                  <button
                    onClick={() => gotoPage(i)}
                    aria-label={`Página ${i + 1}`}
                    aria-current={i === pageIndex}
                    className={cn(
                      "block w-11 overflow-hidden rounded-[5px] transition-all",
                      i === pageIndex
                        ? "ring-2 ring-primary"
                        : "ring-1 ring-border opacity-75 hover:opacity-100"
                    )}
                  >
                    <CanvasRenderer doc={p} width={post.width} height={post.height} />
                  </button>
                  <span className="pointer-events-none absolute left-0 top-0 rounded-br bg-surface px-1 tnum text-[9px] font-bold text-ink-2 ring-1 ring-border">
                    {i + 1}
                  </span>
                  {i === pageIndex && (
                    <div className="absolute -top-0.5 right-0 flex gap-0.5">
                      {allPages.length > 1 && (
                        <>
                          <button
                            onClick={() => movePage(i, -1)}
                            disabled={i === 0}
                            aria-label="Mover página para trás"
                            className="grid h-4 w-4 place-items-center rounded bg-surface text-[9px] font-bold text-ink-2 ring-1 ring-border hover:text-ink disabled:opacity-30"
                          >
                            ‹
                          </button>
                          <button
                            onClick={() => movePage(i, 1)}
                            disabled={i === allPages.length - 1}
                            aria-label="Mover página para a frente"
                            className="grid h-4 w-4 place-items-center rounded bg-surface text-[9px] font-bold text-ink-2 ring-1 ring-border hover:text-ink disabled:opacity-30"
                          >
                            ›
                          </button>
                          <button
                            onClick={() => deletePage(i)}
                            aria-label={`Remover página ${i + 1}`}
                            className="grid h-4 w-4 place-items-center rounded bg-surface text-[9px] font-bold text-ink-2 ring-1 ring-border hover:text-ink"
                          >
                            ×
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="ml-1 flex shrink-0 items-center gap-1">
              <button
                onClick={() => addPage("duplicate")}
                title="Duplicar a página actual"
                className="h-7 rounded-[7px] border border-border px-2 text-[11px] font-bold text-ink-2 transition hover:border-ink-2 hover:text-ink"
              >
                + Duplicar
              </button>
              <button
                onClick={() => addPage("blank")}
                title="Nova página em branco"
                className="h-7 rounded-[7px] border border-border px-2 text-[11px] font-bold text-ink-2 transition hover:border-ink-2 hover:text-ink"
              >
                + Branca
              </button>
            </div>
            <span className="ml-auto shrink-0 tnum text-[11px] font-bold text-ink-2">
              {pageIndex + 1}/{allPages.length}
            </span>
          </div>

          <div
            ref={scrollRef}
            className="min-h-0 flex-1 overflow-auto overscroll-contain bg-surface-2/60 p-3 sm:p-4 lg:p-8 flex"
            onPointerDown={() => {
              setSel(null);
              setOpenMenu(null);
              setCtxMenu(null);
            }}
            onDoubleClick={onCanvasDoubleTap}
            onScroll={() => setCtxMenu(null)}
          >
          <div
            ref={wrapRef}
            className="editor-canvas relative m-auto shadow-[var(--shadow-card)] ring-1 ring-border"
            style={{ width: Math.round(baseW * zoom), flexShrink: 0, "--editor-canvas-width": `${Math.round(baseW * zoom)}px` } as React.CSSProperties}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <CanvasRenderer doc={doc} width={post.width} height={post.height} priority />

            {guides && (
              <div
                className="absolute pointer-events-none border-2 border-dashed"
                style={{
                  inset: `${(Math.min(post.width, post.height) * 0.05).toFixed(1)}px`,
                  borderColor: "color-mix(in srgb, var(--primary) 55%, transparent)",
                }}
              />
            )}

            {snapGuide.x !== null && (
              <div className="absolute inset-y-0 pointer-events-none z-40 border-l border-primary" style={{ left: `${(snapGuide.x / post.width) * 100}%` }} />
            )}
            {snapGuide.y !== null && (
              <div className="absolute inset-x-0 pointer-events-none z-40 border-t border-primary" style={{ top: `${(snapGuide.y / post.height) * 100}%` }} />
            )}

            {doc.elements.map((el) => {
              const isSel = el.id === sel;
              const isEff = effIds.includes(el.id);
              const showOwnHandles = isSel && effIds.length === 1;
              const left = `${(el.x / post.width) * 100}%`;
              const top = `${(el.y / post.height) * 100}%`;
              const w = `${(el.w / post.width) * 100}%`;
              const h = `${(el.h / post.height) * 100}%`;
              return (
                <div
                  key={el.id}
                  data-el-id={el.id}
                  title="Arrasta para mover · pressiona e segura para opções rápidas"
                  onPointerDown={(e) => {
                    startGesture(e, el, "move");
                    startLongPress(e, el);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openCtxMenu(e.clientX, e.clientY, el);
                  }}
                  className={cn(
                    "absolute cursor-move",
                    isEff && "outline-2 outline-primary outline-offset-0"
                  )}
                  style={{ left, top, width: w, height: h, zIndex: isEff ? 30 : 10, touchAction: "none", userSelect: "none", WebkitTouchCallout: "none" }}
                >
                  {showOwnHandles && (
                    <>
                      {(
                        [
                          { c: "nw", pos: { left: 0, top: 0 }, tr: "translate(-50%,-50%)", cur: "cursor-nwse-resize", label: "Redimensionar pelo canto superior esquerdo" },
                          { c: "ne", pos: { right: 0, top: 0 }, tr: "translate(50%,-50%)", cur: "cursor-nesw-resize", label: "Redimensionar pelo canto superior direito" },
                          { c: "sw", pos: { left: 0, bottom: 0 }, tr: "translate(-50%,50%)", cur: "cursor-nesw-resize", label: "Redimensionar pelo canto inferior esquerdo" },
                          { c: "se", pos: { right: 0, bottom: 0 }, tr: "translate(50%,50%)", cur: "cursor-nwse-resize", label: "Redimensionar pelo canto inferior direito" },
                        ] as const
                      ).map((hd) => (
                        <span
                          key={hd.c}
                          role="button"
                          aria-label={hd.label}
                          title="Arrasta para redimensionar · Shift mantém a proporção"
                          onPointerDown={(e) => startGesture(e, el, `resize-${hd.c}`)}
                          className={`absolute z-10 h-7 w-7 sm:h-3.5 sm:w-3.5 rounded-md sm:rounded-sm border-2 border-white bg-primary shadow ${hd.cur}`}
                          style={{ ...hd.pos, transform: hd.tr, touchAction: "none" }}
                        />
                      ))}
                      <span className="absolute top-1 left-1 sm:-top-6 sm:left-0 text-[10px] font-bold bg-primary text-white px-1.5 py-0.5 rounded tnum whitespace-nowrap">
                        {el.type === "text"
                          ? (el.text ?? "Texto").slice(0, 16)
                          : el.type === "image"
                            ? "Imagem"
                            : el.type === "graphic"
                              ? (getGraphic(el.graphic)?.label ?? "Gráfico")
                              : el.type === "ellipse"
                                ? "Elipse"
                                : "Forma"}{" "}
                        · {Math.round(el.w)}×{Math.round(el.h)}
                      </span>
                    </>
                  )}
                </div>
              );
            })}

            {/* caixa envolvente do grupo/selecção múltipla: puxadores de resize do conjunto */}
            {selBox && selected && (
              <div
                className="pointer-events-none absolute z-30"
                style={{
                  left: `${(selBox.x / post.width) * 100}%`,
                  top: `${(selBox.y / post.height) * 100}%`,
                  width: `${(selBox.w / post.width) * 100}%`,
                  height: `${(selBox.h / post.height) * 100}%`,
                }}
              >
                <div className="absolute inset-0 outline-2 outline-primary outline-offset-0" />
                {(
                  [
                    { c: "nw", pos: { left: 0, top: 0 }, tr: "translate(-50%,-50%)", cur: "cursor-nwse-resize", label: "Redimensionar o grupo pelo canto superior esquerdo" },
                    { c: "ne", pos: { right: 0, top: 0 }, tr: "translate(50%,-50%)", cur: "cursor-nesw-resize", label: "Redimensionar o grupo pelo canto superior direito" },
                    { c: "sw", pos: { left: 0, bottom: 0 }, tr: "translate(-50%,50%)", cur: "cursor-nesw-resize", label: "Redimensionar o grupo pelo canto inferior esquerdo" },
                    { c: "se", pos: { right: 0, bottom: 0 }, tr: "translate(50%,50%)", cur: "cursor-nwse-resize", label: "Redimensionar o grupo pelo canto inferior direito" },
                  ] as const
                ).map((hd) => (
                  <span
                    key={hd.c}
                    role="button"
                    aria-label={hd.label}
                    title="Arrasta para redimensionar o grupo · Shift mantém a proporção"
                    onPointerDown={(e) => startGesture(e, selected, `resize-${hd.c}`)}
                    className={`pointer-events-auto absolute z-10 h-7 w-7 sm:h-3.5 sm:w-3.5 rounded-md sm:rounded-sm border-2 border-white bg-primary shadow ${hd.cur}`}
                    style={{ ...hd.pos, transform: hd.tr, touchAction: "none" }}
                  />
                ))}
                <span className="absolute top-1 left-1 sm:-top-6 sm:left-0 whitespace-nowrap rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white tnum">
                  {selected.groupId ? "Grupo" : "Selecção"} · {selEls.length} elementos · {Math.round(selBox.w)}×{Math.round(selBox.h)}
                </span>
              </div>
            )}
          </div>
          </div>

          {/* zoom — dentro da coluna do canvas para nunca cobrir o painel */}
          <div className="flex absolute bottom-3 right-3 items-center gap-1 bg-surface border border-border rounded-full px-1.5 py-1 shadow-[var(--shadow-card)] z-20">
            <button
              onClick={resetZoomFit}
              className="h-9 sm:h-7 rounded-full px-3 sm:px-2 text-[11px] font-bold text-ink-2 hover:bg-surface-2 hover:text-ink"
              aria-label="Ajustar zoom ao ecrã"
              title="Ajustar ao ecrã"
            >
              Ajustar
            </button>
            <button
              onClick={() => zoomBy(-0.15)}
              className="h-9 w-9 sm:h-7 sm:w-7 rounded-full hover:bg-surface-2 font-bold text-ink-2"
              aria-label="Diminuir zoom"
            >
              −
            </button>
            <span className="tnum text-xs font-bold w-11 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => zoomBy(0.15)}
              className="h-9 w-9 sm:h-7 sm:w-7 rounded-full hover:bg-surface-2 font-bold text-ink-2"
              aria-label="Aumentar zoom"
            >
              +
            </button>
          </div>
        </div>

        {/* painel direito — gaveta inferior em <lg, colapsável */}
        <aside
          className={cn(
            "border-t lg:border-t-0 lg:border-l border-border bg-surface flex flex-col min-h-0 overflow-hidden",
            panelOpen && "max-lg:max-h-[55dvh]"
          )}
        >
          <div className="flex border-b border-border shrink-0">
            {(
              [
                ["props", "Propriedades"],
                ["layers", "Camadas"],
                // templates do catálogo não têm legenda/estado de publicação
                ...(isTemplateMode ? [] : [["caption", "Legenda"] as const]),
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => {
                  setTab(k);
                  setPanelOpen(true);
                  panelScrollRef.current?.scrollTo({ top: 0 });
                }}
                className={cn(
                  "flex-1 min-w-0 truncate px-1 py-2.5 text-xs font-bold border-b-2 -mb-px transition-colors",
                  tab === k
                    ? "border-primary text-primary"
                    : "border-transparent text-ink-2 hover:text-ink"
                )}
              >
                {label}
              </button>
            ))}
            <button
              onClick={() => setPanelOpen((v) => !v)}
              aria-label={panelOpen ? "Recolher painel" : "Expandir painel"}
              aria-expanded={panelOpen}
              className="lg:hidden shrink-0 px-3.5 text-ink-2 hover:text-ink transition-colors"
            >
              <svg
                className={cn("transition-transform duration-200", panelOpen ? "rotate-0" : "rotate-180")}
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M6 15l6-6 6 6" />
              </svg>
            </button>
          </div>

          <div
            ref={panelScrollRef}
            className={cn("flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 space-y-4", !panelOpen && "max-lg:hidden")}
          >
            {tab === "props" && (
              <PropsPanel
                selected={selected}
                doc={doc}
                post={post}
                brand={brand}
                guides={guides}
                setGuides={setGuides}
                updateEl={updateEl}
                commitEl={commitEl}
                setDoc={setDoc}
                beginHistory={beginHistory}
                setSel={setSel}
                outOfBounds={outOfBounds}
                textOverflow={textOverflow}
                effCount={effIds.length}
                onGroup={groupSelection}
                onUngroup={ungroupSelection}
                applyBrand={applyBrand}
                onReplaceImage={() => replaceRef.current?.click()}
                onFillImage={() => fillImageRef.current?.click()}
                onRemoveBackground={removeBackground}
                format={format}
              />
            )}

            {tab === "layers" && (
              <div className="space-y-1.5">
                {[...doc.elements].reverse().map((el) => (
                  <div
                    key={el.id}
                    onClick={() => setSel(el.id)}
                    className={cn(
                      "flex items-center gap-2 px-2.5 py-2 rounded-lg border cursor-pointer text-sm",
                      el.id === sel
                        ? "border-primary bg-primary-soft"
                        : "border-border hover:bg-surface-2"
                    )}
                  >
                    <span className="text-ink-2 shrink-0">
                      {el.type === "text" ? (
                        <IconType width={14} height={14} />
                      ) : el.type === "image" ? (
                        <IconImage width={14} height={14} />
                      ) : el.type === "graphic" ? (
                        <IconSparkle width={14} height={14} />
                      ) : (
                        <IconSquare width={14} height={14} />
                      )}
                    </span>
                    <span className="flex-1 truncate font-semibold">
                      {el.type === "text"
                        ? el.text || "Texto"
                        : el.type === "image"
                          ? "Imagem"
                          : el.type === "graphic"
                            ? (getGraphic(el.graphic)?.label ?? "Gráfico")
                            : el.type === "ellipse"
                              ? "Elipse"
                              : "Retângulo"}
                    </span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const idx = doc.elements.findIndex((x) => x.id === el.id);
                        if (idx < doc.elements.length - 1) {
                          beginHistory();
                          const arr = [...doc.elements];
                          [arr[idx], arr[idx + 1]] = [arr[idx + 1], arr[idx]];
                          setDoc({ ...doc, elements: arr });
                        }
                      }}
                      className="text-[10px] font-bold text-ink-2 hover:text-ink px-1"
                      aria-label="Subir camada"
                    >
                      ↑
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const idx = doc.elements.findIndex((x) => x.id === el.id);
                        if (idx > 0) {
                          beginHistory();
                          const arr = [...doc.elements];
                          [arr[idx], arr[idx - 1]] = [arr[idx - 1], arr[idx]];
                          setDoc({ ...doc, elements: arr });
                        }
                      }}
                      className="text-[10px] font-bold text-ink-2 hover:text-ink px-1"
                      aria-label="Descer camada"
                    >
                      ↓
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        beginHistory();
                        const copy = { ...el, id: `el-${Date.now()}` };
                        setDoc({ ...doc, elements: [...doc.elements, copy] });
                        setSel(copy.id);
                      }}
                      className="text-ink-2 hover:text-ink"
                      aria-label="Duplicar camada"
                    >
                      <IconCopy width={13} height={13} />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        beginHistory();
                        setDoc({ ...doc, elements: doc.elements.filter((x) => x.id !== el.id) });
                        if (sel === el.id) setSel(null);
                      }}
                      className="text-ink-2 hover:text-bad"
                      aria-label="Apagar camada"
                    >
                      <IconTrash width={13} height={13} />
                    </button>
                  </div>
                ))}
                {doc.elements.length === 0 && (
                  <p className="text-sm text-ink-2 text-center py-8">
                    Sem elementos. Usa a barra lateral para adicionar texto, imagens ou formas.
                  </p>
                )}
                <div className="pt-2 flex items-center gap-2 text-xs text-ink-2">
                  <IconLayers width={14} height={14} /> {doc.elements.length} elemento(s) · 1 página
                </div>
              </div>
            )}

            {tab === "caption" && (
              <div className="space-y-3.5">
                <Field label="Legenda">
                  <textarea
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    rows={4}
                    placeholder="Escreve a legenda da publicação…"
                    className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-y"
                  />
                </Field>
                <Field label="Hashtags">
                  <textarea
                    value={hashtags}
                    onChange={(e) => setHashtags(e.target.value)}
                    rows={2}
                    placeholder="#cafécentral #luanda"
                    className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-y"
                  />
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {["#angola", "#luanda", "#promoção", "#novidade"].map((h) => (
                      <button
                        key={h}
                        onClick={() =>
                          setHashtags((v) => (v.includes(h) ? v : `${v} ${h}`.trim()))
                        }
                        className="text-[11px] font-bold px-2 py-1 rounded-full border border-border text-ink-2 hover:border-primary hover:text-primary"
                      >
                        {h}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Texto alternativo (acessibilidade)">
                  <textarea
                    value={alt}
                    onChange={(e) => setAlt(e.target.value)}
                    rows={2}
                    placeholder="Descrição para leitores de ecrã"
                    className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 resize-y"
                  />
                </Field>
                <Field label="Primeiro comentário">
                  <input
                    value={firstComment}
                    onChange={(e) => setFirstComment(e.target.value)}
                    placeholder="Comentário automático com hashtags"
                    className="w-full h-9 rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                </Field>
                <Field label="Link">
                  <input
                    value={link}
                    onChange={(e) => setLink(e.target.value)}
                    placeholder="https://…"
                    className="w-full h-9 rounded-[10px] border border-border bg-surface px-3 text-sm outline-none focus:border-primary"
                  />
                </Field>

                <div className="border-t border-border pt-4 space-y-3.5">
                  <Field label="Estado">
                    <div className="flex flex-wrap gap-1.5">
                      {(Object.keys(STATUS_META) as PostStatus[]).map((s) => (
                        <button
                          key={s}
                          onClick={() => changeStatus(s)}
                          className={cn(
                            "text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-all",
                            status === s
                              ? "border-primary bg-primary-soft text-primary ring-2 ring-primary/20"
                              : "border-border text-ink-2 hover:text-ink"
                          )}
                        >
                          {STATUS_META[s].label}
                        </button>
                      ))}
                    </div>
                  </Field>
                  <Field label="Data de publicação">
                    <input
                      type="datetime-local"
                      value={scheduled}
                      onChange={(e) => saveSchedule(e.target.value)}
                      className="w-full h-9 rounded-[10px] border border-border bg-surface px-3 text-sm tnum outline-none focus:border-primary"
                    />
                  </Field>
                  {!isTemplateMode && (
                    <div className="rounded-xl border border-border p-3 space-y-2.5">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-ink-2 flex items-center gap-1.5">
                        <IconSend width={12} height={12} /> Publicação automática · Instagram
                      </p>
                      {!igLoaded ? (
                        <p className="text-xs text-ink-2">A verificar a conta ligada…</p>
                      ) : !igAccount ? (
                        <>
                          <p className="text-xs leading-relaxed text-ink-2">
                            Ainda não ligaste nenhuma conta Instagram. Liga a tua conta
                            profissional para publicares — e agendares — directamente daqui.
                          </p>
                          <Button size="sm" href="/ligacoes" className="w-full">
                            Ligar conta Instagram
                          </Button>
                        </>
                      ) : igTokenExpired ? (
                        <p className="text-xs leading-relaxed text-bad">
                          A conta @{igAccount.username ?? ""} está ligada mas o acesso expirou.{" "}
                          <a href="/ligacoes" className="font-bold text-primary hover:underline">
                            Liga outra vez
                          </a>{" "}
                          para voltares a publicar.
                        </p>
                      ) : (
                        <>
                          <p className="text-xs text-ink-2">
                            Conta ligada:{" "}
                            <span className="font-bold text-ink">
                              @{igAccount.username ?? "Instagram"}
                            </span>{" "}
                            <span className="text-ok font-bold">✓</span>
                          </p>
                          <div className="flex flex-col gap-2">
                            <Button
                              size="sm"
                              className="w-full"
                              disabled={publishBusy}
                              onClick={() => void publishInstagramNow()}
                            >
                              <IconSend width={14} height={14} />
                              {publishing ? "A publicar…" : "Publicar agora no Instagram"}
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              className="w-full"
                              disabled={publishBusy || !scheduled}
                              onClick={() => void scheduleAutoPublish()}
                              title={!scheduled ? "Escolhe primeiro a data e hora acima" : undefined}
                            >
                              {schedulingAuto
                                ? "A guardar imagens…"
                                : scheduled
                                  ? `Publicar automaticamente em ${formatDateTime(new Date(scheduled).toISOString())}`
                                  : "Publicação automática (escolhe a data acima)"}
                            </Button>
                          </div>
                          <p className="text-[11px] leading-snug text-ink-2">
                            Ao agendar, a imagem fica guardada nesse momento e é publicada
                            sozinha à hora marcada. Se alterares o desenho, volta a tocar
                            em «Publicar automaticamente» para actualizar a imagem.
                          </p>
                        </>
                      )}
                      {publishedAt && (
                        <p className="text-[11px] font-semibold text-ok">
                          Publicado em {formatDateTime(publishedAt)}
                          {publishedMediaId ? ` · id ${publishedMediaId}` : ""}
                        </p>
                      )}
                      {publishError && (
                        <p className="text-[11px] leading-snug font-semibold text-bad">
                          Último erro: {publishError}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* biblioteca de elementos gráficos */}
      {graphicsOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4" onClick={closeGraphics}>
          <div
            className="card flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Elementos gráficos"
          >
            <div className="flex shrink-0 items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold">Elementos gráficos</h3>
                <p className="mt-0.5 text-xs leading-snug text-ink-2">
                  Pesquisa ou toca num elemento para o adicionar ao canvas. Depois muda a cor, o tamanho e a posição como qualquer elemento.
                </p>
              </div>
              <button
                onClick={closeGraphics}
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-ink-2 hover:bg-surface-2"
                aria-label="Fechar biblioteca de gráficos"
              >
                <IconX width={16} height={16} />
              </button>
            </div>
            <div className="relative mt-4 shrink-0">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-2">
                <IconSearch width={16} height={16} />
              </span>
              <input
                value={graphicsQuery}
                onChange={(e) => setGraphicsQuery(e.target.value)}
                placeholder="Pesquisar… (ex.: coração, zap, música)"
                className="input w-full"
                style={{ paddingLeft: 38 }}
                aria-label="Pesquisar elementos gráficos"
              />
            </div>
            <div className="mt-3 flex shrink-0 gap-2 overflow-x-auto pb-1" role="group" aria-label="Categorias rápidas">
              {GRAPHIC_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setGraphicsCat(c.id)}
                  aria-pressed={graphicsCat === c.id}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                    graphicsCat === c.id
                      ? "bg-primary text-white"
                      : "border border-border bg-surface-2/50 text-ink-2 hover:border-primary hover:text-ink"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>
            <div className="mt-3 min-h-0 flex-1 space-y-5 overflow-y-auto pr-1">
              {visibleDecor.length === 0 && visibleSocial.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-ink-2">
                    {graphicsQuery ? <>Nenhum elemento encontrado para “{graphicsQuery}”.</> : <>Nenhum elemento nesta categoria.</>}
                  </p>
                  <button
                    onClick={() => {
                      setGraphicsQuery("");
                      setGraphicsCat("all");
                    }}
                    className="mt-2 text-sm font-bold text-primary hover:underline"
                  >
                    Limpar filtros
                  </button>
                </div>
              ) : (
                <>
                  {visibleSocial.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Redes sociais</h4>
                      <div className="grid grid-cols-4 gap-2">
                        {visibleSocial.map((g) => (
                          <button
                            key={g.id}
                            onClick={() => addGraphic(g.id)}
                            className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-surface-2/50 px-1 py-3 text-ink transition-colors hover:border-primary hover:bg-primary-soft"
                            aria-label={`Adicionar ${g.label}`}
                          >
                            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true">
                              {g.gradient && (
                                <defs>
                                  <linearGradient
                                    id={`gt-${g.id}`}
                                    x1={gradientEndpoints(g.gradient.angle)[0]}
                                    y1={gradientEndpoints(g.gradient.angle)[1]}
                                    x2={gradientEndpoints(g.gradient.angle)[2]}
                                    y2={gradientEndpoints(g.gradient.angle)[3]}
                                  >
                                    {g.gradient.stops.map(([offset, color]) => (
                                      <stop key={offset} offset={offset} stopColor={color} />
                                    ))}
                                  </linearGradient>
                                </defs>
                              )}
                              {g.paths.map((d, i) => (
                                <path key={i} d={d} fill={g.gradient ? `url(#gt-${g.id})` : (g.defaultFill ?? "currentColor")} />
                              ))}
                            </svg>
                            <span className="text-[11px] font-semibold leading-tight text-ink-2">{g.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                  {visibleDecor.length > 0 && (
                    <div>
                      <h4 className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-ink-2">Decorações</h4>
                      <div className="grid grid-cols-4 gap-2">
                        {visibleDecor.map((g) => (
                          <button
                            key={g.id}
                            onClick={() => addGraphic(g.id)}
                            className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-surface-2/50 px-1 py-3 text-ink transition-colors hover:border-primary hover:bg-primary-soft"
                            aria-label={`Adicionar ${g.label}`}
                          >
                            <svg width="38" height="38" viewBox="0 0 24 24" aria-hidden="true">
                              {g.gradient && (
                                <defs>
                                  <linearGradient
                                    id={`gt-${g.id}`}
                                    x1={gradientEndpoints(g.gradient.angle)[0]}
                                    y1={gradientEndpoints(g.gradient.angle)[1]}
                                    x2={gradientEndpoints(g.gradient.angle)[2]}
                                    y2={gradientEndpoints(g.gradient.angle)[3]}
                                  >
                                    {g.gradient.stops.map(([offset, color]) => (
                                      <stop key={offset} offset={offset} stopColor={color} />
                                    ))}
                                  </linearGradient>
                                </defs>
                              )}
                              {g.paths.map((d, i) => (
                                <path key={i} d={d} fill={g.gradient ? `url(#gt-${g.id})` : (g.defaultFill ?? "currentColor")} />
                              ))}
                            </svg>
                            <span className="text-[11px] font-semibold leading-tight text-ink-2">{g.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* menu de atalho do elemento — pressionar e segurar / botão direito */}
      {ctxMenu && ctxEl && (
        <div
          className="fixed inset-0 z-[65]"
          onPointerDown={() => setCtxMenu(null)}
          role="presentation"
        >
          <div
            role="menu"
            aria-label="Opções rápidas do elemento"
            className={cn(
              "absolute space-y-3 overflow-y-auto overscroll-contain rounded-2xl border border-border bg-surface p-3.5 shadow-[var(--shadow-lift)]",
              ctxMenu.sheet
                ? "bottom-2 left-2 right-2 max-h-[62dvh] w-auto"
                : "max-h-[calc(100dvh-16px)] w-64 max-w-[calc(100vw-16px)]",
            )}
            style={ctxMenu.sheet ? { left: 8, right: 8, bottom: 8 } : { left: ctxMenu.x, top: ctxMenu.y }}
            onPointerDown={(e) => e.stopPropagation()}
            onContextMenu={(e) => e.preventDefault()}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold uppercase tracking-wide text-ink-2">
                {ctxEl.type === "text"
                  ? "Texto"
                  : ctxEl.type === "image"
                    ? "Imagem"
                    : ctxEl.type === "graphic"
                      ? (getGraphic(ctxEl.graphic)?.label ?? "Gráfico")
                      : ctxEl.type === "ellipse"
                        ? "Elipse"
                        : ctxEl.type === "line"
                          ? "Linha"
                          : "Forma"}
                <span className="tnum ml-1.5 font-bold normal-case text-ink-2/70">
                  {Math.round(ctxEl.w)}×{Math.round(ctxEl.h)}
                </span>
              </p>
              <button
                onClick={() => setCtxMenu(null)}
                aria-label="Fechar opções"
                className="grid h-6 w-6 place-items-center rounded-md text-ink-2 transition hover:bg-surface-2 hover:text-ink"
              >
                <IconX width={13} height={13} />
              </button>
            </div>

            {ctxEl.type === "text" && (
              <div>
                <label htmlFor="ctx-text-edit" className="mb-1.5 block text-[11px] font-bold text-ink-2">
                  Editar texto
                </label>
                <textarea
                  id="ctx-text-edit"
                  autoFocus
                  rows={2}
                  value={ctxEl.text ?? ""}
                  onChange={(e) => {
                    ctxTouch();
                    updateEl(ctxEl.id, { text: e.target.value });
                  }}
                  className="w-full resize-none rounded-[10px] border border-border bg-bg px-2.5 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                />
              </div>
            )}

            {ctxEl.type !== "image" && (
              <div>
                <p className="mb-1.5 text-[11px] font-bold text-ink-2">
                  {ctxEl.type === "text" ? "Cor do texto" : "Cor"}
                </p>
                <ColorRow
                  colors={brandPalette}
                  value={
                    ctxEl.type === "text"
                      ? (ctxEl.color ?? "#172033")
                      : (ctxEl.fill ?? "#4F46E5")
                  }
                  onChange={ctxApplyColor}
                />
              </div>
            )}

            <div>
              <label htmlFor="ctx-opacity" className="mb-1 flex items-center justify-between text-[11px] font-bold text-ink-2">
                Opacidade
                <span className="tnum">{Math.round((ctxEl.opacity ?? 1) * 100)}%</span>
              </label>
              <input
                id="ctx-opacity"
                type="range"
                min={10}
                max={100}
                value={Math.round((ctxEl.opacity ?? 1) * 100)}
                onChange={(e) => {
                  ctxTouch();
                  updateEl(ctxEl.id, { opacity: Number(e.target.value) / 100 });
                }}
                className="w-full accent-primary"
              />
            </div>

            {(ctxEl.groupId || effIds.length > 1) && (
              <div className="border-t border-border pt-3">
                {ctxEl.groupId ? (
                  <button
                    onClick={() => {
                      ungroupSelection();
                      setCtxMenu(null);
                    }}
                    className="flex h-10 sm:h-8 w-full items-center justify-center rounded-lg border border-border text-xs font-bold text-ink transition hover:border-ink-2/60"
                  >
                    Desagrupar grupo
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      groupSelection();
                      setCtxMenu(null);
                    }}
                    className="flex h-10 sm:h-8 w-full items-center justify-center rounded-lg border border-primary/50 bg-primary-soft text-xs font-bold text-primary transition hover:border-primary"
                  >
                    Agrupar selecção ({effIds.length} elementos)
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5 border-t border-border pt-3">
              <button
                onClick={ctxDuplicate}
                className="flex h-10 sm:h-8 items-center justify-center gap-1.5 rounded-lg border border-border text-xs font-bold text-ink transition hover:border-ink-2/60"
              >
                <IconCopy width={13} height={13} /> Duplicar
              </button>
              <button
                onClick={() => ctxReorder(-1)}
                className="flex h-10 sm:h-8 items-center justify-center rounded-lg border border-border text-xs font-bold text-ink transition hover:border-ink-2/60"
              >
                Enviar trás
              </button>
              <button
                onClick={() => ctxReorder(1)}
                className="flex h-10 sm:h-8 items-center justify-center rounded-lg border border-border text-xs font-bold text-ink transition hover:border-ink-2/60"
              >
                Trazer frente
              </button>
              <button
                onClick={ctxDelete}
                className="flex h-10 sm:h-8 items-center justify-center gap-1.5 rounded-lg border border-bad/40 bg-bad/5 text-xs font-bold text-bad transition hover:bg-bad/10"
              >
                <IconTrash width={13} height={13} /> Apagar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* sair com alterações por guardar — avisar antes de perder o trabalho */}
      {leaveOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4" onClick={() => setLeaveOpen(false)}>
          <div
            className="card w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
            role="alertdialog"
            aria-modal="true"
            aria-label="Alterações por guardar"
          >
            <h3 className="text-base font-extrabold">Alterações por guardar</h3>
            <p className="text-sm leading-relaxed text-ink-2">
              {saveState === "saving"
                ? "O guardado está em curso. Se saíres agora, pode não terminar."
                : saveState === "error"
                  ? "O último guardado falhou (verifica a ligação). Se saíres agora, perdes as alterações desde o último guardado com sucesso."
                  : "Tens alterações que ainda não foram guardadas. Se saíres agora, perdes essas alterações."}
            </p>
            <div className="flex flex-col gap-2">
              {saveState !== "saving" && (
                <Button onClick={() => void saveAndLeave()}>Guardar e sair</Button>
              )}
              <Button variant="secondary" onClick={() => setLeaveOpen(false)}>
                Continuar a editar
              </Button>
              <button
                onClick={() => {
                  setLeaveOpen(false);
                  router.push(exitPath);
                }}
                className="rounded-lg px-3 py-2 text-sm font-bold text-bad hover:bg-bad/10"
              >
                Sair sem guardar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* pré-visualização */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/45 p-4" onClick={() => setQrOpen(false)}>
          <div
            className="card w-full max-w-sm space-y-4 p-5"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Adicionar código QR"
          >
            <h3 className="text-base font-extrabold">Adicionar código QR</h3>
            <p className="text-xs text-ink-2">
              Cola um link ou texto — o QR entra no canvas como imagem e sai na exportação.
            </p>
            <input
              autoFocus
              value={qrText}
              onChange={(e) => setQrText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && createQr()}
              placeholder="https://cafecentral.ao…"
              aria-label="Conteúdo do QR"
              className="input w-full"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setQrOpen(false)}
                className="h-10 px-4 rounded-xl border border-border text-sm font-bold text-ink-2 transition hover:text-ink"
              >
                Cancelar
              </button>
              <button
                onClick={createQr}
                disabled={!qrText.trim()}
                className="h-10 px-4 rounded-xl bg-primary text-sm font-bold text-primary-foreground transition hover:opacity-90 disabled:opacity-50"
              >
                Criar QR
              </button>
            </div>
          </div>
        </div>
      )}
      {imageToolOpen && (
        <ImageTool
          brand={brand}
          selectedSrc={selected && selected.type === "image" && selected.src ? selected.src : null}
          onReplaceImage={(src) => {
            if (!selected || selected.type !== "image") return;
            commitEl(selected.id, { src });
            toast.push("Imagem substituída (Ctrl+Z para desfazer)");
          }}
          onInsertImage={(src, w, h) => {
            beginHistory();
            const W = post.width;
            const H = post.height;
            const targetW = Math.round(W * 0.7);
            const targetH = Math.round((targetW * h) / Math.max(1, w));
            const id = `el-${Date.now()}`;
            const el: CanvasElement = {
              id,
              type: "image",
              x: Math.round((W - targetW) / 2),
              y: Math.round((H - Math.min(targetH, Math.round(H * 0.8))) / 2),
              w: targetW,
              h: targetH,
              src,
              fit: "contain",
            };
            setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
            setSel(id);
            setTab("props");
            toast.push("Imagem inserida no canvas");
          }}
          onClose={() => setImageToolOpen(false)}
        />
      )}

      {aiOpen && (
        <AiTool
          brand={brand}
          selectedText={
            selected && selected.type === "text" ? String(selected.text ?? "") : ""
          }
          onInsertText={(textContent) => {
            beginHistory();
            const id = `el-${Date.now()}`;
            const W = post.width;
            const H = post.height;
            const size = Math.round(W * 0.05);
            const el: CanvasElement = {
              id,
              type: "text",
              x: Math.round(W * 0.1),
              y: Math.round(H * 0.15),
              w: Math.round(W * 0.8),
              h: Math.max(Math.round(size * 1.6), Math.round((textContent.split("\n").length || 1) * size * 1.3)),
              text: textContent,
              fontSize: size,
              weight: 600,
              color: "#172033",
              align: "left",
              lineHeight: 1.3,
            };
            setDoc((d) => ({ ...d, elements: [...d.elements, el] }));
            setSel(id);
            setTab("props");
            setAiOpen(false);
            toast.push("Texto da IA inserido — ajusta como qualquer elemento");
          }}
          onReplaceText={(textContent) => {
            if (!selected || selected.type !== "text") return;
            commitEl(selected.id, { text: textContent });
            setAiOpen(false);
            toast.push("Texto substituído (podes desfazer com Ctrl+Z)");
          }}
          onApplyCaption={(textContent) => {
            setCaption(textContent);
            setAiOpen(false);
            toast.push("Legenda aplicada — vê no separador Legenda");
          }}
          onApplyBackground={(hex) => {
            beginHistory();
            setDoc({ ...doc, bg: hex });
            toast.push(`Fundo ${hex} aplicado`);
          }}
          onClose={() => setAiOpen(false)}
        />
      )}

      {analyseOpen && (
        <AnalysePanel
          pages={allPages}
          width={post.width}
          height={post.height}
          title={title}
          caption={caption}
          hashtags={hashtags}
          altText={alt}
          brand={brand}
          onAutoFix={autoFixAll}
          onClose={() => setAnalyseOpen(false)}
          copyText={copyText}
        />
      )}

      {captionToolOpen && (
        <CaptionPanel
          brand={brand}
          seedTitle={title}
          onApply={(text, tags) => {
            setCaption(text);
            if (tags) setHashtags(tags);
            setCaptionToolOpen(false);
            toast.push("Legenda aplicada ao post");
          }}
          onClose={() => setCaptionToolOpen(false)}
          copyText={copyText}
        />
      )}

      {carouselToolOpen && (
        <CarouselPanel
          brand={brand}
          width={post.width}
          height={post.height}
          onCreate={(pages, mode) => {
            beginHistory();
            if (mode === "replace") {
              setAllPages(pages);
              gotoPage(0);
            } else {
              setAllPages((prev) => [...prev, ...pages]);
              gotoPage(allPages.length);
            }
            setCarouselToolOpen(false);
            toast.push(`Carrossel com ${pages.length} páginas criado`);
          }}
          onClose={() => setCarouselToolOpen(false)}
        />
      )}

      {infoToolOpen && (
        <InfographicPanel
          brand={brand}
          width={post.width}
          height={post.height}
          onInsert={(els) => {
            beginHistory();
            setDoc((d) => ({ ...d, elements: [...d.elements, ...els] }));
            setInfoToolOpen(false);
            toast.push("Infográfico inserido — cada barra é um elemento editável");
          }}
          onClose={() => setInfoToolOpen(false)}
        />
      )}

      {resizeOpen && (
        <ResizePanel
          width={post.width}
          height={post.height}
          pages={allPages.length}
          busy={resizeBusy}
          onCreate={createResized}
          onClose={() => setResizeOpen(false)}
        />
      )}

      {paletteOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="bg-surface rounded-[16px] w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Gerador de paletas de cor"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold">Paletas de cor</h2>
                <p className="text-xs text-ink-2">
                  Harmonias geradas a partir de uma cor. Clica em HEX ou RGB para copiar.
                </p>
              </div>
              <button onClick={() => setPaletteOpen(false)} aria-label="Fechar" className="text-ink-2">
                <IconX width={18} height={18} />
              </button>
            </div>

            <div className="flex items-center gap-3">
              <label
                className="relative h-11 w-11 shrink-0 cursor-pointer overflow-hidden rounded-xl ring-1 ring-black/10"
                style={{ background: paletteBase }}
              >
                <input
                  type="color"
                  value={paletteBase}
                  onChange={(e) => setPaletteBase(e.target.value.toUpperCase())}
                  aria-label="Cor base"
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
              </label>
              <input
                value={paletteBase}
                onChange={(e) => setPaletteBase(e.target.value.toUpperCase())}
                aria-label="Código da cor base"
                className="tnum h-10 w-[110px] rounded-lg border border-border bg-surface-2 px-2.5 text-sm font-bold uppercase outline-none focus:border-primary"
              />
              <div className="flex flex-wrap gap-1.5">
                {[brand?.primary_color, brand?.secondary_color, brand?.accent_color]
                  .filter((c): c is string => !!c)
                  .map((c) => (
                    <button
                      key={c}
                      onClick={() => setPaletteBase(c.toUpperCase())}
                      aria-label={`Usar ${c}`}
                      title={`Usar ${c}`}
                      className="h-7 w-7 rounded-md ring-1 ring-black/10"
                      style={{ background: c }}
                    />
                  ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PALETTE_MODES.map((m) => (
                <button
                  key={m.key}
                  onClick={() => setPaletteMode(m.key)}
                  aria-pressed={paletteMode === m.key}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[11px] font-bold transition-colors",
                    paletteMode === m.key
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-ink-2 hover:text-ink"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-2">
              {paletteColors.map((c, i) => {
                const [r, g, b] = hexToRgb(c);
                return (
                  <div key={`${c}-${i}`} className="space-y-1.5">
                    <div className="h-20 rounded-lg ring-1 ring-black/10" style={{ background: c }} />
                    <button
                      onClick={() => copyText(c, `Cor ${c}`)}
                      className="tnum w-full rounded-md bg-surface-2 py-1 text-[11px] font-bold uppercase"
                      title={`Copiar ${c}`}
                    >
                      {c}
                    </button>
                    <button
                      onClick={() => copyText(`rgb(${r}, ${g}, ${b})`, `RGB ${r},${g},${b}`)}
                      className="tnum w-full rounded-md bg-surface-2 py-1 text-[10px] text-ink-2"
                      title={`Copiar rgb(${r}, ${g}, ${b})`}
                    >
                      {r},{g},{b}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2 border-t border-border pt-3">
              <Button size="sm" variant="secondary" onClick={() => applyPaletteBg(paletteColors[0])}>
                Usar como fundo
              </Button>
              <Button size="sm" variant="secondary" onClick={() => addPaletteSamples(paletteColors)}>
                Adicionar amostras
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={!brand}
                onClick={() => savePaletteToBrand(paletteColors)}
              >
                {brand ? `Guardar em «${brand.name}»` : "Sem marca"}
              </Button>
            </div>
          </div>
        </div>
      )}
      {previewOpen && (
        <div
          className="fixed inset-0 z-[60] bg-black/60 grid place-items-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="bg-surface rounded-[16px] w-full max-w-[400px] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-full bg-primary text-white grid place-items-center text-xs font-extrabold">
                  {(brand?.name ?? "AS")[0]}
                </span>
                <div>
                  <p className="text-sm font-bold">{brand?.name ?? "A tua marca"}</p>
                  <p className="text-[11px] text-ink-2">Pré-visualização Instagram</p>
                </div>
              </div>
              <button onClick={() => setPreviewOpen(false)} aria-label="Fechar" className="text-ink-2">
                <IconX width={18} height={18} />
              </button>
            </div>
            <div className="relative">
              <CanvasRenderer doc={allPages[previewIdx] ?? doc} width={post.width} height={post.height} />
              {allPages.length > 1 && (
                <>
                  <button
                    onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                    disabled={previewIdx === 0}
                    aria-label="Página anterior"
                    className="absolute left-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-lg font-bold text-white backdrop-blur disabled:opacity-30"
                  >
                    ‹
                  </button>
                  <button
                    onClick={() => setPreviewIdx((i) => Math.min(allPages.length - 1, i + 1))}
                    disabled={previewIdx === allPages.length - 1}
                    aria-label="Página seguinte"
                    className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-lg font-bold text-white backdrop-blur disabled:opacity-30"
                  >
                    ›
                  </button>
                  <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
                    {allPages.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setPreviewIdx(i)}
                        aria-label={`Ver página ${i + 1}`}
                        className={cn(
                          "h-1.5 rounded-full transition-all",
                          i === previewIdx ? "w-4 bg-white" : "w-1.5 bg-white/60"
                        )}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
            <div className="p-4 space-y-2">
              <div className="flex gap-3 text-ink">
                <HeartIcon /> <ChatIcon /> <SendIcon />
              </div>
              <p className="text-sm leading-snug">
                <span className="font-bold">{brand?.name ?? "tumarca"}</span>{" "}
                <span className="text-ink">{caption || "— sem legenda —"}</span>
              </p>
              {hashtags && <p className="text-sm text-primary">{hashtags}</p>}
              <p className="text-xs text-ink-2">{alt ? `Alt: ${alt}` : "Sem texto alternativo"}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ——— painel de propriedades ——— */
const FILTER_KEYS = ["brightness", "contrast", "saturate", "sepia", "grayscale", "hue-rotate"] as const;
type FilterKey = (typeof FILTER_KEYS)[number];

/** Valor de um parâmetro do filtro (100 = neutro; hue-rotate usa graus). */
function getFilterVal(filter: string | undefined, key: FilterKey): number {
  if (!filter) return key === "hue-rotate" ? 0 : 100;
  const m = filter.match(new RegExp(`${key}\\((-?\\d+(?:\\.\\d+)?)(%|deg)?\\)`));
  if (!m) return key === "hue-rotate" ? 0 : 100;
  return Number(m[1]);
}

function buildFilter(
  filter: string | undefined,
  key: FilterKey,
  val: number,
  base?: Partial<Record<FilterKey, number>>
): string {
  const parts = new Map<FilterKey, number>();
  for (const k of FILTER_KEYS) {
    parts.set(k, base?.[k] ?? getFilterVal(filter, k));
  }
  parts.set(key, val);
  return [...parts.entries()]
    .filter(([k, v]) => (k === "hue-rotate" ? v !== 0 : v !== 100))
    .map(([k, v]) => (k === "hue-rotate" ? `${k}(${v}deg)` : `${k}(${v}%)`))
    .join(" ");
}

const FILTER_PRESETS: { label: string; value: string }[] = [
  { label: "Original", value: "" },
  { label: "Preto e branco", value: "grayscale(100%)" },
  { label: "Sépia", value: "sepia(65%) contrast(105%)" },
  { label: "Quente", value: "saturate(120%) brightness(105%) hue-rotate(-8deg)" },
  { label: "Frio", value: "saturate(110%) brightness(102%) hue-rotate(18deg)" },
  { label: "Contraste alto", value: "contrast(135%) brightness(95%)" },
  { label: "Suave", value: "brightness(108%) contrast(92%) saturate(90%)" },
];

function PropsPanel({
  selected,
  doc,
  post,
  brand,
  guides,
  setGuides,
  updateEl,
  commitEl,
  setDoc,
  beginHistory,
  setSel,
  outOfBounds,
  textOverflow,
  applyBrand,
  onReplaceImage,
  onFillImage,
  onRemoveBackground,
  format,
  effCount,
  onGroup,
  onUngroup,
}: {
  selected: CanvasElement | null;
  doc: CanvasDoc;
  post: Post;
  brand: Brand | null;
  guides: boolean;
  setGuides: (v: boolean) => void;
  updateEl: (id: string, patch: Partial<CanvasElement>) => void;
  commitEl: (id: string, patch: Partial<CanvasElement>) => void;
  setDoc: (d: CanvasDoc) => void;
  beginHistory: () => void;
  setSel: (id: string | null) => void;
  outOfBounds: boolean;
  textOverflow: boolean;
  applyBrand: () => void;
  onReplaceImage: () => void;
  onFillImage: () => void;
  onRemoveBackground: () => void;
  format?: { label: string; w: number; h: number };
  effCount: number;
  onGroup: () => void;
  onUngroup: () => void;
}) {
  const brandColors = brand ? [brand.primary_color, brand.secondary_color, brand.accent_color] : null;
  if (!selected) {
    return (
      <div className="space-y-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2 mb-2">
            Fundo do canvas
          </p>
          <div className="flex flex-wrap gap-2">
            {palette(brandColors).map((c) => (
              <button
                key={c}
                onClick={() => {
                  beginHistory();
                  setDoc({ ...doc, bg: c });
                }}
                aria-label={`Fundo ${c}`}
                className={cn(
                  "w-8 h-8 rounded-lg border-2 transition-transform",
                  doc.bg.toLowerCase() === c.toLowerCase() ? "border-ink scale-110" : "border-border"
                )}
                style={{ background: c }}
              />
            ))}
            <label className="w-8 h-8 rounded-lg border border-border grid place-items-center cursor-pointer text-[10px] font-bold text-ink-2">
              +
              <input
                type="color"
                value={doc.bg}
                onChange={(e) => {
                  beginHistory();
                  setDoc({ ...doc, bg: e.target.value });
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        <div className="rounded-[10px] border border-border bg-surface-2/60 p-3 text-sm space-y-1.5">
          <Row k="Formato" v={format?.label ?? post.format} />
          <Row k="Dimensões" v={`${post.width} × ${post.height}`} />
          <Row k="Elementos" v={String(doc.elements.length)} />
          <Row k="Página" v="1 de 1" />
        </div>

        <label className="flex items-center justify-between text-sm font-semibold cursor-pointer">
          Mostrar área segura e guias
          <input
            type="checkbox"
            checked={guides}
            onChange={(e) => setGuides(e.target.checked)}
            className="w-4 h-4 accent-[var(--primary)]"
          />
        </label>

        {brand && (
          <div className="border-t border-border pt-4">
            <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2 mb-2">
              Marca ativa · {brand.name}
            </p>
            <div className="flex gap-2 mb-3">
              {[brand.primary_color, brand.secondary_color, brand.accent_color].map((c) => (
                <span
                  key={c}
                  className="w-7 h-7 rounded-lg border border-border"
                  style={{ background: c }}
                />
              ))}
            </div>
            <Button size="sm" variant="secondary" className="w-full" onClick={applyBrand}>
              Aplicar identidade da marca
            </Button>
          </div>
        )}

        <p className="text-xs text-ink-2">
          Seleciona um elemento no canvas para editar as suas propriedades.
          {" "}Com <b>Shift+clique</b> seleccionas vários e podes agrupá-los para
          mover e redimensionar juntos.
        </p>
      </div>
    );
  }

  const num = (label: string, key: "x" | "y" | "w" | "h", min?: number) => (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-bold text-ink-2">{label}</span>
      <input
        type="number"
        value={Math.round(selected[key])}
        min={min}
        onChange={(e) =>
          commitEl(selected.id, { [key]: Number(e.target.value) } as Partial<CanvasElement>)
        }
        className="h-8 w-full rounded-lg border border-border bg-surface px-2 text-sm tnum outline-none focus:border-primary"
      />
    </label>
  );

  return (
    <div className="space-y-4">
      {(outOfBounds || textOverflow) && (
        <div
          role="status"
          className="rounded-[10px] border border-warn/50 bg-warn/10 p-3 text-[13px] font-semibold text-warn leading-snug"
        >
          {outOfBounds && (
            <p>⚠ Elemento fora da área segura — move ou redimensiona antes de exportar.</p>
          )}
          {textOverflow && <p>⚠ Texto a extrapolar a caixa — aumenta a caixa ou reduz o tamanho.</p>}
        </div>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2">
          {selected.type === "text" ? "Texto" : selected.type === "image" ? "Imagem" : "Forma"}
          {selected.groupId ? " · grupo" : effCount > 1 ? ` · ${effCount} seleccionados` : ""}
        </p>
        <div className="flex items-center gap-1.5">
          {selected.groupId ? (
            <button
              onClick={onUngroup}
              className="rounded-lg border border-border px-2 py-1 text-[11px] font-bold text-ink-2 transition hover:border-ink-2/60 hover:text-ink"
            >
              Desagrupar
            </button>
          ) : effCount > 1 ? (
            <button
              onClick={onGroup}
              className="rounded-lg border border-primary/50 bg-primary-soft px-2 py-1 text-[11px] font-bold text-primary transition hover:border-primary"
            >
              Agrupar ({effCount})
            </button>
          ) : null}
          <button
            onClick={() => {
              beginHistory();
              if (selected.groupId) {
                const gid = selected.groupId;
                setDoc({ ...doc, elements: doc.elements.filter((x) => x.groupId !== gid) });
              } else {
                setDoc({ ...doc, elements: doc.elements.filter((x) => x.id !== selected.id) });
              }
              setSel(null);
            }}
            className="text-ink-2 hover:text-bad"
            aria-label="Apagar elemento"
          >
            <IconTrash width={15} height={15} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-2">
        {num("X", "x")}
        {num("Y", "y")}
        {num("L", "w", 8)}
        {num("A", "h", 8)}
      </div>

      {selected.type === "text" && (
        <>
          <Field label="Conteúdo">
            <textarea
              value={selected.text ?? ""}
              onChange={(e) => updateEl(selected.id, { text: e.target.value })}
              rows={3}
              className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm outline-none focus:border-primary resize-y"
            />
          </Field>
          <Field label="Fonte">
            <select
              value={selected.fontFamily ?? "Archivo"}
              onChange={(e) => commitEl(selected.id, { fontFamily: e.target.value })}
              className="w-full h-9 rounded-[10px] border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
            >
              {Object.entries(FONT_GROUPS).map(([group, fonts]) => (
                <optgroup key={group} label={group}>
                  {fonts.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Tamanho">
              <input
                type="number"
                value={selected.fontSize ?? 48}
                onChange={(e) => commitEl(selected.id, { fontSize: Number(e.target.value) })}
                className="h-9 w-full rounded-[10px] border border-border bg-surface px-2.5 text-sm tnum outline-none focus:border-primary"
              />
            </Field>
            <Field label="Peso">
              <select
                value={selected.weight ?? 500}
                onChange={(e) => commitEl(selected.id, { weight: Number(e.target.value) })}
                className="h-9 w-full rounded-[10px] border border-border bg-surface px-2.5 text-sm outline-none focus:border-primary"
              >
                {[400, 500, 600, 700, 800].map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Cor">
            <ColorRow colors={brandColors} value={selected.color ?? "#172033"} onChange={(c) => commitEl(selected.id, { color: c })} />
          </Field>
          <Field label="Alinhamento">
            <div className="flex gap-1.5">
              {(["left", "center", "right"] as const).map((a) => (
                <button
                  key={a}
                  onClick={() => commitEl(selected.id, { align: a })}
                  className={cn(
                    "flex-1 h-9 rounded-lg border text-xs font-bold",
                    (selected.align ?? "left") === a
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-ink-2"
                  )}
                >
                  {a === "left" ? "← Esq." : a === "center" ? "Centro" : "Dir. →"}
                </button>
              ))}
            </div>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Espaçamento">
              <input
                type="number"
                value={selected.letterSpacing ?? 0}
                onChange={(e) => commitEl(selected.id, { letterSpacing: Number(e.target.value) })}
                className="h-9 w-full rounded-[10px] border border-border bg-surface px-2.5 text-sm tnum outline-none focus:border-primary"
              />
            </Field>
            <Field label="Altura de linha">
              <input
                type="number"
                step={0.1}
                min={0.8}
                value={selected.lineHeight ?? 1.2}
                onChange={(e) => commitEl(selected.id, { lineHeight: Number(e.target.value) })}
                className="h-9 w-full rounded-[10px] border border-border bg-surface px-2.5 text-sm tnum outline-none focus:border-primary"
              />
            </Field>
          </div>

          <Field label="Estilo">
            <div className="flex gap-1.5">
              <button
                onClick={() => commitEl(selected.id, { italic: !selected.italic })}
                aria-pressed={!!selected.italic}
                className={cn(
                  "h-9 flex-1 rounded-lg border text-xs font-bold italic transition-colors",
                  selected.italic ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                )}
              >
                Itálico
              </button>
              <button
                onClick={() => commitEl(selected.id, { uppercase: !selected.uppercase })}
                aria-pressed={!!selected.uppercase}
                className={cn(
                  "h-9 flex-1 rounded-lg border text-xs font-bold uppercase tracking-wider transition-colors",
                  selected.uppercase ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                )}
              >
                Aa
              </button>
              <button
                onClick={() => commitEl(selected.id, { verified: !selected.verified })}
                aria-pressed={!!selected.verified}
                title="Selo visual junto ao texto — não indica verificação oficial por nenhuma rede social"
                className={cn(
                  "h-9 flex-1 rounded-lg border text-xs font-bold transition-colors inline-flex items-center justify-center gap-1.5",
                  selected.verified ? "border-primary bg-primary-soft text-primary" : "border-border text-ink-2"
                )}
              >
                <IconVerified size={14} /> Selo
              </button>
            </div>
          </Field>

          <Field label="Sombra">
            {selected.shadow ? (
              <div className="space-y-2 rounded-[10px] border border-border bg-surface-2/50 p-2.5">
                {(
                  [
                    ["x", "Deslocar X", -40, 40],
                    ["y", "Deslocar Y", -40, 40],
                    ["blur", "Desfoque", 0, 60],
                  ] as const
                ).map(([k, label, min, max]) => (
                  <label key={k} className="block">
                    <span className="mb-1 flex justify-between text-[11px] font-bold text-ink-2">
                      {label}
                      <span className="tnum">{selected.shadow?.[k] ?? 0}</span>
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      value={selected.shadow?.[k] ?? 0}
                      onChange={(e) =>
                        updateEl(selected.id, {
                          shadow: { ...(selected.shadow ?? { x: 0, y: 6, blur: 14, color: "#17203355" }), [k]: Number(e.target.value) },
                        })
                      }
                      className="w-full accent-[var(--primary)]"
                    />
                  </label>
                ))}
                <div className="flex items-center gap-2">
                  <ColorRow
                    colors={brandColors}
                    value={selected.shadow.color}
                    onChange={(c) =>
                      updateEl(selected.id, { shadow: { ...(selected.shadow ?? { x: 0, y: 6, blur: 14, color: c }), color: c } })
                    }
                  />
                  <button
                    onClick={() => commitEl(selected.id, { shadow: null })}
                    className="ml-auto text-[11px] font-bold text-ink-2 hover:text-ink"
                  >
                    Remover
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() =>
                  commitEl(selected.id, { shadow: { x: 0, y: 6, blur: 14, color: "#17203366" } })
                }
                className="h-9 w-full rounded-lg border border-dashed border-border text-xs font-bold text-ink-2 transition hover:border-primary hover:text-primary"
              >
                + Adicionar sombra
              </button>
            )}
          </Field>

          <Field label="Contorno">
            {selected.stroke ? (
              <div className="space-y-2 rounded-[10px] border border-border bg-surface-2/50 p-2.5">
                <label className="block">
                  <span className="mb-1 flex justify-between text-[11px] font-bold text-ink-2">
                    Espessura
                    <span className="tnum">{selected.stroke.width}px</span>
                  </span>
                  <input
                    type="range"
                    min={1}
                    max={14}
                    value={selected.stroke.width}
                    onChange={(e) =>
                      updateEl(selected.id, {
                        stroke: { ...selected.stroke!, width: Number(e.target.value) },
                      })
                    }
                    className="w-full accent-[var(--primary)]"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <ColorRow
                    colors={brandColors}
                    value={selected.stroke.color}
                    onChange={(c) => updateEl(selected.id, { stroke: { ...selected.stroke!, color: c } })}
                  />
                  <button
                    onClick={() => commitEl(selected.id, { stroke: null })}
                    className="ml-auto text-[11px] font-bold text-ink-2 hover:text-ink"
                  >
                    Remover
                  </button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => commitEl(selected.id, { stroke: { width: 3, color: "#FFFFFF" } })}
                className="h-9 w-full rounded-lg border border-dashed border-border text-xs font-bold text-ink-2 transition hover:border-primary hover:text-primary"
              >
                + Adicionar contorno
              </button>
            )}
          </Field>
        </>
      )}

      {(selected.type === "rect" || selected.type === "ellipse" || selected.type === "line" || selected.type === "graphic") && (
        <>
          <Field label="Cor de preenchimento">
            <ColorRow
              colors={brandColors}
              value={selected.fill ?? "#4F46E5"}
              onChange={(c) =>
                commitEl(selected.id, {
                  fill: c,
                  ...(selected.type === "graphic" ? { gradient: false } : {}),
                  // escolher uma cor sólida volta a tapar a imagem da forma
                  ...(selected.fillImage ? { fillImage: undefined } : {}),
                })
              }
            />
          </Field>
          {(selected.type === "rect" || selected.type === "ellipse" || selected.type === "line") && (
            <Field label="Preencher com imagem">
              {selected.fillImage ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selected.fillImage} alt="" className="h-11 w-11 shrink-0 rounded-lg border border-border object-cover" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold">Imagem aplicada à forma</p>
                      <p className="text-[11px] text-ink-2">Recortada pelo contorno da forma (círculo, rectângulo…).</p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" className="flex-1" onClick={onFillImage}>
                      Substituir imagem
                    </Button>
                    <button
                      onClick={() => commitEl(selected.id, { fillImage: undefined })}
                      className="h-9 rounded-lg border border-border px-3 text-xs font-bold text-ink-2 transition hover:text-bad"
                    >
                      Remover
                    </button>
                  </div>
                  <div className="flex gap-1.5" role="group" aria-label="Ajuste da imagem de preenchimento">
                    {(["cover", "contain"] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => commitEl(selected.id, { fit: f })}
                        className={cn(
                          "h-8 flex-1 rounded-lg border text-[11px] font-bold",
                          (selected.fit ?? "cover") === f
                            ? "border-primary bg-primary-soft text-primary"
                            : "border-border text-ink-2",
                        )}
                      >
                        {f === "cover" ? "Preencher" : "Caber"}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <button
                  onClick={onFillImage}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-dashed border-border text-xs font-bold text-ink-2 transition hover:border-primary hover:text-primary"
                >
                  <IconImage width={15} height={15} /> Preencher forma com imagem…
                </button>
              )}
            </Field>
          )}
          {selected.type === "rect" && (
            <Field label="Canto (raio)">
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.min(selected.w, selected.h) / 2)}
                value={selected.radius ?? 0}
                onChange={(e) => updateEl(selected.id, { radius: Number(e.target.value) })}
                className="w-full accent-[var(--primary)]"
              />
            </Field>
          )}
        </>
      )}

      {selected.type === "image" && (
        <>
          <Button size="sm" variant="secondary" className="w-full" onClick={onReplaceImage}>
            Substituir imagem
          </Button>
          <Field label="Ajuste">
            <div className="flex gap-1.5">
              {(["cover", "contain"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => commitEl(selected.id, { fit: f })}
                  className={cn(
                    "flex-1 h-9 rounded-lg border text-xs font-bold",
                    (selected.fit ?? "cover") === f
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-ink-2"
                  )}
                >
                  {f === "cover" ? "Preencher" : "Caber"}
                </button>
              ))}
            </div>
          </Field>
          <Field label="Filtros">
            <div className="flex flex-wrap gap-1.5">
              {FILTER_PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => commitEl(selected.id, { filter: p.value })}
                  className={cn(
                    "rounded-full border px-2.5 py-1 text-[11px] font-bold transition-colors",
                    (selected.filter ?? "") === p.value
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-border text-ink-2 hover:text-ink"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Brilho, contraste e cor">
            <div className="space-y-2.5">
              {(
                [
                  ["brightness", "Brilho", 50, 160],
                  ["contrast", "Contraste", 50, 160],
                  ["saturate", "Saturação", 0, 200],
                  ["sepia", "Sépia", 0, 100],
                  ["grayscale", "Preto e branco", 0, 100],
                  ["hue-rotate", "Tonalidade", -180, 180],
                ] as const
              ).map(([key, label, min, max]) => (
                <label key={key} className="block">
                  <span className="mb-1 flex justify-between text-[11px] font-bold text-ink-2">
                    {label}
                    <span className="tnum">
                      {getFilterVal(selected.filter, key)}
                      {key === "hue-rotate" ? "°" : "%"}
                    </span>
                  </span>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={key === "hue-rotate" ? 5 : 5}
                    value={getFilterVal(selected.filter, key)}
                    onChange={(e) =>
                      updateEl(selected.id, {
                        filter: buildFilter(selected.filter, key, Number(e.target.value)),
                      })
                    }
                    className="w-full accent-[var(--primary)]"
                  />
                </label>
              ))}
              <button
                onClick={() => updateEl(selected.id, { filter: "" })}
                className="text-[11px] font-bold text-primary hover:underline"
              >
                Repor ajustes
              </button>
            </div>
          </Field>

          <Field label="Cortar e redimensionar">
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ["1:1", 1],
                    ["4:5", 4 / 5],
                    ["16:9", 16 / 9],
                    ["3:2", 3 / 2],
                  ] as const
                ).map(([label, ratio]) => (
                  <button
                    key={label}
                    onClick={() => {
                      beginHistory();
                      const w = selected.w;
                      updateEl(selected.id, { w, h: Math.round(w / ratio), fit: "cover" });
                    }}
                    className="rounded-lg border border-border px-2 py-1 text-[11px] font-bold text-ink-2 transition hover:border-primary hover:text-primary"
                  >
                    {label}
                  </button>
                ))}
                <button
                  onClick={() => {
                    beginHistory();
                    updateEl(selected.id, { crop: null });
                  }}
                  className="rounded-lg border border-border px-2 py-1 text-[11px] font-bold text-ink-2 transition hover:border-primary hover:text-primary"
                >
                  Repor corte
                </button>
              </div>
              <label className="block">
                <span className="mb-1 flex justify-between text-[11px] font-bold text-ink-2">
                  Zoom do enquadramento
                  <span className="tnum">{Math.round((selected.crop?.zoom ?? 1) * 100)}%</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.05}
                  value={selected.crop?.zoom ?? 1}
                  onChange={(e) =>
                    updateEl(selected.id, {
                      crop: {
                        zoom: Number(e.target.value),
                        fx: selected.crop?.fx ?? 0.5,
                        fy: selected.crop?.fy ?? 0.5,
                      },
                    })
                  }
                  className="w-full accent-[var(--primary)]"
                />
              </label>
              <div>
                <span className="mb-1 block text-[11px] font-bold text-ink-2">Ponto focal</span>
                <div className="grid w-[104px] grid-cols-3 gap-1">
                  {(
                    [
                      [0, 0],
                      [0.5, 0],
                      [1, 0],
                      [0, 0.5],
                      [0.5, 0.5],
                      [1, 0.5],
                      [0, 1],
                      [0.5, 1],
                      [1, 1],
                    ] as const
                  ).map(([fx, fy]) => {
                    const active = (selected.crop?.fx ?? 0.5) === fx && (selected.crop?.fy ?? 0.5) === fy;
                    return (
                      <button
                        key={`${fx}-${fy}`}
                        onClick={() =>
                          updateEl(selected.id, {
                            crop: { zoom: selected.crop?.zoom ?? 1, fx, fy },
                          })
                        }
                        aria-label={`Ponto focal ${fx}-${fy}`}
                        className={cn(
                          "h-8 rounded border transition-colors",
                          active ? "border-primary bg-primary-soft" : "border-border hover:bg-surface-2"
                        )}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </Field>

          <Field label="Fundo">
            <button
              onClick={onRemoveBackground}
              className="h-9 w-full rounded-lg border border-border text-xs font-bold text-ink-2 transition hover:border-primary hover:text-primary"
            >
              Remover fundo (fundos lisos)
            </button>
          </Field>
        </>
      )}

      <Field label="Opacidade">
        <input
          type="range"
          min={0.1}
          max={1}
          step={0.05}
          value={selected.opacity ?? 1}
          onChange={(e) => updateEl(selected.id, { opacity: Number(e.target.value) })}
          className="w-full accent-[var(--primary)]"
        />
      </Field>
      <Field label="Rotação">
        <input
          type="range"
          min={-15}
          max={15}
          value={selected.rotation ?? 0}
          onChange={(e) => updateEl(selected.id, { rotation: Number(e.target.value) })}
          className="w-full accent-[var(--primary)]"
        />
      </Field>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-ink-2">{k}</span>
      <span className="font-semibold tnum text-right">{v}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[11px] font-bold uppercase tracking-wider text-ink-2 mb-1.5">{label}</p>
      {children}
    </div>
  );
}

function ColorRow({ value, colors, onChange }: { value: string; colors: string[] | null; onChange: (c: string) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {palette(colors).map((c) => (
        <button
          key={c}
          onClick={() => onChange(c)}
          aria-label={`Cor ${c}`}
          className={cn(
            "w-7 h-7 rounded-lg border-2 transition-transform",
            value.toLowerCase() === c.toLowerCase() ? "border-ink scale-110" : "border-border"
          )}
          style={{ background: c }}
        />
      ))}
      <label className="w-7 h-7 rounded-lg border border-border grid place-items-center cursor-pointer text-[10px] font-bold text-ink-2">
        +
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="sr-only" />
      </label>
    </div>
  );
}

/* ícones locais */
function GraphicsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17 1.8c.55 3.6 2.1 5.4 5.7 6-3.6.6-5.15 2.4-5.7 6-.55-3.6-2.1-5.4-5.7-6 3.6-.6 5.15-2.4 5.7-6Z" />
      <circle cx="8" cy="16.5" r="5.2" />
    </svg>
  );
}

function QrIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3h-3zM20 14h1M14 20h3M20 17v4" />
    </svg>
  );
}

function AnalyseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 19V9M10 19V5M16 19v-6M22 19H2" />
      <circle cx="19" cy="6" r="2.2" />
    </svg>
  );
}

function CursorIcon() {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M5 3l14 8.5-6 1.5-2.5 6L5 3Z" />
    </svg>
  );
}
function CircleIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75}>
      <circle cx="12" cy="12" r="8" />
    </svg>
  );
}
function HeartIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.6 4.5 4.5 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
    </svg>
  );
}
function ChatIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a8 8 0 0 1-8 8H4l1.7-3.4A8 8 0 1 1 21 12Z" />
    </svg>
  );
}
function SendIcon() {
  return (
    <svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 3 10 14M21 3l-6.5 18-4.5-8L3 8.5 21 3Z" />
    </svg>
  );
}
