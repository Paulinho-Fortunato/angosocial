/**
 * Biblioteca de elementos gráficos prontos para adicionar ao canvas.
 *
 * Cada gráfico é uma lista de traçados SVG (viewBox 24×24, preenchimento
 * sólido) desenhados pela mesma definição no ecrã (`CanvasRenderer`) e
 * na exportação (`export-image`, via Path2D) — uma única fonte, sem
 * divergências entre o que se vê e o que sai no PNG/JPG.
 *
 * Os elementos guardam apenas o `id` do gráfico (`el.graphic`) e a cor
 * (`el.fill`), pelo que templates e projectos antigos continuam a
 * abrir sem alterações.
 */
export interface GraphicDef {
  id: string;
  label: string;
  paths: string[];
}

function pt(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.round((cx + r * Math.cos(a)) * 100) / 100, Math.round((cy + r * Math.sin(a)) * 100) / 100];
}

function polygonPath(points: [number, number][]): string {
  return "M" + points.map(([x, y]) => `${x} ${y}`).join("L") + "Z";
}

/** Estrela de 12 pontas (explosão/selo). */
function burstPath(): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < 24; i++) {
    pts.push(pt(12, 12, i % 2 === 0 ? 11 : 7.9, -90 + i * 15));
  }
  return polygonPath(pts);
}

function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

/** Flor de 5 pétalas com centro. */
function flowerPaths(): string[] {
  const petals: string[] = [];
  for (let i = 0; i < 5; i++) {
    const [x, y] = pt(12, 12, 5.1, -90 + i * 72);
    petals.push(circlePath(x, y, 4.7));
  }
  petals.push(circlePath(12, 12, 2.7));
  return petals;
}

/** Sol: disco central com 8 raios triangulares. */
function sunPaths(): string[] {
  const rays: string[] = [];
  for (let i = 0; i < 8; i++) {
    const c = -90 + i * 45;
    rays.push(polygonPath([pt(12, 12, 5.9, c - 11), pt(12, 12, 10.6, c), pt(12, 12, 5.9, c + 11)]));
  }
  rays.push(circlePath(12, 12, 4.6));
  return rays;
}

/** Nuvem: silhueta por união de círculos sobre uma base. */
function cloudPaths(): string[] {
  return [
    circlePath(8.6, 15, 3.9),
    circlePath(12.8, 11.6, 5),
    circlePath(16.9, 15, 3.4),
    "M5.2 19.4v-4.2h13.6v4.2z",
  ];
}

export const GRAPHICS: GraphicDef[] = [
  { id: "estrela", label: "Estrela", paths: ["M12 2l2.9 6.3 6.9.6-5.2 4.6 1.5 6.8L12 16.9 5.9 20.3l1.5-6.8L2.2 8.9l6.9-.6z"] },
  { id: "coracao", label: "Coração", paths: ["M12 21s-7.5-4.6-9.8-9.2C.6 8.6 2.6 5 6 5c2 0 3.4 1.1 6 3.2C14.6 6.1 16 5 18 5c3.4 0 5.4 3.6 3.8 6.8C19.5 16.4 12 21 12 21z"] },
  { id: "raio", label: "Raio", paths: ["M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"] },
  { id: "explosao", label: "Explosão", paths: [burstPath()] },
  { id: "brilho", label: "Brilho", paths: ["M12 1.5c1 6.2 3.6 9.5 9.5 10.5-5.9 1-8.5 4.3-9.5 10.5-1-6.2-3.6-9.5-9.5-10.5C8.4 11 11 7.7 12 1.5z"] },
  { id: "seta", label: "Seta", paths: ["M2.5 10.5h11V5l8 7-8 7v-5.5h-11z"] },
  { id: "coroa", label: "Coroa", paths: ["M3 8l4.2 3.6L12 4.8l4.8 6.8L21 8l-1.6 9.2H4.6z", "M4.6 19h14.8v2.4H4.6z"] },
  { id: "sol", label: "Sol", paths: sunPaths() },
  { id: "lua", label: "Lua", paths: ["M20.5 14.2A8.7 8.7 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z"] },
  { id: "flor", label: "Flor", paths: flowerPaths() },
  { id: "nuvem", label: "Nuvem", paths: cloudPaths() },
  { id: "balao", label: "Balão de fala", paths: ["M5 3h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7.5L6 19.5V15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"] },
  { id: "diamante", label: "Diamante", paths: ["M7 3h10l4 6-9 12L3 9z"] },
  { id: "escudo", label: "Escudo", paths: ["M12 2.5l7.5 3v6c0 4.8-3.2 8.4-7.5 10-4.3-1.6-7.5-5.2-7.5-10v-6z"] },
  { id: "cruz", label: "Cruz", paths: ["M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"] },
  { id: "folha", label: "Folha", paths: ["M19 4C10 4 4 10 4 19c9 0 15-6 15-15z"] },
];

export function getGraphic(id: string | undefined): GraphicDef | undefined {
  if (!id) return undefined;
  return GRAPHICS.find((g) => g.id === id);
}
