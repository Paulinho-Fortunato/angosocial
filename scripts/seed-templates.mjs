/**
 * Gera/actualiza os templates de demonstração do AngoSocial.
 * Uso: node scripts/seed-templates.mjs   (lê .env.local)
 *
 * Cada template: bg + elements (página 1) e, quando é carrossel, `pages` com as restantes.
 */
import fs from "node:fs";

const env = Object.fromEntries(
  fs
    .readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    })
);

const URL_BASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.SUPABASE_SECRET_KEY;

/* ——— construtores de elementos ——— */
let n = 0;
const uid = () => `el-${(++n).toString(36).padStart(3, "0")}`;

const T = (text, o = {}) => ({
  id: uid(),
  type: "text",
  x: 80,
  y: 80,
  w: 900,
  h: 120,
  text,
  fontSize: 48,
  weight: 600,
  fontFamily: "Archivo",
  color: "#172033",
  align: "left",
  lineHeight: 1.15,
  ...o,
});
const R = (o) => ({ id: uid(), type: "rect", x: 0, y: 0, w: 100, h: 100, fill: "#172033", radius: 0, ...o });
const E = (o) => ({ id: uid(), type: "ellipse", x: 0, y: 0, w: 100, h: 100, fill: "#172033", ...o });
const L = (o) => ({ id: uid(), type: "line", x: 80, y: 400, w: 920, h: 3, fill: "#172033", ...o });
/** marcador de fotografia: bloco suave + etiqueta */
const PH = (o = {}) => {
  const { label = "TUA FOTO AQUI", dark = false, ...rest } = o;
  const box = R({ fill: dark ? "#FFFFFF14" : "#00000010", radius: 20, ...rest });
  if (!label) return [box];
  return [
    box,
    T(label, {
      x: (rest.x ?? 0) + 40,
      y: (rest.y ?? 0) + (rest.h ?? 400) / 2 - 24,
      w: (rest.w ?? 400) - 80,
      fontSize: 28,
      weight: 700,
      letterSpacing: 3,
      align: "center",
      color: dark ? "#FFFFFF99" : "#17203366",
    }),
  ];
};

const doc = (bg, elements) => ({ bg, elements });
const page = (bg, elements) => doc(bg, elements);

/* ——— identidade ——— */
const CREAM = "#FFF7EA";
const INK = "#172033";
const INDIGO = "#4F46E5";
const CORAL = "#FF6B4A";
const MINT = "#10B981";
const PAPER = "#F7F8FC";
const TEAL = "#0F766E";
const YELLOW = "#F5C518";

const templates = [];

/* ═══════════ 1. Promoção de Banca ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000001",
  name: "Promoção de Banca",
  description: "Bloco de cor forte com desconto em destaque e espaço para foto do produto.",
  category: "Promoções",
  tags: ["oferta", "preco", "loja", "desconto"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc(CREAM, [
    E({ x: -160, y: -180, w: 520, h: 520, fill: CORAL }),
    E({ x: 840, y: 760, w: 380, h: 380, fill: INDIGO, opacity: 0.16 }),
    T("CAFÉ CENTRAL · LUANDA", { x: 80, y: 64, w: 600, fontSize: 24, weight: 800, letterSpacing: 4 }),
    T("-30%", { x: 72, y: 150, w: 760, h: 280, fontFamily: "Bebas Neue", fontSize: 260, weight: 400, letterSpacing: -4 }),
    T("em toda a banca\naté domingo", { x: 80, y: 430, w: 560, h: 130, fontSize: 44, weight: 800, lineHeight: 1.1 }),
    R({ x: 80, y: 590, w: 370, h: 66, fill: INK, radius: 6 }),
    T("só esta semana", { x: 98, y: 604, w: 340, fontFamily: "Caveat", fontSize: 34, weight: 700, color: CREAM }),
    ...PH({ x: 80, y: 700, w: 920, h: 300, radius: 18 }),
    T("BANCA · 01", { x: 780, y: 64, w: 220, fontSize: 20, weight: 800, letterSpacing: 3, align: "right", color: "#17203388" }),
  ]),
});

/* ═══════════ 2. Novidade no Menu ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000002",
  name: "Novidade no Menu",
  description: "Anúncio editorial com serifa e etiqueta de preço inclinada.",
  category: "Novidades",
  tags: ["menu", "novo", "cafe"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc("#FFFFFF", [
    L({ x: 60, y: 60, w: 960, h: 2, fill: "#17203322" }),
    L({ x: 60, y: 1018, w: 960, h: 2, fill: "#17203322" }),
    T("NOVO NO MENU", { x: 80, y: 120, w: 600, fontSize: 26, weight: 800, letterSpacing: 6, color: CORAL }),
    T("Sumo de múcua\ncom hortelã", {
      x: 80,
      y: 210,
      w: 760,
      h: 260,
      fontFamily: "Playfair Display",
      fontSize: 92,
      weight: 700,
      lineHeight: 1.06,
    }),
    L({ x: 80, y: 500, w: 300, h: 4, fill: CORAL }),
    T("Feito na hora, com fruta comprada\nna Kissama todas as manhãs.", { x: 80, y: 540, w: 520, h: 100, fontSize: 30, color: "#172033BB", lineHeight: 1.4 }),
    ...PH({ x: 620, y: 500, w: 380, h: 300, radius: 200 }),
    R({ x: 700, y: 790, w: 260, h: 116, fill: INK, radius: 10, rotation: -6 }),
    T("3.500 Kz", { x: 716, y: 826, w: 228, fontFamily: "Bebas Neue", fontSize: 52, color: CREAM, align: "center", rotation: -6 }),
    T("DISPONÍVEL TODOS OS DIAS", { x: 80, y: 900, w: 500, fontSize: 22, weight: 800, letterSpacing: 4, color: "#17203377" }),
  ]),
});

/* ═══════════ 3. Convite de Evento ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000003",
  name: "Convite de Evento",
  description: "Convite vertical escuro com data em destaque e chamada para confirmar.",
  category: "Eventos",
  tags: ["evento", "data", "local", "convite"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: false,
  data: doc(INK, [
    E({ x: 620, y: -140, w: 620, h: 620, fill: INDIGO, opacity: 0.85 }),
    E({ x: -180, y: 980, w: 520, h: 520, fill: CORAL, opacity: 0.9 }),
    T("CONVITE", { x: 90, y: 120, w: 400, fontSize: 26, weight: 800, letterSpacing: 8, color: CORAL }),
    T("Noite\nde Fados", {
      x: 86,
      y: 210,
      w: 800,
      h: 380,
      fontFamily: "Playfair Display",
      fontSize: 150,
      weight: 700,
      color: "#FFFFFF",
      lineHeight: 0.95,
    }),
    L({ x: 90, y: 640, w: 240, h: 5, fill: CORAL }),
    T("24 JANEIRO · 19H00", { x: 90, y: 690, w: 700, fontSize: 54, weight: 800, color: "#FFFFFF", letterSpacing: 1 }),
    T("Pátio da Fortaleza, Luanda", { x: 90, y: 770, w: 700, fontSize: 32, color: "#FFFFFFBB" }),
    R({ x: 90, y: 880, w: 470, h: 96, fill: "#FFFFFF18", radius: 48 }),
    T("Confirmar presença  →", { x: 130, y: 908, w: 400, fontSize: 30, weight: 800, color: "#FFFFFF" }),
    T("ENTRADA 5.000 Kz · DJ SET ÀS 22H", { x: 90, y: 1120, w: 900, fontSize: 24, weight: 700, letterSpacing: 3, color: "#FFFFFF88" }),
  ]),
});

/* ═══════════ 4. Frase do Dia ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000004",
  name: "Frase do Dia",
  description: "Citação centrada com assinatura manuscrita.",
  category: "Frases",
  tags: ["frase", "citacao", "inspiracao"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc(PAPER, [
    E({ x: 830, y: 80, w: 150, h: 150, fill: CORAL, opacity: 0.18 }),
    E({ x: 90, y: 830, w: 90, h: 90, fill: INDIGO, opacity: 0.2 }),
    T("“Quem planta, colhe —\nmesmo que a chuva\ndemore.”", {
      x: 110,
      y: 250,
      w: 860,
      h: 480,
      fontFamily: "Playfair Display",
      fontSize: 84,
      weight: 400,
      lineHeight: 1.18,
      align: "center",
    }),
    T("provérbio angolano", { x: 110, y: 810, w: 860, fontFamily: "Caveat", fontSize: 54, weight: 700, color: CORAL, align: "center" }),
    L({ x: 440, y: 250, w: 200, h: 3, fill: INK, opacity: 0.4 }),
    T("GUARDA ESTA FRASE", { x: 110, y: 930, w: 860, fontSize: 22, weight: 800, letterSpacing: 6, color: "#17203366", align: "center" }),
  ]),
});

/* ═══════════ 5. Produto em Destaque ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000005",
  name: "Produto em Destaque",
  description: "Foto grande, nome em tipo condensado e etiqueta de preço.",
  category: "Produtos",
  tags: ["produto", "preco", "loja"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc(CREAM, [
    ...PH({ x: 80, y: 80, w: 920, h: 560, radius: 24 }),
    T("NOVO", { x: 80, y: 690, w: 200, fontSize: 24, weight: 800, letterSpacing: 5, color: CORAL }),
    T("Panela de barro", { x: 76, y: 700, w: 640, h: 140, fontFamily: "Bebas Neue", fontSize: 92, weight: 400 }),
    T("Feita à mão em Benguela · 4L", { x: 80, y: 820, w: 520, fontSize: 30, color: "#172033AA" }),
    R({ x: 700, y: 900, w: 320, h: 130, fill: INK, radius: 12 }),
    T("12.900 Kz", { x: 710, y: 940, w: 300, fontFamily: "Bebas Neue", fontSize: 52, color: CREAM, align: "center" }),
    T("ENTREGA EM LUANDA · 24H", { x: 80, y: 1020, w: 600, fontSize: 22, weight: 800, letterSpacing: 3, color: "#17203366" }),
  ]),
});

/* ═══════════ 6. Menu da Semana ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000006",
  name: "Menu da Semana",
  description: "Lista tipo livro de caixa: prato à esquerda, preço alinhado à direita.",
  category: "Menus",
  tags: ["menu", "precos", "restaurante"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: false,
  data: doc("#FFFFFF", [
    T("MENU DA SEMANA", { x: 80, y: 96, w: 600, fontSize: 24, weight: 800, letterSpacing: 6, color: INDIGO }),
    T("Cozinha de casa", { x: 76, y: 150, w: 800, h: 140, fontFamily: "Playfair Display", fontSize: 96, weight: 700 }),
    L({ x: 80, y: 320, w: 920, h: 3, fill: INK }),
    ...[0, 1, 2, 3].map((i) => {
      const rows = [
        ["Segunda · Calulu de peixe", "4.500"],
        ["Terça · Muamba de galinha", "5.200"],
        ["Quarta · Feijão de óleo de palma", "3.800"],
        ["Quinta · Funge com kizaka", "3.200"],
      ];
      const y = 380 + i * 150;
      return [
        T(rows[i][0], { x: 80, y: y, w: 700, fontSize: 40, weight: 600 }),
        L({ x: 80, y: y + 96, w: 700, h: 1, fill: "#17203322" }),
        T(rows[i][1], { x: 800, y: y, w: 200, fontFamily: "Bebas Neue", fontSize: 56, align: "right" }),
      ];
    }).flat(),
    T("TODOS OS DIAS · 12H — 15H", { x: 80, y: 1050, w: 620, fontSize: 24, weight: 800, letterSpacing: 3, color: "#17203377" }),
    R({ x: 80, y: 1130, w: 920, h: 120, fill: PAPER, radius: 16 }),
    T("Reservas: 923 000 000", { x: 110, y: 1170, w: 600, fontSize: 32, weight: 700, color: INK }),
  ]),
});

/* ═══════════ 7. Treino da Semana ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000007",
  name: "Treino da Semana",
  description: "Bloco desportivo escuro com número grande e métricas.",
  category: "Fitness",
  tags: ["treino", "ginasio", "desporto"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc(INK, [
    E({ x: 720, y: -120, w: 460, h: 460, fill: MINT, opacity: 0.9 }),
    T("PLANO DA SEMANA", { x: 80, y: 90, w: 500, fontSize: 24, weight: 800, letterSpacing: 6, color: MINT }),
    T("03", { x: 70, y: 130, w: 600, h: 400, fontFamily: "Bebas Neue", fontSize: 320, weight: 400, color: "#FFFFFF" }),
    T("Treino de força\npara iniciantes", { x: 80, y: 470, w: 620, h: 150, fontSize: 52, weight: 800, color: "#FFFFFF", lineHeight: 1.05 }),
    ...[0, 1, 2].map((i) => {
      const stats = [
        ["3", "séries"],
        ["12", "repetições"],
        ["45", "minutos"],
      ];
      return [
        R({ x: 80 + i * 310, y: 700, w: 280, h: 180, fill: "#FFFFFF12", radius: 18 }),
        T(stats[i][0], { x: 110 + i * 310, y: 730, w: 220, fontFamily: "Bebas Neue", fontSize: 76, color: "#FFFFFF" }),
        T(stats[i][1], { x: 112 + i * 310, y: 818, w: 220, fontSize: 26, weight: 700, color: MINT }),
      ];
    }).flat(),
    T("GUARDA ESTE TREINO", { x: 80, y: 950, w: 600, fontSize: 22, weight: 800, letterSpacing: 4, color: "#FFFFFF77" }),
  ]),
});

/* ═══════════ 8. Antes e Depois ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000008",
  name: "Antes e Depois",
  description: "Comparação em dois painéis com etiquetas e seta central.",
  category: "Antes e depois",
  tags: ["comparacao", "servico", "resultado"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc("#FFFFFF", [
    T("Antes  →  Depois", { x: 80, y: 70, w: 700, h: 150, fontFamily: "Bebas Neue", fontSize: 96, weight: 400 }),
    ...PH({ x: 80, y: 220, w: 440, h: 620, radius: 18, label: "ANTES" }),
    ...PH({ x: 560, y: 220, w: 440, h: 620, radius: 18, label: "DEPOIS" }),
    R({ x: 496, y: 500, w: 88, h: 88, fill: INK, radius: 44 }),
    T("→", { x: 496, y: 516, w: 88, fontSize: 40, weight: 800, color: "#FFFFFF", align: "center" }),
    T("Transformação em 45 minutos · salão na Maianga", { x: 80, y: 890, w: 920, fontSize: 28, color: "#172033AA" }),
    T("MARCA JÁ A TUA VEZ", { x: 80, y: 960, w: 600, fontSize: 24, weight: 800, letterSpacing: 4, color: CORAL }),
  ]),
});

/* ═══════════ 9. Imóvel à Venda ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000009",
  name: "Imóvel à Venda",
  description: "Vertical com foto ampla, preço e especificações em linha.",
  category: "Imobiliário",
  tags: ["imovel", "casa", "venda"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: false,
  data: doc(PAPER, [
    ...PH({ x: 0, y: 0, w: 1080, h: 720, radius: 0, label: "FOTO DO IMÓVEL" }),
    R({ x: 60, y: 640, w: 300, h: 74, fill: "#FFFFFF", radius: 37 }),
    T("T3 · TALATONA", { x: 84, y: 660, w: 260, fontSize: 22, weight: 800, letterSpacing: 3, color: INK }),
    T("Apartamento\ncom vista para a baía", {
      x: 76,
      y: 750,
      w: 900,
      h: 200,
      fontFamily: "Playfair Display",
      fontSize: 64,
      weight: 700,
      lineHeight: 1.1,
    }),
    T("85.000.000 Kz", { x: 76, y: 1010, w: 640, fontFamily: "Bebas Neue", fontSize: 76, color: CORAL }),
    L({ x: 80, y: 1110, w: 920, h: 2, fill: "#17203322" }),
    T("3 quartos", { x: 80, y: 1140, w: 280, fontSize: 28, weight: 700 }),
    T("2 WC", { x: 400, y: 1140, w: 200, fontSize: 28, weight: 700 }),
    T("120 m²", { x: 660, y: 1140, w: 200, fontSize: 28, weight: 700 }),
    T("2 parques", { x: 860, y: 1140, w: 200, fontSize: 28, weight: 700 }),
    T("Visitas: 923 000 000 · Imobiliária Kissama", { x: 80, y: 1230, w: 900, fontSize: 26, color: "#17203388" }),
  ]),
});

/* ═══════════ 10. Beleza & Cuidado ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000010",
  name: "Beleza & Cuidado",
  description: "Suave, com serifa e manuscrita sobre janela arredondada.",
  category: "Beleza",
  tags: ["salao", "beleza", "skincare"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc("#FDF2F0", [
    E({ x: -140, y: 640, w: 420, h: 420, fill: "#FF6B4A", opacity: 0.16 }),
    T("PELE DE VELUDO", { x: 80, y: 110, w: 500, fontSize: 24, weight: 800, letterSpacing: 6, color: "#B45309" }),
    T("Rotina de\n3 passos", { x: 76, y: 160, w: 620, h: 240, fontFamily: "Playfair Display", fontSize: 104, weight: 700, lineHeight: 1.02 }),
    T("lavar · hidratar · proteger", { x: 80, y: 430, w: 740, fontFamily: "Caveat", fontSize: 42, weight: 700, color: CORAL }),
    ...PH({ x: 560, y: 480, w: 440, h: 440, radius: 220, label: "RETRATO" }),
    T("Skincare não é produto caro,\né rotina.", { x: 80, y: 610, w: 460, h: 190, fontSize: 32, weight: 600, lineHeight: 1.4, color: "#172033CC" }),
    R({ x: 80, y: 860, w: 330, h: 92, fill: "#B45309", radius: 46 }),
    T("Marcar consulta", { x: 112, y: 892, w: 280, fontSize: 28, weight: 800, color: "#FFFFFF" }),
    T("@cafecentralbeauty", { x: 80, y: 980, w: 400, fontSize: 24, weight: 700, color: "#17203377" }),
  ]),
});

/* ═══════════ 11. Turismo & Safari ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000011",
  name: "Turismo & Safari",
  description: "Vertical verde profundo com destino em tipo grande.",
  category: "Turismo",
  tags: ["turismo", "viagem", "destino", "safari"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: false,
  data: doc("#0F3D3E", [
    E({ x: 800, y: -220, w: 460, h: 460, fill: "#F5C518", opacity: 0.9 }),
    T("PARQUE NACIONAL", { x: 90, y: 130, w: 520, fontSize: 24, weight: 800, letterSpacing: 6, color: "#FFFFFFCC" }),
    T("KISSAMA", { x: 82, y: 200, w: 900, h: 230, fontFamily: "Bebas Neue", fontSize: 186, weight: 400, color: "#FFFFFF", letterSpacing: -2 }),
    T("2 dias · 1 noite · guia incluído", { x: 90, y: 460, w: 700, fontSize: 34, weight: 600, color: "#FFFFFFCC" }),
    L({ x: 90, y: 530, w: 300, h: 4, fill: "#F5C518" }),
    ...PH({ x: 90, y: 590, w: 900, h: 420, radius: 22, dark: true, label: "FOTO DA PAISAGEM" }),
    R({ x: 90, y: 1080, w: 480, h: 110, fill: "#F5C518", radius: 55 }),
    T("Reservar lugar  →", { x: 130, y: 1114, w: 420, fontSize: 32, weight: 800, color: "#0F3D3E" }),
    T("SAÍDA DE LUANDA · SÁBADO 06H00", { x: 90, y: 1250, w: 900, fontSize: 24, weight: 700, letterSpacing: 3, color: "#FFFFFF88" }),
  ]),
});

/* ═══════════ 12. Carrossel Educativo (4 páginas) ═══════════ */
{
  const cover = page(INDIGO, [
    T("GUIA RÁPIDO", { x: 80, y: 110, w: 500, fontSize: 24, weight: 800, letterSpacing: 6, color: "#FF6B4A" }),
    T("3 formas de\nguardar melhor\nos teus conteúdos", {
      x: 76,
      y: 180,
      w: 900,
      h: 500,
      fontFamily: "Bebas Neue",
      fontSize: 104,
      weight: 400,
      color: "#FFFFFF",
      lineHeight: 1.02,
    }),
    R({ x: 80, y: 820, w: 240, h: 76, fill: "#FF6B4A", radius: 38 }),
    T("Arrasta →", { x: 112, y: 846, w: 200, fontSize: 26, weight: 800, color: "#FFFFFF" }),
    T("1/4", { x: 900, y: 110, w: 100, fontSize: 26, weight: 800, color: "#FFFFFF99", align: "right" }),
  ]);
  const tip = (num, title, body, bg) =>
    page(bg, [
      T(num, { x: 76, y: 90, w: 300, h: 150, fontFamily: "Bebas Neue", fontSize: 120, color: "#FFFFFF" }),
      T(title, { x: 76, y: 260, w: 900, h: 220, fontFamily: "Bebas Neue", fontSize: 88, color: "#FFFFFF", lineHeight: 1.05 }),
      L({ x: 80, y: 520, w: 240, h: 4, fill: "#FFFFFF" }),
      T(body, { x: 80, y: 570, w: 860, h: 240, fontSize: 36, weight: 500, color: "#FFFFFFDD", lineHeight: 1.45 }),
      T(`${num.replace("0", "")}/4`, { x: 900, y: 90, w: 100, fontSize: 26, weight: 800, color: "#FFFFFF99", align: "right" }),
    ]);
  templates.push({
    id: "d0000000-0000-4000-8000-000000000012",
    name: "Carrossel Educativo",
    description: "Quatro páginas: capa com chamada e três dicas numeradas.",
    category: "Educação",
    tags: ["carrossel", "educacao", "dicas", "instagram"],
    format: "ig-carousel",
    width: 1080,
    height: 1080,
    premium: false,
    data: {
      ...cover,
      pages: [
        cover,
        tip("01", "Um tema por publicação", "Quando a ideia é só uma, o feed fica legível e a legenda escreve-se sozinha.", "#172033"),
        tip("02", "Escreve a legenda antes da arte", "A imagem serve a mensagem — não o contrário. Guarda o texto na biblioteca da marca.", "#0F766E"),
        page("#FF6B4A", [
          T("GUARDA\nESTE POST", { x: 76, y: 180, w: 800, h: 300, fontFamily: "Bebas Neue", fontSize: 150, color: "#FFFFFF", lineHeight: 0.98 }),
          T("E diz-nos qual destes passos já usas.", { x: 80, y: 620, w: 700, fontSize: 36, color: "#FFFFFFDD" }),
          T("4/4", { x: 900, y: 90, w: 100, fontSize: 26, weight: 800, color: "#FFFFFF99", align: "right" }),
        ]),
      ],
    },
  });
}

/* ═══════════ 13. Bloco Duotone (3 páginas) ═══════════ */
{
  const p1 = page("#0BC4B0", [
    E({ x: 480, y: -220, w: 700, h: 700, fill: "#0A0A0A" }),
    E({ x: -240, y: 1000, w: 340, h: 340, fill: "#1D4ED8" }),
    T("TÍTULO DO TEU\nPRÓXIMO POST", {
      x: 70,
      y: 700,
      w: 900,
      h: 240,
      fontFamily: "Bebas Neue",
      fontSize: 118,
      color: "#FFFFFF",
      lineHeight: 0.98,
    }),
    T("Subtítulo em duas linhas, curto e directo.", { x: 74, y: 950, w: 800, fontSize: 32, weight: 600, color: "#0A0A0A" }),
    T("marca.ao", { x: 74, y: 80, w: 400, fontSize: 26, weight: 800, letterSpacing: 3, color: "#0A0A0A" }),
  ]);
  const p2 = page("#1D4ED8", [
    E({ x: -220, y: -200, w: 620, h: 620, fill: "#0BC4B0" }),
    E({ x: 700, y: 700, w: 520, h: 520, fill: "#0A0A0A" }),
    T("DUAS LINHAS\nQUE EXPLICAM\nTUDO", {
      x: 70,
      y: 420,
      w: 900,
      h: 360,
      fontFamily: "Bebas Neue",
      fontSize: 124,
      color: "#FFFFFF",
      lineHeight: 0.96,
    }),
    T("Segue para o próximo slide →", { x: 74, y: 940, w: 700, fontSize: 30, weight: 700, color: "#FFFFFFCC" }),
  ]);
  const p3 = page("#0A0A0A", [
    E({ x: 620, y: -140, w: 560, h: 560, fill: "#0BC4B0" }),
    T("CHAMA\nÀ ACÇÃO", { x: 70, y: 380, w: 900, h: 280, fontFamily: "Bebas Neue", fontSize: 160, color: "#FFFFFF", lineHeight: 0.96 }),
    R({ x: 74, y: 720, w: 420, h: 100, fill: "#0BC4B0", radius: 50 }),
    T("Fala connosco", { x: 120, y: 752, w: 320, fontSize: 30, weight: 800, color: "#0A0A0A" }),
    T("@marca.ao", { x: 74, y: 900, w: 500, fontSize: 26, weight: 700, color: "#FFFFFF88" }),
  ]);
  templates.push({
    id: "d0000000-0000-4000-8000-000000000013",
    name: "Bloco Duotone",
    description: "Carrossel de três páginas com formas amplas e tipo condensado.",
    category: "Lançamentos",
    tags: ["carrossel", "duotone", "moderno", "tipo-grafico"],
    format: "ig-carousel",
    width: 1080,
    height: 1080,
    premium: false,
    data: { ...p1, pages: [p1, p2, p3] },
  });
}

/* ═══════════ 14. Quiz Envolvente (3 páginas) ═══════════ */
{
  const q = page(TEAL, [
    T("QUANTOS PAÍSES\nEXISTEM NO MUNDO?", {
      x: 70,
      y: 190,
      w: 940,
      h: 260,
      fontFamily: "Archivo",
      fontSize: 74,
      weight: 800,
      color: "#FFFFFF",
      align: "center",
      lineHeight: 1.12,
    }),
    R({ x: 150, y: 520, w: 780, h: 400, fill: "#FFFFFF", radius: 28 }),
    ...[0, 1, 2].map((i) => {
      const opts = ["186", "195", "202"];
      return [
        R({ x: 205, y: 570 + i * 120, w: 670, h: 88, fill: TEAL, radius: 44 }),
        T(opts[i], { x: 205, y: 592 + i * 120, w: 670, fontSize: 40, weight: 800, color: "#FFFFFF", align: "center" }),
      ];
    }).flat(),
    T("Responde nos comentários 👇", { x: 70, y: 980, w: 940, fontSize: 30, weight: 700, color: "#FFFFFFCC", align: "center" }),
  ]);
  const a2 = page("#115E59", [
    T("E A RESPOSTA É…", { x: 70, y: 260, w: 940, fontSize: 60, weight: 800, color: "#FFFFFF", align: "center" }),
    T("195", { x: 70, y: 380, w: 940, h: 400, fontFamily: "Bebas Neue", fontSize: 380, color: "#F5C518", align: "center" }),
    T("Reconhecidos pela ONU.\nE tu, acertaste?", { x: 170, y: 800, w: 740, h: 120, fontSize: 34, color: "#FFFFFFCC", align: "center", lineHeight: 1.4 }),
  ]);
  const a3 = page("#172033", [
    T("QUIZ CONCLUÍDO", { x: 70, y: 300, w: 940, fontSize: 34, weight: 800, letterSpacing: 6, color: "#F5C518", align: "center" }),
    T("Queres mais\nquizzes assim?", { x: 70, y: 400, w: 940, h: 280, fontFamily: "Bebas Neue", fontSize: 120, color: "#FFFFFF", align: "center", lineHeight: 0.98 }),
    R({ x: 330, y: 760, w: 420, h: 100, fill: "#F5C518", radius: 50 }),
    T("Segue o perfil", { x: 330, y: 792, w: 420, fontSize: 30, weight: 800, color: "#172033", align: "center" }),
  ]);
  templates.push({
    id: "d0000000-0000-4000-8000-000000000014",
    name: "Quiz Envolvente",
    description: "Três páginas: pergunta, opções e resposta — feito para comentários.",
    category: "Informações",
    tags: ["quiz", "engajamento", "carrossel"],
    format: "ig-carousel",
    width: 1080,
    height: 1080,
    premium: false,
    data: { ...q, pages: [q, a2, a3] },
  });
}

/* ═══════════ 15. Editorial Manuscrita ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000015",
  name: "Editorial Manuscrita",
  description: "Serifa em itálico com fita manuscrita sobre foto — estilo revista.",
  category: "Frases",
  tags: ["editorial", "serifa", "manuscrita", "carrossel"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: false,
  data: doc("#2B2118", [
    ...PH({ x: 0, y: 0, w: 1080, h: 1350, radius: 0, dark: true, label: "" }),
    T("COMO EU\nORGANIZO", {
      x: 70,
      y: 520,
      w: 940,
      h: 300,
      fontFamily: "Playfair Display",
      fontSize: 128,
      weight: 400,
      color: "#FFFFFF",
      lineHeight: 0.98,
    }),
    R({ x: 90, y: 840, w: 520, h: 88, fill: "#C8A07A", radius: 4, rotation: -1.5 }),
    T("a criação de conteúdo", { x: 110, y: 858, w: 480, fontFamily: "Caveat", fontSize: 52, weight: 700, color: "#2B2118" }),
    T("para não surtar!", { x: 90, y: 930, w: 640, h: 160, fontFamily: "Caveat", fontSize: 68, weight: 700, color: "#FFFFFF" }),
    R({ x: 90, y: 1150, w: 430, h: 76, fill: "#FFFFFF1C", radius: 38 }),
    T("↓  leia a legenda", { x: 120, y: 1170, w: 380, fontSize: 28, weight: 700, color: "#FFFFFF" }),
  ]),
});

/* ═══════════ 16. Post de Autor (2 páginas) ═══════════ */
{
  const card = (caption, imageTop) =>
    page("#FFFFFF", [
      ...(imageTop ? PH({ x: 0, y: 0, w: 1080, h: 620, radius: 0, label: "TUA FOTO" }) : []),
      E({ x: 70, y: 700, w: 96, h: 96, fill: "#E5E7EB" }),
      T("Helena Pereira", { x: 190, y: 706, w: 400, fontSize: 30, weight: 800 }),
      T("@grandesite · há 2 horas", { x: 190, y: 748, w: 400, fontSize: 24, color: "#17203377" }),
      T(caption, {
        x: 70,
        y: 830,
        w: 940,
        h: 220,
        fontSize: 40,
        weight: 600,
        lineHeight: 1.35,
        color: "#172033DD",
      }),
      T("♡   ⌕   ➤", { x: 70, y: 1070, w: 400, fontSize: 34, color: "#172033AA" }),
    ]);
  const c1 = card("Skincare não é só produto caro, é rotina! Lavar, hidratar e proteger já muda tudo.", true);
  const c2 = card("Autocuidado é o melhor de todos os investimentos! Nada pode comprar a sua paz de espírito.", false);
  templates.push({
    id: "d0000000-0000-4000-8000-000000000016",
    name: "Post de Autor",
    description: "Duas páginas em formato de cartão de perfil, com legenda em destaque.",
    category: "Testemunhos",
    tags: ["carrossel", "citacao", "perfil", "instagram"],
    format: "ig-carousel",
    width: 1080,
    height: 1080,
    premium: false,
    data: { ...c1, pages: [c1, c2] },
  });
}

/* ═══════════ 17. Colagem Polaroid ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000017",
  name: "Colagem Polaroid",
  description: "Duas fotos inclinadas em molduras brancas sobre fundo pastel.",
  category: "Datas comemorativas",
  tags: ["colagem", "polaroid", "familia", "mae"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc("#F6DCCB", [
    R({ x: 60, y: 90, w: 380, h: 440, fill: "#FFFFFF", radius: 6, rotation: -7 }),
    ...PH({ x: 80, y: 110, w: 340, h: 340, radius: 2, label: "FOTO 1" }),
    R({ x: 40, y: 600, w: 380, h: 440, fill: "#FFFFFF", radius: 6, rotation: 6 }),
    ...PH({ x: 60, y: 620, w: 340, h: 340, radius: 2, label: "FOTO 2" }),
    T("DÁ CINCO MÃE!", { x: 520, y: 260, w: 480, fontSize: 26, weight: 800, letterSpacing: 5, color: "#7C2D12", align: "center" }),
    T("Dia da\nMãe", { x: 500, y: 330, w: 520, h: 300, fontFamily: "Playfair Display", fontSize: 118, weight: 700, color: "#3F2318", align: "center", lineHeight: 0.96 }),
    T("No meu coração\nsomos inseparáveis", { x: 520, y: 680, w: 480, h: 200, fontFamily: "Caveat", fontSize: 52, weight: 700, color: "#7C2D12", align: "center", lineHeight: 1.15 }),
    T("· · ·", { x: 520, y: 900, w: 480, fontSize: 40, color: "#7C2D1288", align: "center" }),
  ]),
});

/* ═══════════ 18. Anúncio de Vídeo ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000018",
  name: "Anúncio de Vídeo",
  description: "Capa escura com energia de streaming e chamada para ver.",
  category: "Lançamentos",
  tags: ["video", "youtube", "streaming", "anuncio"],
  format: "ig-square",
  width: 1080,
  height: 1080,
  premium: false,
  data: doc("#2B0B4E", [
    E({ x: 640, y: 620, w: 560, h: 560, fill: "#E11D48", opacity: 0.55 }),
    E({ x: -200, y: -200, w: 520, h: 520, fill: "#7C3AED", opacity: 0.7 }),
    ...PH({ x: 0, y: 0, w: 1080, h: 1080, radius: 0, dark: true, label: "" }),
    T("NOVO VÍDEO!", { x: 70, y: 340, w: 940, fontSize: 40, weight: 800, letterSpacing: 6, color: "#FB7185", align: "center" }),
    T("ESTRATÉGIAS\nDE JOGO", { x: 70, y: 480, w: 940, h: 320, fontFamily: "Bebas Neue", fontSize: 132, color: "#FFFFFF", align: "center", lineHeight: 0.94 }),
    T("»»", { x: 70, y: 800, w: 940, fontSize: 64, weight: 800, color: "#FFFFFF", align: "center" }),
    T("youtube.com/@oteucanal", { x: 70, y: 940, w: 940, fontSize: 24, weight: 700, color: "#FFFFFFAA", align: "center" }),
  ]),
});

/* ═══════════ 19. Editorial Quem Sou Eu ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000019",
  name: "Editorial Quem Sou Eu",
  description: "Retrato editorial com tipo amarelo grande e convite a arrastar.",
  category: "Frases",
  tags: ["editorial", "moda", "apresentacao"],
  format: "ig-portrait",
  width: 1080,
  height: 1350,
  premium: true,
  data: doc("#D8D2C4", [
    ...PH({ x: 0, y: 0, w: 1080, h: 1350, radius: 0, label: "" }),
    T("Quem sou eu?", { x: 40, y: 940, w: 1000, h: 220, fontFamily: "Playfair Display", fontSize: 150, weight: 400, color: YELLOW, align: "center" }),
    T("Juliana\nSilva", { x: 60, y: 1200, w: 300, h: 110, fontSize: 28, weight: 700, color: YELLOW, lineHeight: 1.2 }),
    T("Arrasta\npro lado!", { x: 760, y: 1200, w: 260, h: 110, fontSize: 28, weight: 700, color: YELLOW, align: "right", lineHeight: 1.2 }),
    T("✧", { x: 120, y: 620, w: 100, fontSize: 56, color: "#FFFFFF", opacity: 0.9 }),
    T("✧", { x: 860, y: 780, w: 100, fontSize: 40, color: "#FFFFFF", opacity: 0.85 }),
  ]),
});

/* ═══════════ 20. Carrossel de Vendas (4 páginas) ═══════════ */
{
  const s1 = page("#172033", [
    E({ x: 700, y: -160, w: 520, h: 520, fill: CORAL }),
    T("OFERTA DE DEZEMBRO", { x: 80, y: 140, w: 600, fontSize: 24, weight: 800, letterSpacing: 6, color: CORAL }),
    T("O TEU SALÃO\nMERECE\nFILA.", { x: 74, y: 210, w: 940, h: 430, fontFamily: "Bebas Neue", fontSize: 128, color: "#FFFFFF", lineHeight: 0.92 }),
    T("Arrasta para ver como →", { x: 80, y: 880, w: 700, fontSize: 30, weight: 700, color: "#FFFFFFCC" }),
    T("1/4", { x: 900, y: 140, w: 100, fontSize: 26, weight: 800, color: "#FFFFFF88", align: "right" }),
  ]);
  const s2 = page(PAPER, [
    T("O PROBLEMA", { x: 80, y: 120, w: 500, fontSize: 24, weight: 800, letterSpacing: 6, color: CORAL }),
    T("Publicar sem plano\né trabalhar duas vezes.", { x: 76, y: 190, w: 920, h: 260, fontFamily: "Playfair Display", fontSize: 76, weight: 700, lineHeight: 1.12 }),
    T("Sem calendário, a inspiração manda — e ela falta nos dias de maior movimento.", { x: 80, y: 500, w: 780, h: 140, fontSize: 34, color: "#172033BB", lineHeight: 1.45 }),
    T("2/4", { x: 900, y: 120, w: 100, fontSize: 26, weight: 800, color: "#17203366", align: "right" }),
  ]);
  const s3 = page("#FFFFFF", [
    T("A SOLUÇÃO", { x: 80, y: 120, w: 500, fontSize: 24, weight: 800, letterSpacing: 6, color: INDIGO }),
    ...[0, 1, 2].map((i) => {
      const items = [
        ["01", "Calendário semanal"],
        ["02", "Templates com a tua marca"],
        ["03", "Exportar em 1 clique"],
      ];
      return [
        R({ x: 80, y: 220 + i * 220, w: 920, h: 180, fill: PAPER, radius: 18 }),
        T(items[i][0], { x: 110, y: 260 + i * 220, w: 120, fontFamily: "Bebas Neue", fontSize: 64, color: INDIGO }),
        T(items[i][1], { x: 250, y: 290 + i * 220, w: 700, fontSize: 36, weight: 700 }),
      ];
    }).flat(),
    T("3/4", { x: 900, y: 120, w: 100, fontSize: 26, weight: 800, color: "#17203366", align: "right" }),
  ]);
  const s4 = page(CORAL, [
    T("COMEÇA HOJE", { x: 80, y: 200, w: 900, fontSize: 30, weight: 800, letterSpacing: 6, color: "#FFFFFFCC", align: "center" }),
    T("Plano Pro\n3.900 Kz/mês", { x: 70, y: 280, w: 940, h: 320, fontFamily: "Bebas Neue", fontSize: 128, color: "#FFFFFF", align: "center", lineHeight: 0.96 }),
    R({ x: 340, y: 680, w: 400, h: 100, fill: "#FFFFFF", radius: 50 }),
    T("Assinar agora", { x: 340, y: 712, w: 400, fontSize: 30, weight: 800, color: CORAL, align: "center" }),
    T("4/4", { x: 900, y: 120, w: 100, fontSize: 26, weight: 800, color: "#FFFFFF99", align: "right" }),
  ]);
  templates.push({
    id: "d0000000-0000-4000-8000-000000000020",
    name: "Carrossel de Vendas",
    description: "Quatro páginas: gancho, problema, solução e chamada para assinar.",
    category: "Promoções",
    tags: ["carrossel", "vendas", "oferta", "conversao"],
    format: "ig-carousel",
    width: 1080,
    height: 1080,
    premium: false,
    data: { ...s1, pages: [s1, s2, s3, s4] },
  });
}

/* ═══════════ 21. Story Apresentação ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000021",
  name: "Story Apresentação",
  description: "Story vertical com chamada, seta e etiqueta de ligação.",
  category: "Novidades",
  tags: ["story", "vertical", "apresentacao"],
  format: "ig-story",
  width: 1080,
  height: 1920,
  premium: false,
  data: doc(INDIGO, [
    E({ x: 560, y: -240, w: 760, h: 760, fill: CORAL }),
    T("NOVO POR AQUI", { x: 90, y: 240, w: 600, fontSize: 26, weight: 800, letterSpacing: 6, color: "#FFFFFFCC" }),
    T("Somos a\nAngoSocial", { x: 84, y: 320, w: 940, h: 430, fontFamily: "Bebas Neue", fontSize: 138, color: "#FFFFFF", lineHeight: 0.94 }),
    T("Templates, calendário e marca\nnum só sítio — em português.", { x: 90, y: 780, w: 780, h: 160, fontSize: 40, color: "#FFFFFFDD", lineHeight: 1.4 }),
    ...PH({ x: 90, y: 1000, w: 900, h: 520, radius: 24, dark: true, label: "TUA FOTO / VÍDEO" }),
    R({ x: 90, y: 1600, w: 900, h: 110, fill: "#FFFFFF", radius: 55 }),
    T("Toca para saber mais  →", { x: 90, y: 1636, w: 900, fontSize: 34, weight: 800, color: INDIGO, align: "center" }),
    T("@angosocial.ao", { x: 90, y: 1780, w: 900, fontSize: 26, weight: 700, color: "#FFFFFFB0", align: "center" }),
  ]),
});

/* ═══════════ 22. Capa de Reel ═══════════ */
templates.push({
  id: "d0000000-0000-4000-8000-000000000022",
  name: "Capa de Reel",
  description: "Capa vertical de reel com tipo gigante e ícone de reprodução.",
  category: "Lançamentos",
  tags: ["reel", "video", "capa", "vertical"],
  format: "ig-reel",
  width: 1080,
  height: 1920,
  premium: false,
  data: doc("#0A0A0A", [
    ...PH({ x: 0, y: 0, w: 1080, h: 1920, radius: 0, dark: true, label: "" }),
    E({ x: 420, y: 780, w: 240, h: 240, fill: "#FFFFFF", opacity: 0.92 }),
    T("▶", { x: 420, y: 840, w: 240, fontSize: 110, color: "#0A0A0A", align: "center" }),
    T("ANTES DE\nPUBLICAR", { x: 60, y: 1120, w: 960, h: 310, fontFamily: "Bebas Neue", fontSize: 130, color: "#FFFFFF", align: "center", lineHeight: 0.94 }),
    T("vê isto", { x: 60, y: 1440, w: 960, fontFamily: "Caveat", fontSize: 80, weight: 700, color: YELLOW, align: "center" }),
    T("PARTE 1 · 60 SEGUNDOS", { x: 60, y: 1700, w: 960, fontSize: 24, weight: 800, letterSpacing: 5, color: "#FFFFFF99", align: "center" }),
  ]),
});

/* ——— envio ——— */
const res = await fetch(`${URL_BASE}/rest/v1/templates?on_conflict=id`, {
  method: "POST",
  headers: {
    apikey: KEY,
    Authorization: `Bearer ${KEY}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=minimal",
  },
  body: JSON.stringify(
    templates.map((t) => ({
      ...t,
      owner_id: null,
      active: true,
      preview_url: null,
    }))
  ),
});

console.log("upsert:", res.status, res.statusText);
if (!res.ok) console.log((await res.text()).slice(0, 800));
else console.log(`templates enviados: ${templates.length}`);
