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
 *
 * Duas categorias: `decor` (decorações desenhadas para esta biblioteca)
 * e `social` (logótipos de redes sociais, com a cor da marca como cor
 * predefinida ao inserir; o utilizador pode mudar a cor como nos
 * restantes elementos). Os logótipos sociais seguem as formas oficiais
 * publicadas pelo projecto `simple-icons` (CC0-1.0).
 *
 * Nota sobre furos (ex.: anel do relógio, argola da tesoura): com a
 * regra de preenchimento *nonzero* do SVG/canvas, o furo tem de ser um
 * sub-traçado do MESMO `path`, descrito no sentido inverso ao da forma
 * exterior. Formas sem furos podem ser vários `paths` (a união dos
 * preenchimentos é o desenho final).
 */
export interface GraphicDef {
  id: string;
  label: string;
  paths: string[];
  category: "decor" | "social";
  /** Cor sugerida ao inserir (marca, nas redes sociais). */
  defaultFill?: string;
  /** Palavras extra para a pesquisa da biblioteca (sem acentos). */
  keywords?: string[];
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

/** Explosão genérica noutro centro/tamanho (ex.: medalha da fita). */
function burstAt(cx: number, cy: number, rOut: number, rIn: number, points: number): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    pts.push(pt(cx, cy, i % 2 === 0 ? rOut : rIn, -90 + (i * 180) / points));
  }
  return polygonPath(pts);
}

/** Círculo no sentido directo (anti-horário no ecrã). */
function circlePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
}

/** Círculo no sentido inverso — para furar uma forma directa (nonzero). */
function holeCirclePath(cx: number, cy: number, r: number): string {
  return `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0`;
}

/** Rectângulo no sentido inverso (anti-horário) — furo para formas directas. */
function holeRectPath(x: number, y: number, w: number, h: number): string {
  return `M${x} ${y + h}h${w}V${y}H${x}z`;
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
  // ——— Decorações (originais da ronda 5) ———
  { id: "estrela", label: "Estrela", category: "decor", keywords: ["estrela", "favorito", "destaque"], paths: ["M12 2l2.9 6.3 6.9.6-5.2 4.6 1.5 6.8L12 16.9 5.9 20.3l1.5-6.8L2.2 8.9l6.9-.6z"] },
  { id: "coracao", label: "Coração", category: "decor", keywords: ["coracao", "amor", "gostar", "like"], paths: ["M12 21s-7.5-4.6-9.8-9.2C.6 8.6 2.6 5 6 5c2 0 3.4 1.1 6 3.2C14.6 6.1 16 5 18 5c3.4 0 5.4 3.6 3.8 6.8C19.5 16.4 12 21 12 21z"] },
  { id: "raio", label: "Raio", category: "decor", keywords: ["raio", "energia", "relampago", "rapido"], paths: ["M13 2L4.5 13.5H11L10 22l8.5-11.5H12z"] },
  { id: "explosao", label: "Explosão", category: "decor", keywords: ["explosao", "promocao", "novidade", "uau", "wow"], paths: [burstPath()] },
  { id: "brilho", label: "Brilho", category: "decor", keywords: ["brilho", "sparkle", "shine"], paths: ["M12 1.5c1 6.2 3.6 9.5 9.5 10.5-5.9 1-8.5 4.3-9.5 10.5-1-6.2-3.6-9.5-9.5-10.5C8.4 11 11 7.7 12 1.5z"] },
  { id: "seta", label: "Seta", category: "decor", keywords: ["seta", "direcao", "direita", "proximo"], paths: ["M2.5 10.5h11V5l8 7-8 7v-5.5h-11z"] },
  { id: "coroa", label: "Coroa", category: "decor", keywords: ["coroa", "rei", "rainha", "vip", "premium"], paths: ["M3 8l4.2 3.6L12 4.8l4.8 6.8L21 8l-1.6 9.2H4.6z", "M4.6 19h14.8v2.4H4.6z"] },
  { id: "sol", label: "Sol", category: "decor", keywords: ["sol", "verao", "calor", "dia"], paths: sunPaths() },
  { id: "lua", label: "Lua", category: "decor", keywords: ["lua", "noite", "dormir"], paths: ["M20.5 14.2A8.7 8.7 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7z"] },
  { id: "flor", label: "Flor", category: "decor", keywords: ["flor", "natureza", "primavera", "jardim"], paths: flowerPaths() },
  { id: "nuvem", label: "Nuvem", category: "decor", keywords: ["nuvem", "ceu", "chuva", "tempo"], paths: cloudPaths() },
  { id: "balao", label: "Balão de fala", category: "decor", keywords: ["balao", "conversa", "chat", "mensagem", "comentario"], paths: ["M5 3h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7.5L6 19.5V15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"] },
  { id: "diamante", label: "Diamante", category: "decor", keywords: ["diamante", "luxo", "premium", "joia"], paths: ["M7 3h10l4 6-9 12L3 9z"] },
  { id: "escudo", label: "Escudo", category: "decor", keywords: ["escudo", "seguranca", "protecao", "confianca"], paths: ["M12 2.5l7.5 3v6c0 4.8-3.2 8.4-7.5 10-4.3-1.6-7.5-5.2-7.5-10v-6z"] },
  { id: "cruz", label: "Cruz", category: "decor", keywords: ["cruz", "igreja", "fe", "saude"], paths: ["M9.5 3h5v6.5H21v5h-6.5V21h-5v-6.5H3v-5h6.5z"] },
  { id: "folha", label: "Folha", category: "decor", keywords: ["folha", "natureza", "verde", "eco"], paths: ["M19 4C10 4 4 10 4 19c9 0 15-6 15-15z"] },

  // ——— Decorações novas (ronda 6) ———
  { id: "pin", label: "Localização", category: "decor", keywords: ["pin", "localizacao", "mapa", "endereco", "onde", "gps"], paths: ["M12 1.8C7.5 1.8 5.2 4.8 5.2 8.6c0 5.4 6.8 13.6 6.8 13.6 0 0 6.8-8.6 6.8-13.6 0-3.8-2.3-6.8-6.8-6.8z" + holeCirclePath(12, 8.6, 2.6)] },
  { id: "sino", label: "Sino", category: "decor", keywords: ["sino", "aviso", "notificacao", "novidade", "alerta"], paths: ["M10.5 1.2h3V4h-3z", "M12 3.2c.8 0 1.5.7 1.5 1.5v.5c3.4.5 5.5 3 5.5 6.8v4.3l1.7 1.7c.4.4.1 1-.5 1H3.8c-.6 0-.9-.6-.5-1l1.7-1.7V12c0-3.8 2.1-6.3 5.5-6.8v-.5c0-.8.7-1.5 1.5-1.5z", circlePath(12, 20.6, 2)] },
  { id: "relogio", label: "Relógio", category: "decor", keywords: ["relogio", "hora", "tempo", "horario", "aberto"], paths: [circlePath(12, 12, 9.5) + holeCirclePath(12, 12, 7.1), "M11 5.6h2V12h-2z", "M12 11h6.4v2H12z", circlePath(12, 12, 1.7)] },
  { id: "microfone", label: "Microfone", category: "decor", keywords: ["microfone", "podcast", "voz", "audio", "cantar", "mic"], paths: ["M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3z", "M5 10.2a7 7 0 0 0 14 0h-2.2a4.8 4.8 0 0 1-9.6 0z", "M11 16.6h2v3.2h-2z", "M7.5 19.8h9v2h-9z"] },
  { id: "camera", label: "Câmara", category: "decor", keywords: ["camera", "foto", "fotografia", "imagem"], paths: ["M3.5 7.5h1.8l1.6-2.7a1 1 0 0 1 .9-.5h8.4c.4 0 .7.2.9.5l1.6 2.7h1.8a2 2 0 0 1 2 2V19a2 2 0 0 1-2 2h-17a2 2 0 0 1-2-2V9.5a2 2 0 0 1 2-2z" + circlePath(12, 13.8, 2.4) + circlePath(18.2, 10.3, 0.95)] },
  { id: "telemovel", label: "Telemóvel", category: "decor", keywords: ["telemovel", "telefone", "celular", "contacto", "numero", "smartphone"], paths: ["M7 2.5h10a2 2 0 0 1 2 2v15a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-15a2 2 0 0 1 2-2z" + holeRectPath(10, 4.7, 4, 1.2) + circlePath(12, 17.7, 1.25)] },
  { id: "email", label: "Email", category: "decor", keywords: ["email", "mail", "carta", "contacto", "mensagem", "envelope"], paths: ["M5.5 4h13A1.5 1.5 0 0 1 20 5.5v13A1.5 1.5 0 0 1 18.5 20h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4z" + "M5.2 6.4v2.1L12 13.9l6.8-5.4V6.4L12 11.6z"] },
  { id: "presente", label: "Presente", category: "decor", keywords: ["presente", "oferta", "aniversario", "brinde", "promocao"], paths: ["M11 7.5C8.6 7.5 6 6.4 5.2 4.6 4.5 3 5.6 1.4 7.4 1.6c1.9.2 3.1 2 3.6 4.3.1.5.1 1 0 1.6z", "M13 7.5c2.4 0 5-1.1 5.8-2.9.7-1.6-.4-3.2-2.2-3-1.9.2-3.1 2-3.6 4.3-.1.5-.1 1 0 1.6z", circlePath(12, 7.2, 1.25), "M4 8h16a1 1 0 0 1 1 1v1.5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM5.5 11.5h13V20a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2z" + holeRectPath(11, 7.6, 2, 14.6)] },
  { id: "cadeado", label: "Cadeado", category: "decor", keywords: ["cadeado", "seguranca", "privado", "senha", "fecho"], paths: ["M7 11.5V7a5 5 0 0 1 10 0v4.5h-2.6V7a2.4 2.4 0 0 0-4.8 0v4.5z", "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z" + circlePath(12, 15.1, 1.7) + "M11.1 16.4l-.7 3.1h3.2l-.7-3.1z"] },
  { id: "chave", label: "Chave", category: "decor", keywords: ["chave", "seguranca", "acesso", "senha"], paths: [circlePath(12, 6.3, 4.2) + holeCirclePath(12, 6.3, 2.1), "M10.9 9.5h2.2V21h-2.2z", "M13.1 14.5h3.6v2.1h-3.6z", "M13.1 18h3v2.1h-3z"] },
  { id: "play", label: "Play", category: "decor", keywords: ["play", "video", "assistir", "reproduzir", "botao"], paths: [circlePath(12, 12, 9.5) + holeCirclePath(12, 12, 6.9), "M10.3 8.7l6.6 3.3-6.6 3.3z"] },
  { id: "etiqueta", label: "Etiqueta", category: "decor", keywords: ["etiqueta", "preco", "promocao", "desconto", "oferta"], paths: ["M5 6h10l6 6-6 6H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" + circlePath(7.6, 12, 1.7)] },
  { id: "percentagem", label: "Percentagem", category: "decor", keywords: ["percentagem", "desconto", "promocao", "liquidacao", "saldo"], paths: [circlePath(7.6, 7.4, 2.7), circlePath(16.4, 16.6, 2.7), polygonPath([[5.2, 18.8], [16.2, 4.2], [18.8, 5.2], [7.8, 19.8]])] },
  { id: "fita", label: "Fita prémio", category: "decor", keywords: ["fita", "premio", "medalha", "vencedor", "qualidade", "promocao"], paths: [burstAt(12, 9.6, 8.4, 6.6, 12), polygonPath([[8.4, 15], [11.5, 15.8], [10.4, 22.4], [8.5, 20.7], [6.6, 22.2]]), polygonPath([[15.6, 15], [12.5, 15.8], [13.6, 22.4], [15.5, 20.7], [17.4, 22.2]])] },
  { id: "alerta", label: "Atenção", category: "decor", keywords: ["alerta", "atencao", "aviso", "importante", "perigo"], paths: ["M12 3c.8 0 1.6.4 2 1.2l8 15.3c.5 1-.2 2-1.3 2H3.3c-1.1 0-1.8-1-1.3-2l8-15.3C10.4 3.4 11.2 3 12 3z" + holeRectPath(11, 9.3, 2, 5.1) + circlePath(12, 17.4, 1.25)] },
  { id: "musica", label: "Música", category: "decor", keywords: ["musica", "nota", "som", "audio", "festa"], paths: ["M4.5 18.2a3.1 2.3 0 1 0 6.2 0a3.1 2.3 0 1 0-6.2 0z", "M14.3 16.4a3.1 2.3 0 1 0 6.2 0a3.1 2.3 0 1 0-6.2 0z", "M10.1 18.2V5.8h1.9v12.4z", "M19.9 16.4V4h1.9v12.4z", polygonPath([[10, 5.8], [21.8, 4], [21.8, 7.6], [10, 9.4]])] },
  { id: "cafe", label: "Café", category: "decor", keywords: ["cafe", "chavena", "cha", "pastelaria", "espresso"], paths: [circlePath(7.8, 5.2, 1.05), circlePath(11.2, 3.6, 1.35), circlePath(14.6, 5.4, 0.95), "M4 9.5h13.5v5a5.5 5.5 0 0 1-5.5 5.5H9.5A5.5 5.5 0 0 1 4 14.5z", "M17.5 11h1a3.8 3.8 0 0 1 0 7.6h-1.2v-2.4h1.2a1.4 1.4 0 0 0 0-2.8h-1z", "M3.5 20.9h17a1 1 0 0 1 1 1v.3a1 1 0 0 1-1 1h-17a1 1 0 0 1-1-1v-.3a1 1 0 0 1 1-1z"] },
  { id: "aviao", label: "Avião", category: "decor", keywords: ["aviao", "viagem", "voo", "papel", "enviar"], paths: ["M21.9 2.6L2.6 11.2l6.6 2.4 2.7 7.8zM9.2 13.6l2.7 7.8L13.4 15z"] },
  { id: "carrinho", label: "Carrinho", category: "decor", keywords: ["carrinho", "compras", "loja", "vender", "encomenda"], paths: ["M6.5 6.5h15l-1.2 8.5a2 2 0 0 1-2 1.7H9.7a2 2 0 0 1-2-1.7z" + holeRectPath(9.4, 8.4, 1.4, 5.2) + holeRectPath(12.9, 8.4, 1.4, 5.2) + holeRectPath(16.4, 8.4, 1.4, 5.2), polygonPath([[2.5, 3.8], [6.8, 3.8], [7.6, 6.4], [3.3, 6.4]]), "M9 16.7h2v1.8H9z", "M17.4 16.7h2v1.8h-2z", circlePath(10, 20.2, 1.9), circlePath(18.4, 20.2, 1.9)] },
  { id: "tesoura", label: "Tesoura", category: "decor", keywords: ["tesoura", "cabelo", "salao", "beleza", "barbeiro", "corte"], paths: [polygonPath([[10.8, 10.8], [20.6, 2.6], [21.6, 4.4], [13, 12.6]]), polygonPath([[13.2, 10.8], [3.4, 2.6], [2.4, 4.4], [11, 12.6]]), polygonPath([[11.2, 12.2], [8.4, 15.9], [10.2, 17.2], [12.8, 13.4]]), polygonPath([[12.8, 12.2], [15.6, 15.9], [13.8, 17.2], [11.2, 13.4]]), circlePath(7.2, 18.6, 3.1) + holeCirclePath(7.2, 18.6, 1.5), circlePath(16.8, 18.6, 3.1) + holeCirclePath(16.8, 18.6, 1.5)] },

  // ——— Redes sociais (ronda 6) ———
    { id: "instagram", label: "Instagram", category: "social", defaultFill: "#FF0069", keywords: ["insta", "foto", "stories", "reels"], paths: ["M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077"] },
  { id: "facebook", label: "Facebook", category: "social", defaultFill: "#0866FF", keywords: ["face", "fb", "meta"], paths: ["M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z"] },
  { id: "messenger", label: "Messenger", category: "social", defaultFill: "#0866FF", keywords: ["mensagem", "chat", "meta"], paths: ["M12 0C5.24 0 0 4.952 0 11.64c0 3.499 1.434 6.521 3.769 8.61a.96.96 0 0 1 .323.683l.065 2.135a.96.96 0 0 0 1.347.85l2.381-1.053a.96.96 0 0 1 .641-.046A13 13 0 0 0 12 23.28c6.76 0 12-4.952 12-11.64S18.76 0 12 0m6.806 7.44c.522-.03.971.567.63 1.094l-4.178 6.457a.707.707 0 0 1-.977.208l-3.87-2.504a.44.44 0 0 0-.49.007l-4.363 3.01c-.637.438-1.415-.317-.995-.966l4.179-6.457a.706.706 0 0 1 .977-.21l3.87 2.505c.15.097.344.094.491-.007l4.362-3.008a.7.7 0 0 1 .364-.13"] },
  { id: "whatsapp", label: "WhatsApp", category: "social", defaultFill: "#25D366", keywords: ["whats", "zap", "mensagem", "chat", "telefone"], paths: ["M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"] },
  { id: "tiktok", label: "TikTok", category: "social", defaultFill: "#000000", keywords: ["tik", "video", "danca", "musica"], paths: ["M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"] },
  { id: "youtube", label: "YouTube", category: "social", defaultFill: "#FF0000", keywords: ["yt", "video", "canal"], paths: ["M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"] },
  { id: "x", label: "X", category: "social", defaultFill: "#000000", keywords: ["twitter", "tweet"], paths: ["M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"] },
  { id: "linkedin", label: "LinkedIn", category: "social", defaultFill: "#0A66C2", keywords: ["in", "trabalho", "emprego", "profissional", "negocios"], paths: ["M5.4 3.8h2.2a1 1 0 0 1 1 1v1.6a1 1 0 0 1-1 1H5.4a1 1 0 0 1-1-1V4.8a1 1 0 0 1 1-1zM4.4 9.2h3.6V21H4.4zM10.2 21V9.2h3.4v1.7c.8-1.3 2.1-2 3.8-2 2.8 0 4.6 1.9 4.6 5.5V21h-3.6v-6c0-1.8-.7-2.9-2.2-2.9-1.5 0-2.4 1-2.4 2.9v6z"] },
  { id: "telegram", label: "Telegram", category: "social", defaultFill: "#26A5E4", keywords: ["mensagem", "canal", "chat"], paths: ["M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"] },
  { id: "pinterest", label: "Pinterest", category: "social", defaultFill: "#BD081C", keywords: ["pin", "inspiracao", "ideias", "fotos"], paths: ["M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z"] },
  { id: "snapchat", label: "Snapchat", category: "social", defaultFill: "#FFFC00", keywords: ["snap", "fantasma", "mensagem"], paths: ["M12.206.793c.99 0 4.347.276 5.93 3.821.529 1.193.403 3.219.299 4.847l-.003.06c-.012.18-.022.345-.03.51.075.045.203.09.401.09.3-.016.659-.12 1.033-.301.165-.088.344-.104.464-.104.182 0 .359.029.509.09.45.149.734.479.734.838.015.449-.39.839-1.213 1.168-.089.029-.209.075-.344.119-.45.135-1.139.36-1.333.81-.09.224-.061.524.12.868l.015.015c.06.136 1.526 3.475 4.791 4.014.255.044.435.27.42.509 0 .075-.015.149-.045.225-.24.569-1.273.988-3.146 1.271-.059.091-.12.375-.164.57-.029.179-.074.36-.134.553-.076.271-.27.405-.555.405h-.03c-.135 0-.313-.031-.538-.074-.36-.075-.765-.135-1.273-.135-.3 0-.599.015-.913.074-.6.104-1.123.464-1.723.884-.853.599-1.826 1.288-3.294 1.288-.06 0-.119-.015-.18-.015h-.149c-1.468 0-2.427-.675-3.279-1.288-.599-.42-1.107-.779-1.707-.884-.314-.045-.629-.074-.928-.074-.54 0-.958.089-1.272.149-.211.043-.391.074-.54.074-.374 0-.523-.224-.583-.42-.061-.192-.09-.389-.135-.567-.046-.181-.105-.494-.166-.57-1.918-.222-2.95-.642-3.189-1.226-.031-.063-.052-.15-.055-.225-.015-.243.165-.465.42-.509 3.264-.54 4.73-3.879 4.791-4.02l.016-.029c.18-.345.224-.645.119-.869-.195-.434-.884-.658-1.332-.809-.121-.029-.24-.074-.346-.119-1.107-.435-1.257-.93-1.197-1.273.09-.479.674-.793 1.168-.793.146 0 .27.029.383.074.42.194.789.3 1.104.3.234 0 .384-.06.465-.105l-.046-.569c-.098-1.626-.225-3.651.307-4.837C7.392 1.077 10.739.807 11.727.807l.419-.015h.06z"] },
  { id: "threads", label: "Threads", category: "social", defaultFill: "#000000", keywords: ["meta", "post"], paths: ["M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"] },
  { id: "discord", label: "Discord", category: "social", defaultFill: "#5865F2", keywords: ["gaming", "jogos", "comunidade"], paths: ["M20.317 4.3698a19.7913 19.7913 0 00-4.8851-1.5152.0741.0741 0 00-.0785.0371c-.211.3753-.4447.8648-.6083 1.2495-1.8447-.2762-3.68-.2762-5.4868 0-.1636-.3933-.4058-.8742-.6177-1.2495a.077.077 0 00-.0785-.037 19.7363 19.7363 0 00-4.8852 1.515.0699.0699 0 00-.0321.0277C.5334 9.0458-.319 13.5799.0992 18.0578a.0824.0824 0 00.0312.0561c2.0528 1.5076 4.0413 2.4228 5.9929 3.0294a.0777.0777 0 00.0842-.0276c.4616-.6304.8731-1.2952 1.226-1.9942a.076.076 0 00-.0416-.1057c-.6528-.2476-1.2743-.5495-1.8722-.8923a.077.077 0 01-.0076-.1277c.1258-.0943.2517-.1923.3718-.2914a.0743.0743 0 01.0776-.0105c3.9278 1.7933 8.18 1.7933 12.0614 0a.0739.0739 0 01.0785.0095c.1202.099.246.1981.3728.2924a.077.077 0 01-.0066.1276 12.2986 12.2986 0 01-1.873.8914.0766.0766 0 00-.0407.1067c.3604.698.7719 1.3628 1.225 1.9932a.076.076 0 00.0842.0286c1.961-.6067 3.9495-1.5219 6.0023-3.0294a.077.077 0 00.0313-.0552c.5004-5.177-.8382-9.6739-3.5485-13.6604a.061.061 0 00-.0312-.0286zM8.02 15.3312c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9555-2.4189 2.157-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.9555 2.4189-2.1569 2.4189zm7.9748 0c-1.1825 0-2.1569-1.0857-2.1569-2.419 0-1.3332.9554-2.4189 2.1569-2.4189 1.2108 0 2.1757 1.0952 2.1568 2.419 0 1.3332-.946 2.4189-2.1568 2.4189Z"] },
  { id: "twitch", label: "Twitch", category: "social", defaultFill: "#9146FF", keywords: ["stream", "live", "gaming", "jogos"], paths: ["M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z"] },
  { id: "bluesky", label: "Bluesky", category: "social", defaultFill: "#1185FE", keywords: ["sky", "ceu", "twitter"], paths: ["M5.202 2.857C7.954 4.922 10.913 9.11 12 11.358c1.087-2.247 4.046-6.436 6.798-8.501C20.783 1.366 24 .213 24 3.883c0 .732-.42 6.156-.667 7.037-.856 3.061-3.978 3.842-6.755 3.37 4.854.826 6.089 3.562 3.422 6.299-5.065 5.196-7.28-1.304-7.847-2.97-.104-.305-.152-.448-.153-.327 0-.121-.05.022-.153.327-.568 1.666-2.782 8.166-7.847 2.97-2.667-2.737-1.432-5.473 3.422-6.3-2.777.473-5.899-.308-6.755-3.369C.42 10.04 0 4.615 0 3.883c0-3.67 3.217-2.517 5.202-1.026"] },
  { id: "spotify", label: "Spotify", category: "social", defaultFill: "#1ED760", keywords: ["musica", "playlist", "audio"], paths: ["M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z"] },
];

export function getGraphic(id: string | undefined): GraphicDef | undefined {
  if (!id) return undefined;
  return GRAPHICS.find((g) => g.id === id);
}

/** Normaliza para pesquisa: minúsculas e sem acentos ("coração" = "coracao"). */
export function normalizeSearch(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Texto da pesquisa casa com o nome, id ou palavras-chave do gráfico. */
export function graphicMatches(g: GraphicDef, query: string): boolean {
  const q = normalizeSearch(query).trim();
  if (!q) return true;
  const haystack = normalizeSearch([g.id, g.label, ...(g.keywords ?? [])].join(" "));
  return q.split(/\s+/).every((token) => haystack.includes(token));
}
