import type { CanvasDoc } from "@/lib/types";

export const HERO_POST: CanvasDoc = {
  bg: "#4F46E5",
  elements: [
    // brilhos decorativos de profundidade (atrás da composição)
    { id: "h-deco1", type: "ellipse", x: 830, y: -150, w: 390, h: 390, fill: "#FF6B4A", opacity: 0.22 },
    { id: "h-deco2", type: "ellipse", x: -170, y: 790, w: 430, h: 430, fill: "#3730A3", opacity: 0.6 },
    { id: "h-deco3", type: "ellipse", x: 922, y: 512, w: 20, h: 20, fill: "#FFFFFF", opacity: 0.55 },
    { id: "h-deco4", type: "ellipse", x: 96, y: 620, w: 16, h: 16, fill: "#FFD8CF", opacity: 0.8 },
    // marca (eyebrow) + divisor coral
    { id: "h-eyebrow", type: "text", x: 140, y: 88, w: 800, h: 60, text: "CAFÉ CENTRAL · LUANDA", fontSize: 38, weight: 700, color: "#C7D2FE", align: "center", letterSpacing: 6 },
    { id: "h-divider", type: "rect", x: 470, y: 196, w: 140, h: 14, fill: "#FF6B4A", radius: 7 },
    // ilustração da chávena no canto superior direito
    { id: "h0", type: "image", x: 806, y: 36, w: 208, h: 208, src: "/coffee-illustration.svg", fit: "contain" },
    // título + oferta
    { id: "h1", type: "text", x: 90, y: 296, w: 900, h: 180, text: "PROMOÇÃO", fontSize: 128, weight: 800, color: "#FFFFFF", align: "center", letterSpacing: 4 },
    { id: "h2", type: "text", x: 90, y: 472, w: 900, h: 130, text: "Bica dupla por 1.500 Kz", fontSize: 72, weight: 700, color: "#FFD8CF", align: "center" },
    // botão/pill de acção
    { id: "h3", type: "rect", x: 330, y: 624, w: 420, h: 132, fill: "#FF6B4A", radius: 66 },
    { id: "h4", type: "text", x: 330, y: 656, w: 420, h: 72, text: "Só hoje", fontSize: 54, weight: 800, color: "#FFFFFF", align: "center" },
    // rodapé informativo
    { id: "h5", type: "text", x: 140, y: 856, w: 800, h: 60, text: "Aberto todos os dias · 7h–19h", fontSize: 38, weight: 500, color: "#C7D2FE", align: "center" },
  ],
};

export const BRAND_POST: CanvasDoc = {
  bg: "#FFF7EA",
  elements: [
    { id: "b1", type: "rect", x: 60, y: 60, w: 960, h: 960, fill: "#4F46E5", radius: 32 },
    { id: "b-deco1", type: "ellipse", x: 768, y: 84, w: 230, h: 230, fill: "#FF6B4A", opacity: 0.22 },
    { id: "b0", type: "image", x: 802, y: 104, w: 176, h: 176, src: "/coffee-illustration.svg", fit: "contain" },
    { id: "b-eyebrow", type: "text", x: 120, y: 132, w: 860, h: 54, text: "CAFÉ CENTRAL · LUANDA", fontSize: 36, weight: 700, color: "#C7D2FE", align: "center", letterSpacing: 6 },
    { id: "b-divider", type: "rect", x: 480, y: 222, w: 120, h: 12, fill: "#FF6B4A", radius: 6 },
    { id: "b2", type: "text", x: 120, y: 288, w: 840, h: 160, text: "PROMOÇÃO", fontSize: 116, weight: 800, color: "#FFFFFF", align: "center", letterSpacing: 4 },
    { id: "b3", type: "text", x: 120, y: 456, w: 840, h: 170, text: "Bica dupla por 1.500 Kz", fontSize: 66, weight: 700, color: "#FFD8CF", align: "center" },
    { id: "b4", type: "rect", x: 340, y: 636, w: 400, h: 136, fill: "#FF6B4A", radius: 68 },
    { id: "b5", type: "text", x: 340, y: 670, w: 400, h: 72, text: "Só hoje", fontSize: 52, weight: 800, color: "#FFFFFF", align: "center" },
    { id: "b6", type: "text", x: 120, y: 862, w: 840, h: 60, text: "Café Central • Luanda", fontSize: 34, weight: 500, color: "#C7D2FE", align: "center" },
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
