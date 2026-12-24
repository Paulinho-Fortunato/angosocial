import type { CanvasDoc } from "./types";
import { VERIFIED_SEAL_PATH } from "./types";
import { getGraphic, gradientEndpoints } from "./graphics";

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
      const align = el.align ?? "left";
      const anchorX =
        align === "center" ? el.x + el.w / 2 : align === "right" ? el.x + el.w : el.x;
      // Selo de verificação: reserva o espaço à direita do texto para o
      // grupo (texto + selo) ficar alinhado como no ecrã. A quebra de
      // linha não conta o selo — um handle que encha a caixa exacta pode
      // encostar à borda na exportação.
      const badge = size * 0.95;
      const badgeGap = size * 0.18;
      const showBadge = !!el.verified && raw.length > 0;
      const badgeExtra = showBadge ? badge + badgeGap : 0;
      const drawX =
        align === "center" ? anchorX - badgeExtra / 2 : align === "right" ? anchorX - badgeExtra : anchorX;
      lines.forEach((line, i) => {
        const y = el.y + i * lineH;
        if (el.stroke) {
          if (el.letterSpacing) {
            drawTracked(ctx, line, drawX, y, align, el.letterSpacing, "stroke");
          } else {
            ctx.strokeText(line, drawX, y);
          }
        }
        if (el.letterSpacing) {
          drawTracked(ctx, line, drawX, y, align, el.letterSpacing);
        } else {
          ctx.fillText(line, drawX, y);
        }
      });
      if (showBadge && lines.length > 0) {
        const last = lines[lines.length - 1];
        const lastW = el.letterSpacing
          ? [...last].reduce((sum, c) => sum + ctx.measureText(c).width, 0) +
            el.letterSpacing * Math.max(last.length - 1, 0)
          : ctx.measureText(last).width;
        const lastY = el.y + (lines.length - 1) * lineH;
        ctx.shadowBlur = 0;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;
        drawVerifiedSeal(ctx, drawX + lastW + badgeGap, lastY + size * 0.1, badge);
      }
    } else if (el.type === "image" && el.src) {
      const img = await loadImage(el.src);
      const r = el.radius ?? 0;
      ctx.beginPath();
      roundRect(ctx, el.x, el.y, el.w, el.h, r);
      ctx.clip();
      if (el.filter) ctx.filter = el.filter; // restabelece no ctx.restore() do fim do elemento
      const crop = el.crop ?? { zoom: 1, fx: 0.5, fy: 0.5 };
      drawCover(ctx, img, el.x, el.y, el.w, el.h, el.fit ?? "cover", crop);
    } else if (el.type === "graphic") {
      // mesma matemática do SVG no ecrã (preserveAspectRatio meet):
      // escala pelo lado menor e centra a caixa de 24×24 no elemento
      const g = getGraphic(el.graphic);
      if (g) {
        const s = Math.min(el.w, el.h) / 24;
        ctx.save();
        ctx.translate(el.x + (el.w - 24 * s) / 2, el.y + (el.h - 24 * s) / 2);
        ctx.scale(s, s);
        const grad = el.gradient ? g.gradient : undefined;
        if (grad) {
          // coordenadas no espaço 24×24 (o CTM já está escalado): igual ao SVG
          const [x1, y1, x2, y2] = gradientEndpoints(grad.angle);
          const lg = ctx.createLinearGradient(x1 * 24, y1 * 24, x2 * 24, y2 * 24);
          for (const [offset, color] of grad.stops) lg.addColorStop(offset, color);
          ctx.fillStyle = lg;
        } else {
          ctx.fillStyle = el.fill ?? "#FF6B4A";
        }
        for (const d of g.paths) ctx.fill(new Path2D(d));
        ctx.restore();
      }
    } else if (el.type === "rect" || el.type === "ellipse" || el.type === "line") {
      if (el.fillImage) {
        // forma preenchida com imagem: recorta pelo traçado da forma e
        // desenha a imagem em modo cover/contain, como no ecrã
        const img = await loadImage(el.fillImage);
        ctx.beginPath();
        if (el.type === "ellipse") {
          ctx.ellipse(el.x + el.w / 2, el.y + el.h / 2, el.w / 2, el.h / 2, 0, 0, Math.PI * 2);
        } else if ((el.radius ?? 0) > 0 && el.type === "rect") {
          roundRect(ctx, el.x, el.y, el.w, el.h, el.radius ?? 0);
        } else {
          ctx.rect(el.x, el.y, el.w, el.h);
        }
        ctx.clip();
        if (el.filter) ctx.filter = el.filter;
        drawCover(ctx, img, el.x, el.y, el.w, el.h, el.fit ?? "cover");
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
    } else {
      ctx.fillStyle = el.fill ?? "#e5e7eb";
      ctx.fillRect(el.x, el.y, el.w, el.h);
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

/** Desenha o selo de verificação (viewBox 24×24) reutilizando o mesmo traçado do ícone web. */
function drawVerifiedSeal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 24, size / 24);
  ctx.fillStyle = "#1D9BF0";
  ctx.fill(new Path2D(VERIFIED_SEAL_PATH));
  ctx.beginPath();
  ctx.moveTo(8.5, 12.2);
  ctx.lineTo(10.7, 14.4);
  ctx.lineTo(15.5, 9.4);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
  ctx.restore();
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
