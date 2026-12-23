"use client";

/**
 * Remoção de fundo 100% gratuita e local.
 *
 * Usa o modelo MODNet (licença Apache-2.0) através do transformers.js: o modelo
 * é descarregado uma vez (≈5 MB no formato q4) e corre no navegador com WebAssembly.
 * Não há chave, não há API paga, não há quota e a imagem não sai do dispositivo.
 *
 * Se o modelo não puder carregar (sem rede, browser antigo), cai no algoritmo de
 * preenchimento por cor a partir das bordas — mais fraco, mas sempre disponível.
 */

type RawImageLike = {
  width: number;
  height: number;
  channels: number;
  data: Uint8ClampedArray | Uint8Array;
  toBlob?: (type?: string, quality?: number) => Promise<Blob>;
};

type Segmenter = ((input: unknown) => Promise<RawImageLike | RawImageLike[]>) & { dispose?: () => Promise<void> };

let segmenterPromise: Promise<Segmenter> | null = null;

async function getSegmenter(): Promise<Segmenter> {
  if (segmenterPromise) return segmenterPromise;
  segmenterPromise = (async () => {
    const mod = await import("@huggingface/transformers");
    const env = mod.env as unknown as {
      allowLocalModels: boolean;
      backends: { onnx: { wasm: { numThreads: number; proxy: boolean } } };
    };
    env.allowLocalModels = false;
    try {
      env.backends.onnx.wasm.numThreads = 1;
      env.backends.onnx.wasm.proxy = false;
    } catch {
      /* versões diferentes expõem campos diferentes */
    }
    // q4 é o melhor equilíbrio (≈5 MB, ~1,5 s); q8 está quebrado no transformers.js 3.8
    type Dtype = "q4" | "fp32" | "fp16";
    const make = async (dtype: Dtype) =>
      (await mod.pipeline("background-removal", "Xenova/modnet", {
        dtype,
        progress_callback: () => {},
      })) as unknown as Segmenter;

    try {
      return await make("q4");
    } catch {
      return await make("fp32");
    }
  })();
  try {
    return await segmenterPromise;
  } catch (err) {
    segmenterPromise = null;
    throw err;
  }
}

async function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? new Blob()), type));
}

function rawToBlobWidth(width: number, height: number, data: Uint8ClampedArray | Uint8Array, channels: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  const img = ctx.createImageData(width, height);
  if (channels === 4) {
    img.data.set(data instanceof Uint8ClampedArray ? data : new Uint8ClampedArray(data));
  } else {
    for (let i = 0, j = 0; i < width * height; i++, j += channels) {
      img.data[i * 4] = data[j];
      img.data[i * 4 + 1] = data[j + 1];
      img.data[i * 4 + 2] = data[j + 2];
      img.data[i * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

/** Recorte por cor a partir das bordas — usado como plano B. */
export function removeBackgroundColour(source: HTMLCanvasElement, tolerance = 28): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = source.width;
  c.height = source.height;
  const ctx = c.getContext("2d");
  if (!ctx) return source;
  ctx.drawImage(source, 0, 0);
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  const { width: W, height: H } = c;
  const tol = Math.max(4, tolerance) * 2.2;

  const seen = new Uint8Array(W * H);
  const stack: number[] = [];
  const seed = (p: number) => {
    if (!seen[p]) {
      seen[p] = 1;
      stack.push(p);
    }
  };
  for (let x = 0; x < W; x++) {
    seed(x);
    seed((H - 1) * W + x);
  }
  for (let y = 0; y < H; y++) {
    seed(y * W);
    seed(y * W + W - 1);
  }

  const corners = [0, W - 1, (H - 1) * W, H * W - 1];
  let cr = 0;
  let cg = 0;
  let cb = 0;
  for (const p of corners) {
    cr += d[p * 4];
    cg += d[p * 4 + 1];
    cb += d[p * 4 + 2];
  }
  cr /= 4;
  cg /= 4;
  cb /= 4;

  while (stack.length) {
    const p = stack.pop()!;
    const i = p * 4;
    const dist = Math.abs(d[i] - cr) + Math.abs(d[i + 1] - cg) + Math.abs(d[i + 2] - cb);
    if (dist > tol) continue;
    d[i + 3] = 0;
    const x = p % W;
    const y = (p - x) / W;
    const neighbours = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
    for (const n of neighbours) if (n >= 0 && !seen[n]) seed(n);
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export type BgRemoveResult = { dataUrl: string; engine: "modelo" | "cor"; ms: number };

/**
 * Remove o fundo usando o modelo local; se falhar, usa o recorte por cor.
 * `source` pode ser um ficheiro, um blob ou um canvas já desenhado.
 */
export async function removeBackground(
  source: HTMLCanvasElement,
  options: { tolerance?: number; maxSide?: number } = {}
): Promise<BgRemoveResult> {
  const start = Date.now();
  const maxSide = options.maxSide ?? 1280;
  const scale = Math.min(1, maxSide / Math.max(source.width, source.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(source.width * scale));
  canvas.height = Math.max(1, Math.round(source.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  try {
    const segmenter = await getSegmenter();
    const blob = await canvasToBlob(canvas, "image/png");
    const mod = await import("@huggingface/transformers");
    const raw = await mod.RawImage.fromBlob(blob);
    const out = await segmenter(raw);
    const res = Array.isArray(out) ? out[0] : out;
    const cut = rawToBlobWidth(res.width, res.height, res.data, res.channels);
    // o modelo devolve o recorte na resolução de entrada; se reduzimos, repõe o tamanho original
    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = source.width;
    finalCanvas.height = source.height;
    const fctx = finalCanvas.getContext("2d");
    if (!fctx) throw new Error("canvas");
    fctx.drawImage(cut, 0, 0, source.width, source.height);
    return { dataUrl: finalCanvas.toDataURL("image/png"), engine: "modelo", ms: Date.now() - start };
  } catch {
    const fallback = removeBackgroundColour(canvas, options.tolerance ?? 28);
    const finalCanvas = document.createElement("canvas");
    finalCanvas.width = source.width;
    finalCanvas.height = source.height;
    const fctx = finalCanvas.getContext("2d");
    if (!fctx) throw new Error("canvas");
    fctx.drawImage(fallback, 0, 0, source.width, source.height);
    return { dataUrl: finalCanvas.toDataURL("image/png"), engine: "cor", ms: Date.now() - start };
  }
}

/** Desenha uma imagem (data URL / URL) num canvas, com recorte centrado. */
export function imageToCanvas(src: string, width?: number, height?: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = width ?? img.naturalWidth;
      const h = height ?? img.naturalHeight;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      resolve(canvas);
    };
    img.onerror = () => reject(new Error("imagem inválida"));
    img.src = src;
  });
}

/** Amplia e aplica nitidez (convolução ligeira). */
export function sharpenCanvas(source: HTMLCanvasElement, factor = 2, amount = 0.3): HTMLCanvasElement {
  const w = Math.round(source.width * factor);
  const h = Math.round(source.height * factor);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.filter = "contrast(1.06) saturate(1.05) brightness(1.02)";
  ctx.drawImage(source, 0, 0, w, h);
  ctx.filter = "none";

  const src = ctx.getImageData(0, 0, w, h);
  const out = ctx.createImageData(w, h);
  const k = [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      for (let ch = 0; ch < 3; ch++) {
        let acc = 0;
        for (let ky = -1; ky <= 1; ky++) {
          for (let kx = -1; kx <= 1; kx++) {
            const px = Math.min(w - 1, Math.max(0, x + kx));
            const py = Math.min(h - 1, Math.max(0, y + ky));
            acc += src.data[(py * w + px) * 4 + ch] * k[(ky + 1) * 3 + (kx + 1)];
          }
        }
        out.data[(y * w + x) * 4 + ch] = Math.min(255, Math.max(0, acc));
      }
      out.data[(y * w + x) * 4 + 3] = src.data[(y * w + x) * 4 + 3];
    }
  }
  ctx.putImageData(out, 0, 0);
  return canvas;
}
