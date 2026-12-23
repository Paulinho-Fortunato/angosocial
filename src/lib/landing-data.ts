import type { CanvasDoc } from "@/lib/types";

export const HERO_POST: CanvasDoc = {
  bg: "#4F46E5",
  elements: [
    { id: "h1", type: "text", x: 90, y: 240, w: 900, h: 200, text: "PROMOÇÃO", fontSize: 120, weight: 800, color: "#FFFFFF", align: "center", letterSpacing: 6 },
    { id: "h2", type: "text", x: 90, y: 460, w: 900, h: 180, text: "Bica dupla por 1.500 Kz", fontSize: 76, weight: 700, color: "#FFD8CF", align: "center" },
    { id: "h3", type: "rect", x: 340, y: 700, w: 400, h: 140, fill: "#FF6B4A", radius: 70 },
    { id: "h4", type: "text", x: 340, y: 732, w: 400, h: 80, text: "Só hoje", fontSize: 52, weight: 700, color: "#FFFFFF", align: "center" },
  ],
};

export const GALLERY: { name: string; category: string; doc: CanvasDoc; w: number; h: number }[] = [
  {
    name: "Novidade no Menu",
    category: "Novidades",
    w: 1080,
    h: 1080,
    doc: {
      bg: "#FFFFFF",
      elements: [
        { id: "g1", type: "rect", x: 0, y: 0, w: 1080, h: 180, fill: "#172033" },
        { id: "g2", type: "text", x: 80, y: 52, w: 920, h: 90, text: "NOVIDADE", fontSize: 64, weight: 800, color: "#FF6B4A", align: "left" },
        { id: "g3", type: "text", x: 80, y: 300, w: 920, h: 200, text: "Mingau de amendoim da avó", fontSize: 88, weight: 700, color: "#172033", align: "left" },
        { id: "g4", type: "text", x: 80, y: 540, w: 920, h: 120, text: "De terça a domingo, das 7h às 11h.", fontSize: 44, weight: 400, color: "#6B7280", align: "left" },
        { id: "g5", type: "rect", x: 80, y: 740, w: 520, h: 130, fill: "#4F46E5", radius: 16 },
        { id: "g6", type: "text", x: 110, y: 772, w: 460, h: 70, text: "Encomendar", fontSize: 48, weight: 700, color: "#FFFFFF", align: "center" },
      ],
    },
  },
  {
    name: "Convite de Evento",
    category: "Eventos",
    w: 1080,
    h: 1350,
    doc: {
      bg: "#172033",
      elements: [
        { id: "g1", type: "text", x: 90, y: 140, w: 900, h: 120, text: "SÁBADO • 27 DEZ", fontSize: 60, weight: 700, color: "#FF6B4A", align: "left", letterSpacing: 3 },
        { id: "g2", type: "text", x: 90, y: 320, w: 900, h: 320, text: "Noite de Kuduro no Alto Sambizanga", fontSize: 96, weight: 800, color: "#FFFFFF", align: "left" },
        { id: "g3", type: "rect", x: 90, y: 720, w: 900, h: 4, fill: "#4F46E5" },
        { id: "g4", type: "text", x: 90, y: 790, w: 900, h: 140, text: "Clube Nzinga • 21h00 • Entrada 3.000 Kz", fontSize: 44, weight: 500, color: "#C7D2FE", align: "left" },
        { id: "g5", type: "rect", x: 90, y: 1040, w: 460, h: 120, fill: "#FF6B4A", radius: 60 },
        { id: "g6", type: "text", x: 120, y: 1072, w: 400, h: 60, text: "Confirmar presença", fontSize: 40, weight: 700, color: "#FFFFFF", align: "center" },
      ],
    },
  },
  {
    name: "Menu da Semana",
    category: "Menus",
    w: 1080,
    h: 1350,
    doc: {
      bg: "#FFFFFF",
      elements: [
        { id: "g1", type: "text", x: 90, y: 110, w: 900, h: 120, text: "Menu da semana", fontSize: 80, weight: 800, color: "#172033", align: "left" },
        { id: "g2", type: "rect", x: 90, y: 270, w: 900, h: 4, fill: "#E5E7EB" },
        { id: "g3", type: "text", x: 90, y: 330, w: 900, h: 400, text: "Muamba de galinha .......... 4.500 Kz\nPalmiste com óleo de palma .... 3.800 Kz\nCalulu de peixe .............. 5.200 Kz", fontSize: 46, weight: 500, color: "#172033", align: "left", lineHeight: 1.9 },
        { id: "g4", type: "rect", x: 90, y: 840, w: 900, h: 4, fill: "#E5E7EB" },
        { id: "g5", type: "text", x: 90, y: 900, w: 900, h: 160, text: "Almoço ao meio-dia • Reservas: 923 000 111", fontSize: 40, weight: 500, color: "#6B7280", align: "left" },
      ],
    },
  },
  {
    name: "Frase do Dia",
    category: "Frases",
    w: 1080,
    h: 1080,
    doc: {
      bg: "#F7F8FC",
      elements: [
        { id: "g1", type: "rect", x: 70, y: 70, w: 940, h: 940, fill: "#FFFFFF", radius: 24 },
        { id: "g2", type: "rect", x: 140, y: 180, w: 120, h: 10, fill: "#FF6B4A" },
        { id: "g3", type: "text", x: 140, y: 260, w: 800, h: 420, text: "A consistência vence o talento quando o talento não é consistente.", fontSize: 76, weight: 700, color: "#172033", align: "left" },
        { id: "g4", type: "text", x: 140, y: 820, w: 800, h: 70, text: "— Café Central", fontSize: 36, weight: 500, color: "#6B7280", align: "left" },
      ],
    },
  },
  {
    name: "Treino da Semana",
    category: "Fitness",
    w: 1080,
    h: 1080,
    doc: {
      bg: "#172033",
      elements: [
        { id: "g1", type: "text", x: 80, y: 120, w: 920, h: 160, text: "TREINO #12", fontSize: 90, weight: 800, color: "#FFFFFF", align: "left", letterSpacing: 2 },
        { id: "g2", type: "rect", x: 80, y: 320, w: 300, h: 10, fill: "#FF6B4A" },
        { id: "g3", type: "text", x: 80, y: 400, w: 920, h: 360, text: "4x12 • Agachamento\n4x10 • Remada curvada\n3x15 • Prancha", fontSize: 58, weight: 600, color: "#E5E7EB", align: "left", lineHeight: 1.7 },
        { id: "g4", type: "text", x: 80, y: 860, w: 920, h: 80, text: "Marca a tua sessão hoje", fontSize: 42, weight: 500, color: "#C7D2FE", align: "left" },
      ],
    },
  },
];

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
