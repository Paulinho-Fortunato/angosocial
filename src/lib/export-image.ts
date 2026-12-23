import type { CanvasDoc } from "./types";

/**
 * Desenha um documento de canvas numa canvas real a tamanho cheio
 * e devolve um Blob PNG ou JPG.
 */
export async function renderToBlob(
  doc: CanvasDoc,
  width: number,
  height: number,
  type: "png" | "jpg" = "png",
  quality = 0.92
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  if (!ctx) throw new Error("Canvas 2D indisponível");

  ctx.fillStyle = doc.bg || "#ffffff";
  ctx.fillRect(0, 0, width, height);

  try {
    await document.fonts.ready;
  } catch {}

  for (const el of doc.elements) {
    ctx.save();
    ctx.globalAlpha = el.opacity ?? 1;
    if (el.rotation) {
      const cx = el.x + el.w / 2;
      const cy = el.y + el.h / 2;
      ctx.translate(cx, cy);
      ctx.rotate((el.rotation * Math.PI) / 180);
      ctx.translate(-cx, -cy);
    }

    if (el.type === "text") {
      ctx.fillStyle = el.color ?? "#172033";
      const size = el.fontSize ?? 48;
      const family = el.fontFamily ?? "Archivo";
      ctx.font = `${el.italic ? "italic " : ""}${el.weight ?? 500} ${size}px "${family}", Archivo, Arial, sans-serif`;
      ctx.textBaseline = "top";
      ctx.textAlign = el.align ?? "left";
      if (el.shadow) {
        ctx.shadowColor = el.shadow.color;
        ctx.shadowBlur = el.shadow.blur;
        ctx.shadowOffsetX = el.shadow.x;
        ctx.shadowOffsetY = el.shadow.y;
      }
      if (el.stroke) {
        ctx.lineWidth = el.stroke.width * 2;
        ctx.strokeStyle = el.stroke.color;
        ctx.lineJoin = "round";
        ctx.miterLimit = 2;
      }
      const raw = el.uppercase ? (el.text ?? "").toUpperCase() : el.text ?? "";
      const lineH = size * (el.lineHeight ?? 1.2);
      const lines = wrapText(ctx, raw, el.w);
      const anchorX =
        (el.align ?? "left") === "center"
          ? el.x + el.w / 2
          : (el.align ?? "left") === "right"
            ? el.x + el.w
            : el.x;
      lines.forEach((line, i) => {
        const y = el.y + i * lineH;
        if (el.stroke) {
          if (el.letterSpacing) {
            drawTracked(ctx, line, anchorX, y, el.align ?? "left", el.letterSpacing, "stroke");
          } else {
            ctx.strokeText(line, anchorX, y);
          }
        }
        if (el.letterSpacing) {
          drawTracked(ctx, line, anchorX, y, el.align ?? "left", el.letterSpacing);
        } else {
          ctx.fillText(line, anchorX, y);
        }
      });
    } else if (el.type === "image" && el.src) {
      const img = await loadImage(el.src);
      const r = el.radius ?? 0;
      ctx.beginPath();
      roundRect(ctx, el.x, el.y, el.w, el.h, r);
      ctx.clip();
      if (el.filter) ctx.filter = el.filter; // restabelece no ctx.restore() do fim do elemento
      const crop = el.crop ?? { zoom: 1, fx: 0.5, fy: 0.5 };
      drawCover(ctx, img, el.x, el.y, el.w, el.h, el.fit ?? "cover", crop);
    } else {
      ctx.fillStyle = el.fill ?? "#e5e7eb";
      if (el.type === "ellipse") {
        ctx.beginPath();
        ctx.ellipse(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const r = el.radius ?? 0;
        if (r > 0) {
          ctx.beginPath();
          roundRect(ctx, el.x, el.y, el.w, el.h, r);
          ctx.fill();
        } else {
          ctx.fillRect(el.x, el.y, el.w, el.h);
        }
      }
    }
    ctx.restore();
  }

  return await new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Falha ao exportar"))),
      type === "jpg" ? "image/jpeg" : "image/png",
      quality
    );
  });
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const out: string[] = [];
  for (const paragraph of text.split("\n")) {
    if (!paragraph) {
      out.push("");
      continue;
    }
    const words = paragraph.split(" ");
    let line = "";
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  align: "left" | "center" | "right",
  tracking: number,
  mode: "fill" | "stroke" = "fill"
) {
  const chars = [...text];
  const total =
    chars.reduce((sum, c) => sum + ctx.measureText(c).width, 0) +
    tracking * Math.max(chars.length - 1, 0);
  let cursor = align === "center" ? x - total / 2 : align === "right" ? x - total : x;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = "left";
  for (const c of chars) {
    if (mode === "stroke") ctx.strokeText(c, cursor, y);
    else ctx.fillText(c, cursor, y);
    cursor += ctx.measureText(c).width + tracking;
  }
  ctx.textAlign = prevAlign;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  fit: "cover" | "contain",
  crop: { zoom: number; fx: number; fy: number } = { zoom: 1, fx: 0.5, fy: 0.5 }
) {
  const ir = img.width / img.height;
  const br = w / h;
  let dw = w;
  let dh = h;
  if (fit === "cover" ? ir > br : ir < br) {
    dh = h;
    dw = h * ir;
  } else {
    dw = w;
    dh = w / ir;
  }
  const zoom = Math.max(1, crop.zoom ?? 1);
  const cw = dw * zoom;
  const ch = dh * zoom;
  ctx.drawImage(img, x + (w - cw) * crop.fx, y + (h - ch) * crop.fy, cw, ch);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Imagem inválida"));
    img.src = src;
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}
