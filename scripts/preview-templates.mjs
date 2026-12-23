/**
 * QA visual: gera folhas de contacto (PNG) dos templates a partir do JSON do canvas.
 * Uso: node scripts/preview-templates.mjs [out.png]
 */
import fs from "node:fs";
import sharp from "sharp";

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

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const FAMILY = {
  "Bebas Neue": "'DejaVu Sans Condensed', 'Liberation Sans Narrow', sans-serif",
  "Playfair Display": "'DejaVu Serif', serif",
  Lora: "'DejaVu Serif', serif",
  Caveat: "'DejaVu Serif', italic",
  Fredoka: "'DejaVu Sans', sans-serif",
  Archivo: "'DejaVu Sans', sans-serif",
};

function wrap(text, fontSize, w, fontFamily) {
  const narrow = fontFamily === "Bebas Neue" ? 0.42 : 0.55;
  const max = Math.max(4, Math.floor(w / (fontSize * narrow)));
  const out = [];
  for (const para of String(text).split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      if ((line + " " + word).trim().length > max && line) {
        out.push(line);
        line = word;
      } else line = (line + " " + word).trim();
    }
    out.push(line);
  }
  return out;
}

function pageSvg(doc, width, height) {
  const parts = [];
  for (const el of doc.elements ?? []) {
    const t = el.rotation ? ` transform="rotate(${el.rotation} ${el.x + el.w / 2} ${el.y + el.h / 2})"` : "";
    const op = el.opacity != null && el.opacity !== 1 ? ` opacity="${el.opacity}"` : "";
    if (el.type === "rect" || el.type === "image") {
      parts.push(
        `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${el.h}" rx="${el.radius ?? 0}" fill="${el.type === "image" ? "#d4d4d8" : (el.fill ?? "#ccc")}"${t}${op}/>`
      );
    } else if (el.type === "ellipse") {
      parts.push(
        `<ellipse cx="${el.x + el.w / 2}" cy="${el.y + el.h / 2}" rx="${el.w / 2}" ry="${el.h / 2}" fill="${el.fill ?? "#ccc"}"${t}${op}/>`
      );
    } else if (el.type === "line") {
      parts.push(
        `<rect x="${el.x}" y="${el.y}" width="${el.w}" height="${Math.max(el.h, 2)}" fill="${el.fill ?? "#ccc"}"${op}/>`
      );
    } else if (el.type === "text") {
      const size = el.fontSize ?? 48;
      const lh = size * (el.lineHeight ?? 1.2);
      const lines = wrap(el.text ?? "", size, el.w, el.fontFamily);
      const anchor =
        el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
      const x = el.align === "center" ? el.x + el.w / 2 : el.align === "right" ? el.x + el.w : el.x;
      const spans = lines
        .map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lh}">${esc(l)}</tspan>`)
        .join("");
      parts.push(
        `<text x="${x}" y="${el.y + size}" font-family="${FAMILY[el.fontFamily] ?? FAMILY.Archivo}" font-size="${size}" font-weight="${el.weight ?? 500}" fill="${el.color ?? "#172033"}" text-anchor="${anchor}"${
          el.letterSpacing ? ` letter-spacing="${el.letterSpacing}"` : ""
        }${t}${op}>${spans}</text>`
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${doc.bg ?? "#fff"}"/>${parts.join("")}</svg>`;
}

const res = await fetch(`${env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/templates?select=id,name,width,height,data&order=id`, {
  headers: { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` },
});
const rows = await res.json();

const CELL = 300;
const COLS = 6;
const tiles = [];
for (const t of rows) {
  const pages = t.data.pages?.length ? t.data.pages : [t.data];
  const buf = await sharp(Buffer.from(pageSvg(pages[0], t.width, t.height)))
    .resize(CELL, Math.round((CELL * t.height) / t.width), { fit: "contain", background: "#ffffff" })
    .png()
    .toBuffer();
  tiles.push({ name: t.name, pages: pages.length, buf });
}

const cellH = Math.max(...tiles.map((t) => t.buf.length)) && 400;
const outW = COLS * CELL;
const rowsN = Math.ceil(tiles.length / COLS);
const outH = rowsN * (cellH + 30);

const svgSheet = `<svg xmlns="http://www.w3.org/2000/svg" width="${outW}" height="${outH}">
<rect width="${outW}" height="${outH}" fill="#f4f4f5"/>
${tiles
  .map((t, i) => {
    const cx = (i % COLS) * CELL;
    const cy = Math.floor(i / COLS) * (cellH + 30);
    return `<g><rect x="${cx + 6}" y="${cy + 6}" width="${CELL - 12}" height="${cellH - 12}" fill="#ffffff" stroke="#e4e4e7"/>
    <text x="${cx + 12}" y="${cy + cellH + 6}" font-family="sans-serif" font-size="13" fill="#18181b">${esc(
      t.name
    )}${t.pages > 1 ? ` · ${t.pages}p` : ""}</text></g>`;
  })
  .join("")}
</svg>`;

// compor: fundo + cada tile na grelha
const base = await sharp(Buffer.from(svgSheet)).png().toBuffer();
const composites = tiles.map((t, i) => ({
  input: t.buf,
  left: (i % COLS) * CELL + 6,
  top: Math.floor(i / COLS) * (cellH + 30) + 6,
}));
const out = process.argv[2] ?? "templates-sheet.png";
await sharp(base).composite(composites).png().toFile(out);
console.log("folha:", out, `${outW}×${outH}`);
