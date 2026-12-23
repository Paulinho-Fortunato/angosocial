import { NextResponse } from "next/server";

/**
 * Pesquisa de fotografias gratuitas (Pexels) para o editor.
 *
 * A chave vive só no servidor (PEXELS_API_KEY). Sem chave, responde
 * 503 "not-configured" e o editor mostra como activar — nunca expõe a
 * chave nem inventa resultados. Chave gratuita: https://www.pexels.com/api/
 */
interface PexelsPhoto {
  id: number;
  photographer?: string;
  alt?: string;
  src?: { medium?: string; large?: string; original?: string };
}

interface PexelsResponse {
  total_results?: number;
  photos?: PexelsPhoto[];
}

export async function GET(req: Request) {
  const key = process.env.PEXELS_API_KEY;
  if (!key) {
    return NextResponse.json({ error: "not-configured" }, { status: 503 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const pageRaw = Number.parseInt(searchParams.get("page") ?? "1", 10);
  const page = Number.isFinite(pageRaw) ? Math.min(10, Math.max(1, pageRaw)) : 1;
  if (!q) {
    return NextResponse.json({ error: "missing-query" }, { status: 400 });
  }

  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=12&page=${page}`;
    const res = await fetch(url, {
      headers: { Authorization: key },
      next: { revalidate: 300 },
    });
    if (!res.ok) {
      return NextResponse.json({ error: "upstream", status: res.status }, { status: 502 });
    }
    const data = (await res.json()) as PexelsResponse;
    const photos = (data.photos ?? [])
      .filter((p) => p.src?.medium && p.src?.large)
      .map((p) => ({
        id: p.id,
        thumb: p.src!.medium!,
        full: p.src!.large!,
        photographer: p.photographer ?? "",
        alt: p.alt ?? "",
      }));
    return NextResponse.json({
      photos,
      page,
      totalResults: data.total_results ?? photos.length,
    });
  } catch {
    return NextResponse.json({ error: "network" }, { status: 502 });
  }
}
