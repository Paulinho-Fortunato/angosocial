import type { CanvasDoc } from "@/lib/types";

export const HERO_POST: CanvasDoc = {
  bg: "#4F46E5",
  elements: [
    { id: "h0", type: "image", x: 812, y: 24, w: 200, h: 200, src: "/coffee-illustration.svg", fit: "contain" },
    { id: "h1", type: "text", x: 90, y: 240, w: 900, h: 200, text: "PROMOÇÃO", fontSize: 120, weight: 800, color: "#FFFFFF", align: "center", letterSpacing: 6 },
    { id: "h2", type: "text", x: 90, y: 460, w: 900, h: 180, text: "Bica dupla por 1.500 Kz", fontSize: 76, weight: 700, color: "#FFD8CF", align: "center" },
    { id: "h3", type: "rect", x: 340, y: 700, w: 400, h: 140, fill: "#FF6B4A", radius: 70 },
    { id: "h4", type: "text", x: 340, y: 732, w: 400, h: 80, text: "Só hoje", fontSize: 52, weight: 700, color: "#FFFFFF", align: "center" },
  ],
};

export const BRAND_POST: CanvasDoc = {
  bg: "#FFF7EA",
  elements: [
    { id: "b1", type: "rect", x: 60, y: 60, w: 960, h: 960, fill: "#4F46E5", radius: 32 },
    { id: "b2", type: "text", x: 120, y: 180, w: 840, h: 140, text: "PROMOÇÃO", fontSize: 110, weight: 800, color: "#FFFFFF", align: "center", letterSpacing: 4 },
    { id: "b3", type: "text", x: 120, y: 360, w: 840, h: 220, text: "Bica dupla por 1.500 Kz", fontSize: 72, weight: 700, color: "#FFD8CF", align: "center" },
    { id: "b4", type: "rect", x: 340, y: 640, w: 400, h: 140, fill: "#FF6B4A", radius: 70 },
    { id: "b5", type: "text", x: 340, y: 672, w: 400, h: 80, text: "Só hoje", fontSize: 52, weight: 700, color: "#FFFFFF", align: "center" },
    { id: "b6", type: "text", x: 120, y: 860, w: 840, h: 60, text: "Café Central • Luanda", fontSize: 34, weight: 500, color: "#C7D2FE", align: "center" },
  ],
};

export const APPROVAL_POST: CanvasDoc = {
  bg: "#FFFFFF",
  elements: [
    { id: "a1", type: "rect", x: 0, y: 0, w: 1080, h: 180, fill: "#172033" },
    { id: "a2", type: "text", x: 80, y: 52, w: 920, h: 90, text: "NOVIDADE", fontSize: 64, weight: 800, color: "#FF6B4A", align: "left" },
    { id: "a3", type: "text", x: 80, y: 320, w: 920, h: 200, text: "Mingau de amendoim da avó", fontSize: 88, weight: 700, color: "#172033", align: "left" },
    { id: "a4", type: "text", x: 80, y: 560, w: 920, h: 120, text: "De terça a domingo, das 7h às 11h.", fontSize: 44, weight: 400, color: "#6B7280", align: "left" },
  ],
};
